-- =============================================
-- V10: Align goals and tasks with entity model
-- =============================================

-- Add sort_order to tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

-- Add type, category, and sort_order to goals
ALTER TABLE goals ADD COLUMN IF NOT EXISTS type VARCHAR(20) NOT NULL DEFAULT 'NUMERIC';
ALTER TABLE goals ADD COLUMN IF NOT EXISTS category VARCHAR(100);
ALTER TABLE goals ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

-- Update goals status check constraint to support ABANDONED and PAUSED as well
ALTER TABLE goals DROP CONSTRAINT IF EXISTS goals_status_check;
ALTER TABLE goals ADD CONSTRAINT goals_status_check 
    CHECK (status IN ('ACTIVE', 'COMPLETED', 'ON_HOLD', 'ARCHIVED', 'ABANDONED', 'PAUSED'));
