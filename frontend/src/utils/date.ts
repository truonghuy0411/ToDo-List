import type { TaskStatus } from "../types";

export const DUE_PRESETS = [
    { label: "+1h", hours: 1 },
    { label: "+3h", hours: 3 },
    { label: "+5h", hours: 5 },
    { label: "+12h", hours: 12 },
    { label: "+24h", hours: 24 },
    { label: "+3d", hours: 72 },
    { label: "+7d", hours: 168 },
] as const;

export function toDateTimeLocalValue(input: Date | string | null): string {
    if (!input) return "";
    const d = typeof input === "string" ? new Date(input) : input;
    if (Number.isNaN(d.getTime())) return "";

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getPresetDueDate(hoursFromNow: number): string {
    const target = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
    return toDateTimeLocalValue(target);
}

export function formatDateTime(isoString: string): string {
    const d = new Date(isoString);
    return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
}

export function isTaskOverdue(
    dueDate: string | null,
    status: TaskStatus
): boolean {
    if (!dueDate || status === "done") return false;
    return new Date(dueDate).getTime() < Date.now();
}

export function isDueToday(dueDate: string | null): boolean {
    if (!dueDate) return false;
    const d = new Date(dueDate);
    const now = new Date();
    return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
    );
}

export function isDueUpcoming(
    dueDate: string | null,
    status: TaskStatus
): boolean {
    if (!dueDate || status === "done") return false;
    return new Date(dueDate).getTime() >= Date.now();
}

// Human-friendly relative countdown (e.g. "in 2h 15m", "in 3d", "1h overdue")
export function formatRelativeDue(
    dueDate: string | null,
    status: TaskStatus
): string | null {
    if (!dueDate || status === "done") return null;
    const diffMs = new Date(dueDate).getTime() - Date.now();
    const absMinutes = Math.round(Math.abs(diffMs) / 60000);

    let span: string;
    if (absMinutes < 60) {
        span = `${Math.max(1, absMinutes)}m`;
    } else if (absMinutes < 24 * 60) {
        const hrs = Math.floor(absMinutes / 60);
        const mins = absMinutes % 60;
        span = mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    } else {
        const days = Math.floor(absMinutes / (24 * 60));
        const hrs = Math.floor((absMinutes % (24 * 60)) / 60);
        span = hrs > 0 && days < 7 ? `${days}d ${hrs}h` : `${days}d`;
    }

    return diffMs < 0 ? `${span} overdue` : `in ${span}`;
}