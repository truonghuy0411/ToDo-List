import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import taskRouter from "./routes/tasks";
import commentRouter from "./routes/comments";
import assigneeRouter from "./routes/assignees";
import documentRouter from "./routes/documents";
import attachmentRouter from "./routes/attachments";
import pool from "./database";
import authRouter from "./routes/auth";





const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/tasks", taskRouter);
app.use("/api/tasks/:id/comments", commentRouter);
app.use("/api/tasks/:id/assignees", assigneeRouter);
app.use("/api/tasks/:id/document", documentRouter);
app.use("/api/tasks/:id/attachments", attachmentRouter);

app.get("/api/health", async (req: Request, res: Response) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({
            status: "ok",
            message: "Todo API & Database connected!",
            databaseTime: result.rows[0].now,

        });
    } catch (error) {
        console.log("Database connection error: ", error);
        res.status(500).json({ status: "error", message: "Database connection failed" });

    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}/api/health`);

});