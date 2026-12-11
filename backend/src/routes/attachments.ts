import { Router, Response } from "express";
import multer from "multer";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import pool from "../database";
import { authenToken, AuthRequest } from "../middleware/auth";
import { canAccessTask, isTaskCreator } from "../utils/taskAccess";

const router = Router({ mergeParams: true });

router.use(authenToken);

const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${crypto.randomUUID()}${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

// 1. GET /api/tasks/:id/attachments — List attachments for a task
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
            `SELECT a.id, a.task_id, a.uploaded_by, a.original_name, a.mime_type, a.size_bytes, a.created_at,
                    u.username AS uploaded_by_username
             FROM attachments a
             LEFT JOIN users u ON a.uploaded_by = u.id
             WHERE a.task_id = $1
             ORDER BY a.created_at DESC`,
            [taskId]
        );

        res.json({ attachments: result.rows });
    } catch (error) {
        console.error("Get attachments error:", error);
        res.status(500).json({ error: "Internal server error while fetching attachments" });
    }
});

// 2. POST /api/tasks/:id/attachments — Upload a file (multipart/form-data, field name: "file")
router.post("/", (req: AuthRequest, res: Response) => {
    upload.single("file")(req, res, async (uploadErr) => {
        if (uploadErr) {
            if (uploadErr instanceof multer.MulterError && uploadErr.code === "LIMIT_FILE_SIZE") {
                res.status(400).json({ error: "File exceeds the 10 MB limit" });
                return;
            }
            res.status(400).json({ error: uploadErr.message || "File upload failed" });
            return;
        }

        const file = req.file;
        const cleanupFile = () => {
            if (file && fs.existsSync(file.path)) {
                fs.unlink(file.path, () => {});
            }
        };

        try {
            const taskId = Number(req.params.id);
            if (!Number.isInteger(taskId) || taskId <= 0) {
                cleanupFile();
                res.status(400).json({ error: "Invalid task ID" });
                return;
            }

            if (!file) {
                res.status(400).json({ error: "No file uploaded" });
                return;
            }

            const allowed = await canAccessTask(taskId, req.user!.userID);
            if (!allowed) {
                cleanupFile();
                res.status(404).json({ error: "Task not found" });
                return;
            }

            // Decode UTF-8 filenames properly (multer defaults to latin1)
            const originalName = Buffer.from(file.originalname, "latin1").toString("utf8");

            const inserted = await pool.query(
                `INSERT INTO attachments (task_id, uploaded_by, original_name, stored_name, mime_type, size_bytes)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING id, task_id, uploaded_by, original_name, mime_type, size_bytes, created_at`,
                [taskId, req.user!.userID, originalName, file.filename, file.mimetype, file.size]
            );

            const userRes = await pool.query(
                "SELECT username FROM users WHERE id = $1",
                [req.user!.userID]
            );

            res.status(201).json({
                message: "File uploaded successfully",
                attachment: {
                    ...inserted.rows[0],
                    uploaded_by_username: userRes.rows[0]?.username ?? null,
                },
            });
        } catch (error) {
            cleanupFile();
            console.error("Upload attachment error:", error);
            res.status(500).json({ error: "Internal server error while uploading file" });
        }
    });
});

// 3. GET /api/tasks/:id/attachments/:attachmentId/download — Authenticated file download
router.get("/:attachmentId/download", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        const attachmentId = Number(req.params.attachmentId);
        if (
            !Number.isInteger(taskId) ||
            taskId <= 0 ||
            !Number.isInteger(attachmentId) ||
            attachmentId <= 0
        ) {
            res.status(400).json({ error: "Invalid task ID or attachment ID" });
            return;
        }

        const allowed = await canAccessTask(taskId, req.user!.userID);
        if (!allowed) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        const result = await pool.query(
            `SELECT original_name, stored_name
             FROM attachments
             WHERE id = $1 AND task_id = $2`,
            [attachmentId, taskId]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ error: "Attachment not found" });
            return;
        }

        const { original_name, stored_name } = result.rows[0];
        const filePath = path.join(UPLOAD_DIR, path.basename(stored_name));

        if (!fs.existsSync(filePath)) {
            res.status(404).json({ error: "File missing on server" });
            return;
        }

        res.download(filePath, original_name);
    } catch (error) {
        console.error("Download attachment error:", error);
        res.status(500).json({ error: "Internal server error while downloading file" });
    }
});

// 4. DELETE /api/tasks/:id/attachments/:attachmentId — Delete attachment (uploader or task creator)
router.delete("/:attachmentId", async (req: AuthRequest, res: Response) => {
    try {
        const taskId = Number(req.params.id);
        const attachmentId = Number(req.params.attachmentId);
        if (
            !Number.isInteger(taskId) ||
            taskId <= 0 ||
            !Number.isInteger(attachmentId) ||
            attachmentId <= 0
        ) {
            res.status(400).json({ error: "Invalid task ID or attachment ID" });
            return;
        }

        const existing = await pool.query(
            `SELECT id, uploaded_by, stored_name
             FROM attachments
             WHERE id = $1 AND task_id = $2`,
            [attachmentId, taskId]
        );

        if (existing.rows.length === 0) {
            res.status(404).json({ error: "Attachment not found" });
            return;
        }

        const attachment = existing.rows[0];
        const creator = await isTaskCreator(taskId, req.user!.userID);

        if (!creator && attachment.uploaded_by !== req.user!.userID) {
            res.status(403).json({ error: "Not authorized to delete this attachment" });
            return;
        }

        await pool.query("DELETE FROM attachments WHERE id = $1", [attachmentId]);

        const filePath = path.join(UPLOAD_DIR, path.basename(attachment.stored_name));
        if (fs.existsSync(filePath)) {
            fs.unlink(filePath, () => {});
        }

        res.json({ message: "Attachment deleted successfully", id: attachmentId });
    } catch (error) {
        console.error("Delete attachment error:", error);
        res.status(500).json({ error: "Internal server error while deleting attachment" });
    }
});

export default router;
