import { Router, Response } from "express";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";
import { canAccessTask } from "../utils/taskAccess";

// mergeParams: true allows reading ":id" (taskId) from parent route "/api/tasks/:id/comments"
const router = Router({ mergeParams: true });

router.use(authenToken);

// 1. GET /api/tasks/:id/comments — List comments of a task (with author username via JOIN)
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
            `SELECT c.id, c.content, c.task_id, c.user_id, c.created_at, u.username
             FROM comments c
             JOIN users u ON c.user_id = u.id
             WHERE c.task_id = $1
             ORDER BY c.created_at ASC`,
            [taskId]
        );

        res.json({ comments: result.rows });
    } catch (error) {
        console.error("Get comments error:", error);
        res.status(500).json({ error: "Internal server error while fetching comments" });
    }
});

// 2. POST /api/tasks/:id/comments — Add a new comment
router.post("/", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        if (!Number.isInteger(taskId) || taskId <= 0) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { content } = req.body;
        if (!content || !String(content).trim()) {
            res.status(400).json({ error: "Comment content is required" });
            return;
        }

        const allowed = await canAccessTask(taskId, req.user!.userID);
        if (!allowed) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        const inserted = await pool.query(
            `INSERT INTO comments (content, task_id, user_id)
             VALUES ($1, $2, $3)
             RETURNING id, content, task_id, user_id, created_at`,
            [String(content).trim(), taskId, req.user!.userID]
        );

        // Fetch author username to return a complete comment object
        const userRes = await pool.query(
            "SELECT username FROM users WHERE id = $1",
            [req.user!.userID]
        );

        res.status(201).json({
            message: "Comment posted successfully",
            comment: {
                ...inserted.rows[0],
                username: userRes.rows[0]?.username ?? "Unknown",
            },
        });
    } catch (error) {
        console.error("Create comment error:", error);
        res.status(500).json({ error: "Internal server error while posting comment" });
    }
});

// 3. DELETE /api/tasks/:id/comments/:commentId — Delete own comment
router.delete("/:commentId", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        const commentId = Number(req.params.commentId);
        if (
            !Number.isInteger(taskId) ||
            taskId <= 0 ||
            !Number.isInteger(commentId) ||
            commentId <= 0
        ) {
            res.status(400).json({ error: "Invalid task ID or comment ID" });
            return;
        }

        const result = await pool.query(
            `DELETE FROM comments
             WHERE id = $1 AND task_id = $2 AND user_id = $3
             RETURNING id`,
            [commentId, taskId, req.user!.userID]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Comment not found" });
            return;
        }

        res.json({ message: "Comment deleted successfully", id: result.rows[0].id });
    } catch (error) {
        console.error("Delete comment error:", error);
        res.status(500).json({ error: "Internal server error while deleting comment" });
    }
});

export default router;
