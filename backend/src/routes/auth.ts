import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import dns from "dns/promises";
import jwt from "jsonwebtoken";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";

const router = Router();

async function hasValidEmailDomain(email: string): Promise<boolean> {
    const domain = email.split("@")[1];
    if (!domain) return false;
    try {
        const records = await dns.resolveMx(domain);
        return Array.isArray(records) && records.length > 0;
    } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === "ENOTFOUND" || code === "ENODATA" || code === "ENOTIMP") {
            return false;
        }
        // On transient DNS/network issues, don't block legitimate sign-ups
        return true;
    }
}

async function generateUniqueUsername(baseRaw: string): Promise<string> {
    const cleaned = baseRaw
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 32);
    const base = cleaned.length >= 2 ? cleaned : "goldie_user";

    const existing = await pool.query(
        "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
        [base]
    );
    if (existing.rows.length === 0) return base;

    for (let i = 0; i < 5; i++) {
        const suffix = Math.floor(1000 + Math.random() * 9000);
        const candidate = `${base.slice(0, 27)}${suffix}`;
        const check = await pool.query(
            "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
            [candidate]
        );
        if (check.rows.length === 0) return candidate;
    }
    return `${base.slice(0, 20)}_${Date.now().toString().slice(-6)}`;
}

router.post("/register", async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            res.status(400).json({ error: "Username, email, and password are required" });
            return;
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const trimmedUsername = String(username).trim();

        if (trimmedUsername.length < 2) {
            res.status(400).json({ error: "Username must be at least 2 characters" });
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            res.status(400).json({ error: "Please enter a valid email address" });
            return;
        }

        const domainHasMx = await hasValidEmailDomain(normalizedEmail);
        if (!domainHasMx) {
            res.status(400).json({
                error: "This email domain cannot receive emails. Please use a real email address.",
            });
            return;
        }

        if (String(password).length < 6) {
            res.status(400).json({ error: "Password must be at least 6 characters" });
            return;
        }

        const existingUser = await pool.query(
            "SELECT id, email, username FROM users WHERE LOWER(email) = $1 OR LOWER(username) = LOWER($2)",
            [normalizedEmail, trimmedUsername]
        );
        if (existingUser.rows.length > 0) {
            const conflict = existingUser.rows[0];
            if (conflict.email.toLowerCase() === normalizedEmail) {
                res.status(409).json({ error: "Email is already in use" });
            } else {
                res.status(409).json({ error: "Username is already taken" });
            }
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
            [trimmedUsername, normalizedEmail, passwordHash]
        );

        res.status(201).json({
            message: "User registered successfully",
            user: result.rows[0],
        });
    } catch (error) {
        console.error("Register error:", error);
        res.status(500).json({ error: "Internal server error during registration" });
    }
});

router.post("/login", async (req: Request, res: Response) => {
    try {
        const { identifier, email, password } = req.body;
        const rawIdentifier = identifier ?? email;

        if (!rawIdentifier || !String(rawIdentifier).trim()) {
            res.status(400).json({ error: "Email or username is required" });
            return;
        }
        if (!password) {
            res.status(400).json({ error: "Password is required" });
            return;
        }

        const normalizedIdentifier = String(rawIdentifier).trim().toLowerCase();

        const result = await pool.query(
            `SELECT id, username, email, password_hash
             FROM users
             WHERE LOWER(email) = $1 OR LOWER(username) = $1
             LIMIT 1`,
            [normalizedIdentifier]
        );
        const user = result.rows[0];

        if (!user) {
            res.status(401).json({ error: "Invalid email/username or password" });
            return;
        }

        if (!user.password_hash) {
            res.status(401).json({
                error: "This account uses Google Sign-In. Please click Continue with Google.",
            });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            res.status(401).json({ error: "Invalid email/username or password" });
            return;
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            throw new Error("JWT_SECRET is not defined in .env");
        }

        const token = jwt.sign(
            { userID: user.id, email: user.email },
            jwtSecret,
            { expiresIn: "14d" }
        );

        res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ error: "Internal server error during login" });
    }
});

router.post("/google", async (req: Request, res: Response) => {
    try {
        const { credential } = req.body;
        if (!credential || typeof credential !== "string") {
            res.status(400).json({ error: "Google credential is required" });
            return;
        }

        const googleClientId = process.env.GOOGLE_CLIENT_ID;
        if (!googleClientId) {
            res.status(503).json({ error: "Google Sign-In is not configured on the server" });
            return;
        }

        const verifyRes = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
        );
        if (!verifyRes.ok) {
            res.status(401).json({ error: "Invalid or expired Google token" });
            return;
        }

        const payload = (await verifyRes.json()) as {
            aud?: string;
            sub?: string;
            email?: string;
            email_verified?: string;
            name?: string;
        };

        if (
            payload.aud !== googleClientId ||
            !payload.sub ||
            !payload.email ||
            payload.email_verified !== "true"
        ) {
            res.status(401).json({ error: "Google account verification failed" });
            return;
        }

        const googleId = payload.sub;
        const normalizedEmail = payload.email.trim().toLowerCase();

        // Find existing user by google_id or verified email
        let userRes = await pool.query(
            `SELECT id, username, email, google_id
             FROM users
             WHERE google_id = $1 OR LOWER(email) = $2
             LIMIT 1`,
            [googleId, normalizedEmail]
        );

        let user = userRes.rows[0];

        if (!user) {
            const baseName = payload.name || normalizedEmail.split("@")[0];
            const username = await generateUniqueUsername(baseName);
            const inserted = await pool.query(
                `INSERT INTO users (username, email, google_id)
                 VALUES ($1, $2, $3)
                 RETURNING id, username, email`,
                [username, normalizedEmail, googleId]
            );
            user = inserted.rows[0];
        } else if (!user.google_id) {
            await pool.query("UPDATE users SET google_id = $1 WHERE id = $2", [
                googleId,
                user.id,
            ]);
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            throw new Error("JWT_SECRET is not defined in .env");
        }

        const token = jwt.sign(
            { userID: user.id, email: user.email },
            jwtSecret,
            { expiresIn: "14d" }
        );

        res.json({
            message: "Google login successful",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
            },
        });
    } catch (error) {
        console.error("Google auth error:", error);
        res.status(500).json({ error: "Internal server error during Google sign-in" });
    }
});

router.get("/me", authenToken, async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            "SELECT id, username, email, created_at FROM users WHERE id = $1",
            [req.user?.userID]
        );
        if (result.rows.length === 0) {
            res.status(404).json({ error: "User not found" });
            return;
        }
        res.json({ user: result.rows[0] });
    } catch (error) {
        console.error("Get me error:", error);
        res.status(500).json({ error: "Internal server error" });
    }

});
export default router;