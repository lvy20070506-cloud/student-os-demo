BEGIN;
ALTER TABLE student_os.calendar_events ADD COLUMN IF NOT EXISTS excluded_dates date[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS repeat_until date;
COMMIT;
NOTIFY pgrst, 'reload schema';
