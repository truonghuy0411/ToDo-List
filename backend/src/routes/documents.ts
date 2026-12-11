import { Router, Response } from "express";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";
import { canAccessTask } from "../utils/taskAccess";

const router = Router({ mergeParams: true });

router.use(authenToken);

// 1. GET /api/tasks/:id/document — Fetch the task's online document
router.get("/", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        if (!Number.isInteger(taskId) || taskId <= 0) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const allowed = await canAccessTask(taskId, req.user!.userID);
        if (!allowed) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        const result = await pool.query(
            `SELECT d.task_id, d.content, d.updated_at, u.username AS updated_by_username
             FROM task_documents d
             LEFT JOIN users u ON d.updated_by = u.id
             WHERE d.task_id = $1`,
            [taskId]
        );

        if (result.rows.length === 0) {
            res.json({
                document: {
                    task_id: taskId,
                    content: "",
                    updated_at: null,
                    updated_by_username: null,
                },
            });
            return;
        }

        res.json({ document: result.rows[0] });
    } catch (error) {
        console.error("Get document error:", error);
        res.status(500).json({ error: "Internal server error while fetching document" });
    }
});

// 2. PUT /api/tasks/:id/document — Create or replace the task's document (UPSERT)
router.put("/", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        if (!Number.isInteger(taskId) || taskId <= 0) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const allowed = await canAccessTask(taskId, req.user!.userID);
        if (!allowed) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        const content = typeof req.body.content === "string" ? req.body.content : "";

        const result = await pool.query(
            `INSERT INTO task_documents (task_id, content, updated_by, updated_at)
             VALUES ($1, $2, $3, NOW())
             ON CONFLICT (task_id)
             DO UPDATE SET
               content = EXCLUDED.content,
               updated_by = EXCLUDED.updated_by,
               updated_at = NOW()
             RETURNING task_id, content, updated_at`,
            [taskId, content, req.user!.userID]
        );

        const userRes = await pool.query(
            "SELECT username FROM users WHERE id = $1",
            [req.user!.userID]
        );

        res.json({
            message: "Document saved successfully",
            document: {
                ...result.rows[0],
                updated_by_username: userRes.rows[0]?.username ?? null,
            },
        });
    } catch (error) {
        console.error("Save document error:", error);
        res.status(500).json({ error: "Internal server error while saving document" });
    }
});

export default router;
