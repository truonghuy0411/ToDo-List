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

export interface TaskDocumentData {
    task_id: number;
    content: string;
    updated_at: string | null;
    updated_by_username: string | null;
}

export interface Attachment {
    id: number;
    task_id: number;
    uploaded_by: number | null;
    uploaded_by_username: string | null;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
}

export type ScheduleColor = "amber" | "sky" | "emerald" | "rose" | "violet" | "indigo";

export interface ScheduleEvent {
    id: number;
    user_id: number;
    title: string;
    location: string | null;
    note: string | null;
    color: ScheduleColor;
    day_of_week: number; // 0 = Mon ... 6 = Sun
    start_minutes: number;
    end_minutes: number;
    is_recurring: boolean;
    event_date: string | null; // YYYY-MM-DD for one-off events
    created_at: string;
}