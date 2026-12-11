import pool from "../database";

// Check whether userId is either the task creator OR an assignee of the task
export async function canAccessTask(
    taskId: number,
    userId: number
): Promise<boolean> {
    const result = await pool.query(
        `SELECT 1
         FROM tasks t
         LEFT JOIN task_assignees ta
           ON t.id = ta.task_id AND ta.user_id = $2
         WHERE t.id = $1 AND (t.creator_id = $2 OR ta.user_id IS NOT NULL)
         LIMIT 1`,
        [taskId, userId]
    );
    return result.rows.length > 0;
}

// Check whether userId is strictly the task creator (for delete / manage assignees)
export async function isTaskCreator(
    taskId: number,
    userId: number
): Promise<boolean> {
    const result = await pool.query(
        "SELECT 1 FROM tasks WHERE id = $1 AND creator_id = $2 LIMIT 1",
        [taskId, userId]
    );
    return result.rows.length > 0;
}
