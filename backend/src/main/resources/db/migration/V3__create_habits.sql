-- =============================================
-- V3: Habits and Habit Logs
-- =============================================

CREATE TABLE habits (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    category        VARCHAR(100),
    tracking_type   VARCHAR(20) NOT NULL DEFAULT 'BOOLEAN' CHECK (tracking_type IN ('BOOLEAN', 'COUNT', 'DURATION')),
    target_value    NUMERIC(10, 2),
    unit            VARCHAR(50),
    frequency       VARCHAR(20) NOT NULL DEFAULT 'DAILY' CHECK (frequency IN ('DAILY', 'WEEKDAYS', 'WEEKLY', 'CUSTOM')),
    schedule_days   VARCHAR(50),  -- comma-separated day numbers (1=Mon..7=Sun) for CUSTOM frequency
    start_date      DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date        DATE,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'ARCHIVED')),
    color           VARCHAR(7),
    sort_order      INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE habit_logs (
    id              BIGSERIAL PRIMARY KEY,
    habit_id        BIGINT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    scheduled_date  DATE NOT NULL,
    value           NUMERIC(10, 2),
    completed       BOOLEAN NOT NULL DEFAULT FALSE,
    note            TEXT,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (habit_id, scheduled_date)
);

CREATE INDEX idx_habits_user ON habits(user_id);
CREATE INDEX idx_habits_status ON habits(status);
CREATE INDEX idx_habit_logs_habit ON habit_logs(habit_id);
CREATE INDEX idx_habit_logs_date ON habit_logs(scheduled_date);
CREATE INDEX idx_habit_logs_completed ON habit_logs(completed);
