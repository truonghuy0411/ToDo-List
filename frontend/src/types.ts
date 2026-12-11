export interface User {
    id: number;
    username: string;
    email: string;
    created_at?: string;
}

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
    id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    start_date: string | null;
    due_date: string | null;
    finished_at: string | null;
    created_at: string;
    creator_id: number;
}

export interface Comment {
    id: number;
    content: string;
    task_id: number;
    user_id: number;
    created_at: string;
    username: string;
}

export interface Assignee {
    id: number;
    username: string;
    email: string;
    assigned_at: string;
}