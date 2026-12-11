import { Router, Response } from "express";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";
import { canAccessTask, isTaskCreator } from "../utils/taskAccess";

const router = Router({ mergeParams: true });

router.use(authenToken);

// 1. GET /api/tasks/:id/assignees — List users assigned to this task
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
            `SELECT u.id, u.username, u.email, ta.assigned_at
             FROM task_assignees ta
             JOIN users u ON ta.user_id = u.id
             WHERE ta.task_id = $1
             ORDER BY ta.assigned_at ASC`,
            [taskId]
        );

        res.json({ assignees: result.rows });
    } catch (error) {
        console.error("Get assignees error:", error);
        res.status(500).json({ error: "Internal server error while fetching assignees" });
    }
});

// 2. POST /api/tasks/:id/assignees — Assign a user by email (creator only)
router.post("/", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        if (!Number.isInteger(taskId) || taskId <= 0) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { email } = req.body;
        if (!email || !String(email).trim()) {
            res.status(400).json({ error: "Assignee email is required" });
            return;
        }

        const creator = await isTaskCreator(taskId, req.user!.userID);
        if (!creator) {
            res.status(403).json({ error: "Only the task creator can assign users" });
            return;
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const userRes = await pool.query(
            "SELECT id, username, email FROM users WHERE email = $1",
            [normalizedEmail]
        );
        const targetUser = userRes.rows[0];

        if (!targetUser) {
            res.status(404).json({ error: "No user found with that email" });
            return;
        }

        if (targetUser.id === req.user!.userID) {
            res.status(400).json({ error: "You are already the creator of this task" });
            return;
        }

        await pool.query(
            `INSERT INTO task_assignees (task_id, user_id)
             VALUES ($1, $2)
             ON CONFLICT (task_id, user_id) DO NOTHING`,
            [taskId, targetUser.id]
        );

        res.status(201).json({
            message: "User assigned successfully",
            assignee: {
                id: targetUser.id,
                username: targetUser.username,
                email: targetUser.email,
                assigned_at: new Date().toISOString(),
            },
        });
    } catch (error) {
        console.error("Assign user error:", error);
        res.status(500).json({ error: "Internal server error while assigning user" });
    }
});

// 3. DELETE /api/tasks/:id/assignees/:userId — Unassign a user (creator only)
router.delete("/:userId", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        const targetUserId = Number(req.params.userId);
        if (
            !Number.isInteger(taskId) ||
            taskId <= 0 ||
            !Number.isInteger(targetUserId) ||
            targetUserId <= 0
        ) {
            res.status(400).json({ error: "Invalid task ID or user ID" });
            return;
        }

        const creator = await isTaskCreator(taskId, req.user!.userID);
        if (!creator) {
            res.status(403).json({ error: "Only the task creator can remove assignees" });
            return;
        }

        const result = await pool.query(
            `DELETE FROM task_assignees
             WHERE task_id = $1 AND user_id = $2
             RETURNING user_id`,
            [taskId, targetUserId]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Assignee not found on this task" });
            return;
        }

        res.json({ message: "Assignee removed successfully", userId: targetUserId });
    } catch (error) {
        console.error("Remove assignee error:", error);
        res.status(500).json({ error: "Internal server error while removing assignee" });
    }
});

export default router;
