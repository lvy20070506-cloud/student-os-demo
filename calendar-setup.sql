BEGIN;
CREATE TABLE IF NOT EXISTS student_os.calendar_categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60), color text NOT NULL CHECK(color ~ '^#[0-9a-fA-F]{6}$'), UNIQUE(user_id,name));
CREATE TABLE IF NOT EXISTS student_os.calendar_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 200), category text NOT NULL, color text NOT NULL CHECK(color ~ '^#[0-9a-fA-F]{6}$'),
 start_date date NOT NULL, end_date date NOT NULL CHECK(end_date >= start_date), all_day boolean NOT NULL DEFAULT true,
 start_time time, end_time time, notes text NOT NULL DEFAULT '', recurrence text NOT NULL DEFAULT 'none' CHECK(recurrence IN ('none','weekly','monthly','yearly')),
 reminder integer NOT NULL DEFAULT 0 CHECK(reminder IN (0,5,15,30,60,1440)),
 CHECK(all_day OR (start_time IS NOT NULL AND end_time IS NOT NULL AND (end_date > start_date OR end_time > start_time))));
ALTER TABLE student_os.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_os.calendar_categories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_os.calendar_events, student_os.calendar_categories FROM anon;
GRANT USAGE ON SCHEMA student_os TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON student_os.calendar_events,student_os.calendar_categories TO authenticated;
DROP POLICY IF EXISTS calendar_owner ON student_os.calendar_events;
CREATE POLICY calendar_owner ON student_os.calendar_events FOR ALL TO authenticated USING(auth.uid()=user_id) WITH CHECK(auth.uid()=user_id);
DROP POLICY IF EXISTS calendar_owner ON student_os.calendar_categories;
CREATE POLICY calendar_owner ON student_os.calendar_categories FOR ALL TO authenticated USING(auth.uid()=user_id) WITH CHECK(auth.uid()=user_id);
COMMIT;
NOTIFY pgrst, 'reload schema';
