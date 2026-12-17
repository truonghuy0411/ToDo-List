import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import taskRouter from "./routes/tasks";
import commentRouter from "./routes/comments";
import assigneeRouter from "./routes/assignees";
import documentRouter from "./routes/documents";
import attachmentRouter from "./routes/attachments";
import scheduleRouter from "./routes/schedule";
import pool from "./database";
import authRouter from "./routes/auth";
import { createRateLimiter, securityHeaders } from "./middleware/security";

const app = express();
const PORT = process.env.PORT || 3000;

// Trust Render / reverse-proxy headers so req.ip reflects the real client IP
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(securityHeaders);

const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow curl/health-checks (no origin) or local dev when CORS_ORIGIN is not set
            if (!origin || allowedOrigins.length === 0) {
                return callback(null, true);
            }
            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin not allowed by CORS"));
        },
    })
);

app.use(express.json({ limit: "1mb" }));

const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 25,
    message: "Too many authentication attempts. Please try again in a few minutes.",
});

const apiRateLimiter = createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 180,
    message: "Too many requests. Please slow down a little.",
});

app.use("/api/auth", authRateLimiter, authRouter);
app.use("/api/tasks", apiRateLimiter, taskRouter);
app.use("/api/tasks/:id/comments", commentRouter);
app.use("/api/tasks/:id/assignees", assigneeRouter);
app.use("/api/tasks/:id/document", documentRouter);
app.use("/api/tasks/:id/attachments", attachmentRouter);
app.use("/api/schedule", apiRateLimiter, scheduleRouter);

// Lightweight ping endpoint (no DB query) to wake/keep Render alive without waking Neon
app.get("/api/ping", (_req: Request, res: Response) => {
    res.json({ status: "ok", timestamp: Date.now() });
});

app.get("/api/health", async (_req: Request, res: Response) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({
            status: "ok",
            message: "Todo API & Database connected!",
            databaseTime: result.rows[0].now,
        });
    } catch (error) {
        console.error("Database connection error:", error);
        res.status(500).json({ status: "error", message: "Database connection failed" });
    }
});

// Global error handler to avoid leaking stack traces in production
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Unhandled error:", err.message);
    const statusCode = err.message.includes("CORS") ? 403 : 500;
    res.status(statusCode).json({
        error: statusCode === 403 ? err.message : "Internal server error",
    });
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}/api/health`);
});
