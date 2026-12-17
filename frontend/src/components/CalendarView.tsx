import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock,
    Loader2,
    MapPin,
    Plus,
    Repeat,
    Trash2,
    X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import { useI18n } from "../i18n";
import type {
    ScheduleColor,
    ScheduleEvent,
    Task,
    TaskPriority,
} from "../types";
import { isTaskOverdue } from "../utils/date";

interface CalendarViewProps {
    tasks: Task[];
    onSelectTask: (task: Task) => void;
}

type CalendarMode = "week" | "month";

const START_HOUR = 6;
const END_HOUR = 23;
const TOTAL_HOURS = END_HOUR - START_HOUR; // 17 hours (06:00 -> 23:00)
const HOUR_HEIGHT = 58; // px per hour

const PRIORITY_DOTS: Record<TaskPriority, string> = {
    low: "bg-sky-500",
    medium: "bg-amber-500",
    high: "bg-rose-500",
};

const COLOR_STYLES: Record<
    ScheduleColor,
    {
        swatch: string;
        block: string;
        monthPill: string;
        timeText: string;
    }
> = {
    amber: {
        swatch: "bg-amber-500",
        block: "bg-amber-100/90 dark:bg-amber-500/20 border-amber-300/90 dark:border-amber-500/45 border-l-amber-500 text-amber-950 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-500/30",
        monthPill: "bg-amber-100/90 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300/60 dark:border-amber-500/35",
        timeText: "text-amber-700/90 dark:text-amber-300/90",
    },
    sky: {
        swatch: "bg-sky-500",
        block: "bg-sky-100/90 dark:bg-sky-500/20 border-sky-300/90 dark:border-sky-500/45 border-l-sky-500 text-sky-950 dark:text-sky-100 hover:bg-sky-100 dark:hover:bg-sky-500/30",
        monthPill: "bg-sky-100/90 dark:bg-sky-500/20 text-sky-900 dark:text-sky-200 border border-sky-300/60 dark:border-sky-500/35",
        timeText: "text-sky-700/90 dark:text-sky-300/90",
    },
    emerald: {
        swatch: "bg-emerald-500",
        block: "bg-emerald-100/90 dark:bg-emerald-500/20 border-emerald-300/90 dark:border-emerald-500/45 border-l-emerald-500 text-emerald-950 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-500/30",
        monthPill: "bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border border-emerald-300/60 dark:border-emerald-500/35",
        timeText: "text-emerald-700/90 dark:text-emerald-300/90",
    },
    rose: {
        swatch: "bg-rose-500",
        block: "bg-rose-100/90 dark:bg-rose-500/20 border-rose-300/90 dark:border-rose-500/45 border-l-rose-500 text-rose-950 dark:text-rose-100 hover:bg-rose-100 dark:hover:bg-rose-500/30",
        monthPill: "bg-rose-100/90 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 border border-rose-300/60 dark:border-rose-500/35",
        timeText: "text-rose-700/90 dark:text-rose-300/90",
    },
    violet: {
        swatch: "bg-violet-500",
        block: "bg-violet-100/90 dark:bg-violet-500/20 border-violet-300/90 dark:border-violet-500/45 border-l-violet-500 text-violet-950 dark:text-violet-100 hover:bg-violet-100 dark:hover:bg-violet-500/30",
        monthPill: "bg-violet-100/90 dark:bg-violet-500/20 text-violet-900 dark:text-violet-200 border border-violet-300/60 dark:border-violet-500/35",
        timeText: "text-violet-700/90 dark:text-violet-300/90",
    },
    indigo: {
        swatch: "bg-indigo-500",
        block: "bg-indigo-100/90 dark:bg-indigo-500/20 border-indigo-300/90 dark:border-indigo-500/45 border-l-indigo-500 text-indigo-950 dark:text-indigo-100 hover:bg-indigo-100 dark:hover:bg-indigo-500/30",
        monthPill: "bg-indigo-100/90 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 border border-indigo-300/60 dark:border-indigo-500/35",
        timeText: "text-indigo-700/90 dark:text-indigo-300/90",
    },
};

const COLOR_OPTIONS: ScheduleColor[] = [
    "amber",
    "sky",
    "emerald",
    "rose",
    "violet",
    "indigo",
];

function dateKey(year: number, month: number, day: number): string {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getMondayOfWeek(d: Date): Date {
    const day = d.getDay();
    const diff = (day + 6) % 7; // Mon = 0, Sun = 6
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff);
}

