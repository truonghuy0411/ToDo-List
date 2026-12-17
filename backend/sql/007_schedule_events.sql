-- Weekly timetable & calendar events (Google Calendar style)
CREATE TABLE IF NOT EXISTS schedule_events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    location VARCHAR(120),
    note TEXT,
    color VARCHAR(20) NOT NULL DEFAULT 'amber'
        CHECK (color IN ('amber', 'sky', 'emerald', 'rose', 'violet', 'indigo')),
    -- 0 = Monday ... 6 = Sunday (matches Monday-first timetable)
    day_of_week SMALLINT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    start_minutes SMALLINT NOT NULL CHECK (start_minutes >= 0 AND start_minutes < 1440),
    end_minutes SMALLINT NOT NULL CHECK (end_minutes > start_minutes AND end_minutes <= 1440),
    is_recurring BOOLEAN NOT NULL DEFAULT TRUE,
    -- For one-off (non-recurring) events, stores YYYY-MM-DD
    event_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedule_events_user_id ON schedule_events(user_id);
