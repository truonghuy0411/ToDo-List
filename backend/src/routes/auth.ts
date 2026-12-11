import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";

const router = Router();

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