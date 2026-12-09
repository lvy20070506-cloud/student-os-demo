-- Run once in Supabase SQL Editor before deploying the updated site.
BEGIN;
ALTER TABLE student_os.study_logs
 ADD COLUMN IF NOT EXISTS break_duration integer NOT NULL DEFAULT 0 CHECK (break_duration >= 0),
 ADD COLUMN IF NOT EXISTS timer_mode text NOT NULL DEFAULT 'manual' CHECK (timer_mode IN ('manual','free','pomodoro')),
 ADD COLUMN IF NOT EXISTS pomodoro_count integer NOT NULL DEFAULT 0 CHECK (pomodoro_count >= 0);
COMMIT;
NOTIFY pgrst, 'reload schema';