function minutesToTimeStr(mins: number): string {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function timeStrToMinutes(str: string): number {
    const [hStr, mStr] = str.split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
    return h * 60 + m;
}

export function CalendarView({ tasks, onSelectTask }: CalendarViewProps) {
    const { lang, t } = useI18n();
    const [mode, setMode] = useState<CalendarMode>("week");
    const [now, setNow] = useState(() => new Date());

    const [weekStart, setWeekStart] = useState<Date>(() =>
        getMondayOfWeek(new Date())
    );
    const [currentMonth, setCurrentMonth] = useState<Date>(
        () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    );

    const [events, setEvents] = useState<ScheduleEvent[]>([]);
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [apiError, setApiError] = useState<string | null>(null);

    // Modal state for creating/editing a timetable block
    const [modalOpen, setModalOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);
    const [formTitle, setFormTitle] = useState("");
    const [formLocation, setFormLocation] = useState("");
    const [formNote, setFormNote] = useState("");
    const [formDay, setFormDay] = useState<number>(0);
    const [formStart, setFormStart] = useState("08:00");
    const [formEnd, setFormEnd] = useState("09:30");
    const [formColor, setFormColor] = useState<ScheduleColor>("amber");
    const [formRecurring, setFormRecurring] = useState(true);
    const [formEventDate, setFormEventDate] = useState("");
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    // Update live current-time line every minute
    useEffect(() => {
        const id = window.setInterval(() => setNow(new Date()), 60_000);
        return () => window.clearInterval(id);
    }, []);

    // Load timetable events from PostgreSQL
    useEffect(() => {
        let cancelled = false;
        async function loadSchedule() {
            try {
                const data = await apiRequest<{ events: ScheduleEvent[] }>(
                    "/schedule"
                );
                if (!cancelled) {
                    setEvents(data.events);
                    setApiError(null);
                }
            } catch (err) {
                if (!cancelled) {
                    setApiError(
                        err instanceof Error
                            ? err.message
                            : "Could not load timetable"
                    );
                }
            } finally {
                if (!cancelled) setLoadingEvents(false);
            }
        }
        loadSchedule();
        return () => {
            cancelled = true;
        };
    }, []);

    // Close modal on Escape
    useEffect(() => {
        if (!modalOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setModalOpen(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [modalOpen]);

    const todayKey = dateKey(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    // 7 days of the current week (Mon..Sun)
    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }, (_, idx) => {
            const d = new Date(
                weekStart.getFullYear(),
                weekStart.getMonth(),
                weekStart.getDate() + idx
            );
            return {
                date: d,
                dow: idx,
                key: dateKey(d.getFullYear(), d.getMonth(), d.getDate()),
            };
        });
    }, [weekStart]);

    // Group tasks by YYYY-MM-DD
    const { tasksByDay, unscheduledTasks } = useMemo(() => {
        const map = new Map<string, Task[]>();
        const unscheduled: Task[] = [];
        for (const task of tasks) {
            if (!task.due_date) {
                unscheduled.push(task);
                continue;
            }
            const d = new Date(task.due_date);
            const key = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
            const list = map.get(key) ?? [];
            list.push(task);
            map.set(key, list);
        }
        return { tasksByDay: map, unscheduledTasks: unscheduled };
    }, [tasks]);

    // 42 cells for Month view
    const monthCells = useMemo(() => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const startOffset = (firstDay.getDay() + 6) % 7;
        const startDate = new Date(year, month, 1 - startOffset);

        return Array.from({ length: 42 }, (_, idx) => {
            const d = new Date(
                startDate.getFullYear(),
                startDate.getMonth(),
                startDate.getDate() + idx
            );
            return {
                date: d,
                dow: (d.getDay() + 6) % 7,
                key: dateKey(d.getFullYear(), d.getMonth(), d.getDate()),
                inCurrentMonth: d.getMonth() === month,
            };
        });
    }, [currentMonth]);

    function getEventsForDay(dow: number, dayKey: string): ScheduleEvent[] {
        return events.filter((ev) =>
            ev.is_recurring ? ev.day_of_week === dow : ev.event_date === dayKey
        );
    }

    function openNewModal(dow: number, startHour: number, dayKey?: string) {
        setEditingEvent(null);
        setFormTitle("");
        setFormLocation("");
        setFormNote("");
        setFormDay(dow);
        const clampedStart = Math.max(START_HOUR, Math.min(END_HOUR - 1, startHour));
        const endMins = Math.min(END_HOUR * 60, clampedStart * 60 + 90);
        setFormStart(minutesToTimeStr(clampedStart * 60));
        setFormEnd(minutesToTimeStr(endMins));
        setFormColor("amber");
        setFormRecurring(true);
        setFormEventDate(dayKey || todayKey);
        setFormError(null);
        setModalOpen(true);
    }

    function openEditModal(ev: ScheduleEvent) {
        setEditingEvent(ev);
        setFormTitle(ev.title);
        setFormLocation(ev.location ?? "");
        setFormNote(ev.note ?? "");
        setFormDay(ev.day_of_week);
        setFormStart(minutesToTimeStr(ev.start_minutes));
        setFormEnd(minutesToTimeStr(ev.end_minutes));
        setFormColor(ev.color);
        setFormRecurring(ev.is_recurring);
        setFormEventDate(ev.event_date || todayKey);
        setFormError(null);
        setModalOpen(true);
    }

    async function handleSaveEvent(e: FormEvent) {
        e.preventDefault();
        if (!formTitle.trim()) {
            setFormError("Please enter a title");
            return;
        }
        const startMin = timeStrToMinutes(formStart);
        const endMin = timeStrToMinutes(formEnd);
        if (endMin <= startMin) {
            setFormError("End time must be after start time");
            return;
        }

        setSaving(true);
        setFormError(null);

        const payload = {
            title: formTitle.trim(),
            location: formLocation.trim() || null,
            note: formNote.trim() || null,
            color: formColor,
            day_of_week: formDay,
            start_minutes: startMin,
            end_minutes: endMin,
            is_recurring: formRecurring,
            event_date: formRecurring ? null : formEventDate || todayKey,
        };

        try {
            if (editingEvent) {
                const data = await apiRequest<{ event: ScheduleEvent }>(
                    `/schedule/${editingEvent.id}`,
                    {
                        method: "PATCH",
                        body: JSON.stringify(payload),
                    }
                );
                setEvents((prev) =>
                    prev.map((item) =>
                        item.id === editingEvent.id ? data.event : item
                    )
                );
            } else {
                const data = await apiRequest<{ event: ScheduleEvent }>(
                    "/schedule",
                    {
                        method: "POST",
                        body: JSON.stringify(payload),
                    }
                );
                setEvents((prev) => [...prev, data.event]);
            }
            setModalOpen(false);
        } catch (err) {
            setFormError(
                err instanceof Error ? err.message : "Failed to save schedule"
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteEvent() {
        if (!editingEvent) return;
        setSaving(true);
        setFormError(null);
        try {
            await apiRequest(`/schedule/${editingEvent.id}`, {
                method: "DELETE",
            });
            setEvents((prev) => prev.filter((item) => item.id !== editingEvent.id));
            setModalOpen(false);
        } catch (err) {
            setFormError(
                err instanceof Error ? err.message : "Failed to delete event"
            );
        } finally {
            setSaving(false);
        }
    }

    const locale = lang === "vi" ? "vi-VN" : "en-US";
    const headerLabel =
        mode === "week"
            ? `${weekDays[0].date.toLocaleDateString(locale, {
                  month: "short",
                  day: "numeric",
              })} – ${weekDays[6].date.toLocaleDateString(locale, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
              })}`
            : currentMonth.toLocaleString(locale, {
                  month: "long",
                  year: "numeric",
              });

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const showNowLine =
        nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
    const nowLineTop = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;

    const hours = Array.from({ length: TOTAL_HOURS }, (_, idx) => START_HOUR + idx);

    return (
        <div className="space-y-4">
            {apiError && (
                <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                    {apiError}
                </div>
            )}

            {/* Main Calendar Container */}
            <div className="bg-white/82 dark:bg-zinc-900/78 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
                {/* Top Google-Calendar style Toolbar */}
                <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <CalendarDays className="w-4.5 h-4.5" />
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 capitalize">
                                {headerLabel}
                            </h2>
                            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                                {t.calClickSlotHint}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Week / Month segmented toggle */}
                        <div className="inline-flex items-center p-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-xs">
                            <button
                                type="button"
                                onClick={() => setMode("week")}
                                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                                    mode === "week"
                                        ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                        : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                                }`}
                            >
                                {t.calWeekView}
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode("month")}
                                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                                    mode === "month"
                                        ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                        : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                                }`}
                            >
                                {t.calMonthView}
                            </button>
                        </div>

                        {/* Navigation */}
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => {
                                    const today = new Date();
                                    setWeekStart(getMondayOfWeek(today));
                                    setCurrentMonth(
                                        new Date(today.getFullYear(), today.getMonth(), 1)
                                    );
                                }}
                                className="px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 rounded-md transition cursor-pointer"
                            >
                                {t.today}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (mode === "week") {
                                        setWeekStart(
                                            new Date(
                                                weekStart.getFullYear(),
                                                weekStart.getMonth(),
                                                weekStart.getDate() - 7
                                            )
                                        );
                                    } else {
                                        setCurrentMonth(
                                            new Date(
                                                currentMonth.getFullYear(),
                                                currentMonth.getMonth() - 1,
                                                1
                                            )
                                        );
                                    }
                                }}
                                aria-label="Previous"
                                className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (mode === "week") {
                                        setWeekStart(
                                            new Date(
                                                weekStart.getFullYear(),
                                                weekStart.getMonth(),
                                                weekStart.getDate() + 7
                                            )
                                        );
                                    } else {
                                        setCurrentMonth(
                                            new Date(
                                                currentMonth.getFullYear(),
                                                currentMonth.getMonth() + 1,
                                                1
                                            )
                                        );
                                    }
                                }}
                                aria-label="Next"
                                className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Add event CTA */}
                        <button
                            type="button"
                            onClick={() => openNewModal((now.getDay() + 6) % 7, 8, todayKey)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            {t.calAddBlock}
                        </button>
                    </div>
                </div>

                {/* WEEK TIMETABLE VIEW (Google Calendar style) */}
                {mode === "week" ? (
                    <div className="overflow-x-auto">
                        <div className="min-w-[820px]">
                            {/* Day Column Headers */}
                            <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/75 dark:bg-zinc-950/60">
                                <div className="py-3 text-center text-[10px] font-medium text-zinc-400 flex items-center justify-center">
                                    {loadingEvents ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                                    ) : (
                                        <Clock className="w-3.5 h-3.5" />
                                    )}
                                </div>
                                {weekDays.map((wd) => {
                                    const isToday = wd.key === todayKey;
                                    const dayTasks = tasksByDay.get(wd.key) ?? [];
                                    return (
                                        <div
                                            key={wd.key}
                                            className={`px-2 py-2.5 border-l border-zinc-100 dark:border-zinc-800/80 flex flex-col items-center gap-1 ${
                                                isToday
                                                    ? "bg-amber-50/60 dark:bg-amber-500/10"
                                                    : ""
                                            }`}
                                        >
                                            <span
                                                className={`text-[11px] font-semibold uppercase tracking-wider ${
                                                    isToday
                                                        ? "text-amber-600 dark:text-amber-400"
                                                        : "text-zinc-400 dark:text-zinc-500"
                                                }`}
                                            >
                                                {t.weekdaysShort[wd.dow]}
                                            </span>
                                            <span
                                                className={`w-7 h-7 rounded-full text-sm font-bold flex items-center justify-center ${
                                                    isToday
                                                        ? "bg-amber-500 text-white shadow-xs"
                                                        : "text-zinc-800 dark:text-zinc-200"
                                                }`}
                                            >
                                                {wd.date.getDate()}
                                            </span>

                                            {/* Tasks due on this day */}
                                            {dayTasks.length > 0 && (
                                                <div className="w-full space-y-1 mt-1">
                                                    {dayTasks.slice(0, 2).map((task) => {
                                                        const overdue = isTaskOverdue(
                                                            task.due_date,
                                                            task.status
                                                        );
                                                        return (
                                                            <button
                                                                key={task.id}
                                                                type="button"
                                                                onClick={() => onSelectTask(task)}
                                                                title={task.title}
                                                                className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 truncate transition cursor-pointer ${
                                                                    task.status === "done"
                                                                        ? "bg-zinc-200/70 dark:bg-zinc-800 text-zinc-400 line-through"
                                                                        : overdue
                                                                          ? "bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300"
                                                                          : "bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-700 hover:border-amber-400"
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                                        PRIORITY_DOTS[task.priority]
                                                                    }`}
                                                                />
                                                                <span className="truncate">
                                                                    {task.title}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                    {dayTasks.length > 2 && (
                                                        <p className="text-[10px] text-center text-zinc-400">
                                                            +{dayTasks.length - 2} more
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Scrollable Hourly Grid (06:00 -> 23:00) */}
                            <div className="max-h-[640px] overflow-y-auto">
                                <div
                                    className="grid grid-cols-[64px_repeat(7,1fr)] relative"
                                    style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}
                                >
                                    {/* Left Time Axis */}
                                    <div className="relative bg-zinc-50/40 dark:bg-zinc-950/30">
                                        {hours.map((h, i) => (
                                            <div
                                                key={h}
                                                style={{
                                                    top: i * HOUR_HEIGHT,
                                                    height: HOUR_HEIGHT,
                                                }}
                                                className="absolute inset-x-0 pr-2.5 flex justify-end"
                                            >
                                                <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 -translate-y-2">
                                                    {String(h).padStart(2, "0")}:00
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* 7 Day Columns */}
                                    {weekDays.map((wd) => {
                                        const isToday = wd.key === todayKey;
                                        const dayEvents = getEventsForDay(wd.dow, wd.key);

                                        return (
                                            <div
                                                key={wd.key}
                                                className={`relative border-l border-zinc-100 dark:border-zinc-800/80 ${
                                                    isToday
                                                        ? "bg-amber-50/20 dark:bg-amber-500/[0.03]"
                                                        : ""
                                                }`}
                                            >
                                                {/* Clickable hour slots */}
                                                {hours.map((h, i) => (
                                                    <button
                                                        key={h}
                                                        type="button"
                                                        onClick={() =>
                                                            openNewModal(wd.dow, h, wd.key)
                                                        }
                                                        style={{
                                                            top: i * HOUR_HEIGHT,
                                                            height: HOUR_HEIGHT,
                                                        }}
                                                        aria-label={`Add event ${t.weekdaysFull[wd.dow]} ${h}:00`}
                                                        className="group absolute inset-x-0 border-b border-zinc-100/90 dark:border-zinc-800/70 hover:bg-amber-50/60 dark:hover:bg-amber-500/10 transition-colors cursor-pointer"
                                                    >
                                                        <span className="opacity-0 group-hover:opacity-100 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 transition">
                                                            <Plus className="w-3 h-3" />
                                                        </span>
                                                    </button>
                                                ))}

                                                {/* Live red current-time indicator line */}
                                                {isToday && showNowLine && (
                                                    <div
                                                        style={{ top: nowLineTop }}
                                                        className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                                                    >
                                                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 -ml-1.5 shadow-xs" />
                                                        <div className="flex-1 h-[2px] bg-rose-500/85" />
                                                    </div>
                                                )}

                                                {/* Timetable Event Blocks */}
                                                {dayEvents.map((ev) => {
                                                    const clampedStart = Math.max(
                                                        START_HOUR * 60,
                                                        ev.start_minutes
                                                    );
                                                    const clampedEnd = Math.min(
                                                        END_HOUR * 60,
                                                        ev.end_minutes
                                                    );
                                                    if (clampedEnd <= clampedStart) return null;

                                                    const topPx =
                                                        ((clampedStart - START_HOUR * 60) / 60) *
                                                        HOUR_HEIGHT;
                                                    const heightPx = Math.max(
                                                        28,
                                                        ((clampedEnd - clampedStart) / 60) *
                                                            HOUR_HEIGHT -
                                                            3
                                                    );
                                                    const style =
                                                        COLOR_STYLES[ev.color] ?? COLOR_STYLES.amber;
                                                    const isCompact = heightPx < 48;

                                                    return (
                                                        <button
                                                            key={ev.id}
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openEditModal(ev);
                                                            }}
                                                            style={{
                                                                top: topPx + 1,
                                                                height: heightPx,
                                                            }}
                                                            className={`absolute left-1 right-1 z-10 rounded-xl border border-l-[3.5px] px-2 py-1.5 text-left shadow-xs hover:shadow-md transition overflow-hidden flex flex-col justify-start cursor-pointer ${style.block}`}
                                                        >
                                                            <div className="flex items-start justify-between gap-1">
                                                                <p className="text-xs font-semibold leading-tight truncate">
                                                                    {ev.title}
                                                                </p>
                                                                {ev.is_recurring && (
                                                                    <Repeat className="w-3 h-3 shrink-0 opacity-60 mt-0.5" />
                                                                )}
                                                            </div>
                                                            {!isCompact && (
                                                                <p
                                                                    className={`text-[10px] font-mono mt-0.5 truncate ${style.timeText}`}
                                                                >
                                                                    {minutesToTimeStr(ev.start_minutes)}–
                                                                    {minutesToTimeStr(ev.end_minutes)}
                                                                </p>
                                                            )}
                                                            {!isCompact &&
                                                                ev.location &&
                                                                heightPx >= 64 && (
                                                                    <p className="text-[10px] opacity-80 mt-0.5 inline-flex items-center gap-0.5 truncate">
                                                                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                                                                        <span className="truncate">
                                                                            {ev.location}
                                                                        </span>
                                                                    </p>
                                                                )}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* MONTH VIEW */
                    <>
                        <div className="grid grid-cols-7 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                            {t.weekdaysShort.map((day) => (
                                <div
                                    key={day}
                                    className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500"
                                >
                                    {day}
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100 dark:divide-zinc-800/80">
                            {monthCells.map((cell) => {
                                const dayTasks = tasksByDay.get(cell.key) ?? [];
                                const dayEvents = getEventsForDay(cell.dow, cell.key);
                                const isToday = cell.key === todayKey;

                                return (
                                    <div
                                        key={cell.key}
                                        className={`min-h-[112px] p-2 flex flex-col gap-1 ${
                                            cell.inCurrentMonth
                                                ? "bg-white/80 dark:bg-zinc-900/70"
                                                : "bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 dark:text-zinc-600"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-0.5">
                                            <span
                                                className={`text-xs font-medium w-6 h-6 rounded-full flex items-center justify-center ${
                                                    isToday
                                                        ? "bg-amber-500 text-white"
                                                        : cell.inCurrentMonth
                                                          ? "text-zinc-700 dark:text-zinc-300"
                                                          : "text-zinc-400 dark:text-zinc-600"
                                                }`}
                                            >
                                                {cell.date.getDate()}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => openNewModal(cell.dow, 8, cell.key)}
                                                aria-label="Add schedule block"
                                                className="opacity-0 hover:opacity-100 focus:opacity-100 p-0.5 rounded text-zinc-400 hover:text-amber-500 transition cursor-pointer"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                            </button>
                                        </div>

                                        <div className="space-y-1 overflow-y-auto max-h-[86px]">
                                            {dayEvents.map((ev) => {
                                                const style =
                                                    COLOR_STYLES[ev.color] ?? COLOR_STYLES.amber;
                                                return (
                                                    <button
                                                        key={`ev-${ev.id}`}
                                                        type="button"
                                                        onClick={() => openEditModal(ev)}
                                                        title={`${ev.title} (${minutesToTimeStr(ev.start_minutes)}–${minutesToTimeStr(ev.end_minutes)})`}
                                                        className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 truncate transition cursor-pointer ${style.monthPill}`}
                                                    >
                                                        <span className="font-mono opacity-80 shrink-0">
                                                            {minutesToTimeStr(ev.start_minutes)}
                                                        </span>
                                                        <span className="truncate">{ev.title}</span>
                                                    </button>
                                                );
                                            })}

                                            {dayTasks.map((task) => {
                                                const isDone = task.status === "done";
                                                const overdue = isTaskOverdue(
                                                    task.due_date,
                                                    task.status
                                                );
                                                return (
                                                    <button
                                                        key={`task-${task.id}`}
                                                        type="button"
                                                        onClick={() => onSelectTask(task)}
                                                        title={task.title}
                                                        className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1.5 truncate transition cursor-pointer ${
                                                            isDone
                                                                ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 line-through"
                                                                : overdue
                                                                  ? "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                                  : "bg-zinc-100/90 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-amber-50 dark:hover:bg-amber-500/20"
                                                        }`}
                                                    >
                                                        <span
                                                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                                PRIORITY_DOTS[task.priority]
                                                            }`}
                                                        />
                                                        <span className="truncate">
                                                            {task.title}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>

            {/* Unscheduled tasks tray */}
            {unscheduledTasks.length > 0 && (
                <div className="bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-xs space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        {t.calNoDeadline} ({unscheduledTasks.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {unscheduledTasks.map((task) => (
                            <button
                                key={task.id}
                                type="button"
                                onClick={() => onSelectTask(task)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-500/20 border border-zinc-200/80 dark:border-zinc-700 hover:border-amber-200 dark:hover:border-amber-500/40 text-xs text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
                            >
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                        PRIORITY_DOTS[task.priority]
                                    }`}
                                />
                                <span
                                    className={
                                        task.status === "done"
                                            ? "line-through text-zinc-400"
                                            : ""
                                    }
                                >
                                    {task.title}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Create / Edit Timetable Block Modal */}
            {modalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                >
                    <div
                        onClick={() => setModalOpen(false)}
                        className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px] animate-fade-in"
                    />
                    <div className="relative z-10 w-full max-w-md bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-zinc-200/90 dark:border-zinc-800 rounded-2xl shadow-2xl p-5 animate-toast-in">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                {editingEvent ? t.calEditBlock : t.calNewBlock}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Close"
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {formError && (
                            <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleSaveEvent} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                                    {t.calTitleLabel}
                                </label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={formTitle}
                                    onChange={(e) => setFormTitle(e.target.value)}
                                    placeholder={t.calTitlePlaceholder}
                                    className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                                        {t.calDayLabel}
                                    </label>
                                    <select
                                        value={formDay}
                                        onChange={(e) => setFormDay(Number(e.target.value))}
                                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-amber-500 cursor-pointer"
                                    >
                                        {t.weekdaysFull.map((dayName, idx) => (
                                            <option key={idx} value={idx}>
                                                {dayName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                                        {t.calStartLabel}
                                    </label>
                                    <input
                                        type="time"
                                        required
                                        value={formStart}
                                        onChange={(e) => setFormStart(e.target.value)}
                                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-amber-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                                        {t.calEndLabel}
                                    </label>
                                    <input
                                        type="time"
                                        required
                                        value={formEnd}
                                        onChange={(e) => setFormEnd(e.target.value)}
                                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-amber-500"
                                    />
                                </div>
                            </div>

                            {/* Repeat Weekly toggle */}
                            <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 cursor-pointer">
                                <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                    <Repeat className="w-3.5 h-3.5 text-amber-500" />
                                    {t.calRepeatWeekly}
                                </span>
                                <input
                                    type="checkbox"
                                    checked={formRecurring}
                                    onChange={(e) => setFormRecurring(e.target.checked)}
                                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                                />
                            </label>

                            {!formRecurring && (
                                <div>
                                    <input
                                        type="date"
                                        required
                                        value={formEventDate}
                                        onChange={(e) => {
                                            setFormEventDate(e.target.value);
                                            const parsed = new Date(`${e.target.value}T00:00:00`);
                                            if (!Number.isNaN(parsed.getTime())) {
                                                setFormDay((parsed.getDay() + 6) % 7);
                                            }
                                        }}
                                        className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-amber-500"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                                    {t.calLocationLabel}
                                </label>
                                <input
                                    type="text"
                                    value={formLocation}
                                    onChange={(e) => setFormLocation(e.target.value)}
                                    placeholder={t.calLocationPlaceholder}
                                    className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                                    {t.calColorLabel}
                                </label>
                                <div className="flex items-center gap-2.5">
                                    {COLOR_OPTIONS.map((c) => (
                                        <button
                                            key={c}
                                            type="button"
                                            onClick={() => setFormColor(c)}
                                            aria-label={c}
                                            className={`w-6 h-6 rounded-full ${COLOR_STYLES[c].swatch} transition cursor-pointer ${
                                                formColor === c
                                                    ? "ring-2 ring-offset-2 ring-zinc-900 dark:ring-white dark:ring-offset-zinc-900 scale-110"
                                                    : "opacity-75 hover:opacity-100"
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                                    {t.calNoteLabel}
                                </label>
                                <textarea
                                    rows={2}
                                    value={formNote}
                                    onChange={(e) => setFormNote(e.target.value)}
                                    placeholder={t.calNotePlaceholder}
                                    className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-amber-500 resize-none"
                                />
                            </div>

                            <div className="pt-2 flex items-center justify-between gap-2">
                                {editingEvent ? (
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={handleDeleteEvent}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        {t.calDelete}
                                    </button>
                                ) : (
                                    <span />
                                )}

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setModalOpen(false)}
                                        className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                                    >
                                        {t.cancel}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white shadow-xs transition cursor-pointer"
                                    >
                                        {saving && (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        )}
                                        {t.calSave}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
