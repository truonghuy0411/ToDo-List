import { Router, Response } from "express";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authenToken);

const VALID_COLORS = ["amber", "sky", "emerald", "rose", "violet", "indigo"];

// GET /api/schedule — List all schedule events for the current user
router.get("/", async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            `SELECT id, user_id, title, location, note, color, day_of_week,
                    start_minutes, end_minutes, is_recurring,
                    TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                    created_at
             FROM schedule_events
             WHERE user_id = $1
             ORDER BY day_of_week ASC, start_minutes ASC`,
            [req.user!.userID]
        );
        res.json({ events: result.rows });
    } catch (error) {
        console.error("Get schedule events error:", error);
        res.status(500).json({ error: "Failed to load schedule events" });
    }
});

// POST /api/schedule — Create a timetable block or calendar event
router.post("/", async (req: AuthRequest, res: Response) => {
    try {
        const {
            title,
            location,
            note,
            color,
            day_of_week,
            start_minutes,
            end_minutes,
            is_recurring,
            event_date,
        } = req.body;

        if (!title || !String(title).trim()) {
            res.status(400).json({ error: "Event title is required" });
            return;
        }

        const dow = Number(day_of_week);
        const startMin = Number(start_minutes);
        const endMin = Number(end_minutes);

        if (!Number.isInteger(dow) || dow < 0 || dow > 6) {
            res.status(400).json({ error: "Invalid day of week (0-6)" });
            return;
        }
        if (
            !Number.isInteger(startMin) ||
            !Number.isInteger(endMin) ||
            startMin < 0 ||
            endMin > 1440 ||
            endMin <= startMin
        ) {
            res.status(400).json({ error: "End time must be after start time" });
            return;
        }

        const eventColor = VALID_COLORS.includes(color) ? color : "amber";
        const recurring = is_recurring !== false;

        const result = await pool.query(
            `INSERT INTO schedule_events
                (user_id, title, location, note, color, day_of_week, start_minutes, end_minutes, is_recurring, event_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id, user_id, title, location, note, color, day_of_week,
                       start_minutes, end_minutes, is_recurring,
                       TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                       created_at`,
            [
                req.user!.userID,
                String(title).trim(),
                location ? String(location).trim() : null,
                note ? String(note).trim() : null,
                eventColor,
                dow,
                startMin,
                endMin,
                recurring,
                recurring ? null : event_date || null,
            ]
        );

        res.status(201).json({ event: result.rows[0] });
    } catch (error) {
        console.error("Create schedule event error:", error);
        res.status(500).json({ error: "Failed to create schedule event" });
    }
});

// PATCH /api/schedule/:id — Update an existing schedule event
router.patch("/:id", async (req: AuthRequest, res: Response) => {
    try {
        const eventId = Number(req.params.id);
        if (!Number.isInteger(eventId) || eventId <= 0) {
            res.status(400).json({ error: "Invalid event ID" });
            return;
        }

        const {
            title,
            location,
            note,
            color,
            day_of_week,
            start_minutes,
            end_minutes,
            is_recurring,
            event_date,
        } = req.body;

        if (!title || !String(title).trim()) {
            res.status(400).json({ error: "Event title is required" });
            return;
        }

        const dow = Number(day_of_week);
        const startMin = Number(start_minutes);
        const endMin = Number(end_minutes);

        if (!Number.isInteger(dow) || dow < 0 || dow > 6) {
            res.status(400).json({ error: "Invalid day of week (0-6)" });
            return;
        }
        if (
            !Number.isInteger(startMin) ||
            !Number.isInteger(endMin) ||
            startMin < 0 ||
            endMin > 1440 ||
            endMin <= startMin
        ) {
            res.status(400).json({ error: "End time must be after start time" });
            return;
        }

        const eventColor = VALID_COLORS.includes(color) ? color : "amber";
        const recurring = is_recurring !== false;

        const result = await pool.query(
            `UPDATE schedule_events
             SET title = $1, location = $2, note = $3, color = $4,
                 day_of_week = $5, start_minutes = $6, end_minutes = $7,
                 is_recurring = $8, event_date = $9
             WHERE id = $10 AND user_id = $11
             RETURNING id, user_id, title, location, note, color, day_of_week,
                       start_minutes, end_minutes, is_recurring,
                       TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                       created_at`,
            [
                String(title).trim(),
                location ? String(location).trim() : null,
                note ? String(note).trim() : null,
                eventColor,
                dow,
                startMin,
                endMin,
                recurring,
                recurring ? null : event_date || null,
                eventId,
                req.user!.userID,
            ]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Event not found" });
            return;
        }

        res.json({ event: result.rows[0] });
    } catch (error) {
        console.error("Update schedule event error:", error);
        res.status(500).json({ error: "Failed to update schedule event" });
    }
});

// DELETE /api/schedule/:id — Delete a schedule event
router.delete("/:id", async (req: AuthRequest, res: Response) => {
    try {
        const eventId = Number(req.params.id);
        if (!Number.isInteger(eventId) || eventId <= 0) {
            res.status(400).json({ error: "Invalid event ID" });
            return;
        }

        const result = await pool.query(
            "DELETE FROM schedule_events WHERE id = $1 AND user_id = $2 RETURNING id",
            [eventId, req.user!.userID]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Event not found" });
            return;
        }

        res.json({ message: "Event deleted" });
    } catch (error) {
        console.error("Delete schedule event error:", error);
        res.status(500).json({ error: "Failed to delete schedule event" });
    }
});

export default router;
