import { Router, Response } from "express";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(authenToken);

const VALID_PRIORITIES = ["low", "medium", "high"];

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

export default router;