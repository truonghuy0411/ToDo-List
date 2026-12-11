import { Router, Response } from "express";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";
import { canAccessTask } from "../utils/taskAccess";

const router = Router();

router.use(authenToken);

const VALID_PRIORITIES = ["low", "medium", "high"];
const VALID_STATUSES = ["todo", "in_progress", "done"];

router.post("/", async (req: AuthRequest, res: Response) => {
    try {
        const { title, description, priority, start_date, due_date } = req.body;

        if (!title || !String(title).trim()) {
            res.status(400).json({ error: "Title is required" });
            return;
        }

        const taskPriority = priority || "medium";
        if (!VALID_PRIORITIES.includes(taskPriority)) {
            res.status(400).json({ error: "Priority must be low, medium, or high" });
            return;
        }

        const result = await pool.query(
            `INSERT INTO tasks (title, description, priority, start_date, due_date, creator_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [
                String(title).trim(),
                description ?? null,
                taskPriority,
                start_date || null,
                due_date || null,
                req.user?.userID,
            ]
        );

        res.status(201).json({
            message: "Task created successfully",
            task: result.rows[0],
        });
    } catch (error) {
        console.error("Create task error:", error);
        res.status(500).json({ error: "Internal server error while creating task" });
    }
});
router.get("/", async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            `SELECT DISTINCT t.*
       FROM tasks t
       LEFT JOIN task_assignees ta ON t.id = ta.task_id
       WHERE t.creator_id = $1 OR ta.user_id = $1
       ORDER BY t.created_at DESC`,
            [req.user?.userID]
        );

        res.json({ tasks: result.rows });
    } catch (error) {
        console.error("Get tasks error:", error);
        res.status(500).json({ error: "Internal server error while fetching tasks" });
    }
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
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
            `SELECT * FROM tasks WHERE id = $1`,
            [taskId]
        );

        res.json({ task: result.rows[0] });
    } catch (error) {
        console.error("Get task detail error:", error);
        res.status(500).json({ error: "Internal server error while fetching task" });
    }
});
router.patch("/:id", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        if (!Number.isInteger(taskId) || taskId <= 0) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { title, description, status, priority, start_date, due_date } = req.body;

        const fields: string[] = [];
        const values: unknown[] = [];
        let paramIndex = 1;

        if (title !== undefined) {
            if (!String(title).trim()) {
                res.status(400).json({ error: "Title cannot be empty" });
                return;
            }
            fields.push(`title = $${paramIndex++}`);
            values.push(String(title).trim());
        }

        if (description !== undefined) {
            fields.push(`description = $${paramIndex++}`);
            values.push(description);
        }

        if (status !== undefined) {
            if (!VALID_STATUSES.includes(status)) {
                res.status(400).json({ error: "Status must be todo, in_progress, or done" });
                return;
            }
            fields.push(`status = $${paramIndex++}`);
            values.push(status);

            if (status === "done") {
                fields.push("finished_at = NOW()");
            } else {
                fields.push("finished_at = NULL");
            }
        }

        if (priority !== undefined) {
            if (!VALID_PRIORITIES.includes(priority)) {
                res.status(400).json({ error: "Priority must be low, medium, or high" });
                return;
            }
            fields.push(`priority = $${paramIndex++}`);
            values.push(priority);
        }

        if (start_date !== undefined) {
            fields.push(`start_date = $${paramIndex++}`);
            values.push(start_date || null);
        }

        if (due_date !== undefined) {
            fields.push(`due_date = $${paramIndex++}`);
            values.push(due_date || null);
        }

        if (fields.length === 0) {
            res.status(400).json({ error: "No fields provided to update" });
            return;
        }

        const allowed = await canAccessTask(taskId, req.user!.userID);
        if (!allowed) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        values.push(taskId);

        const result = await pool.query(
            `UPDATE tasks
       SET ${fields.join(", ")}
       WHERE id = $${paramIndex}
       RETURNING *`,
            values
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({
            message: "Task updated successfully",
            task: result.rows[0],
        });
    } catch (error) {
        console.error("Update task error:", error);
        res.status(500).json({ error: "Internal server error while updating task" });
    }
});
router.delete("/:id", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        if (!Number.isInteger(taskId) || taskId <= 0) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const result = await pool.query(
            `DELETE FROM tasks
       WHERE id = $1 AND creator_id = $2
       RETURNING id`,
            [taskId, req.user?.userID]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({
            message: "Task deleted successfully",
            id: result.rows[0].id,
        });
    } catch (error) {
        console.error("Delete task error:", error);
        res.status(500).json({ error: "Internal server error while deleting task" });
    }
});
export default router;