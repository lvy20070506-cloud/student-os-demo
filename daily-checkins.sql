BEGIN;
CREATE TABLE IF NOT EXISTS student_os.daily_checkins (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 checkin_date date NOT NULL,
 mood text NOT NULL CHECK (mood IN ('happy','good','neutral','tired','anxious','low')),
 energy_level integer NOT NULL CHECK (energy_level BETWEEN 1 AND 5),
 stress_level integer NOT NULL CHECK (stress_level BETWEEN 1 AND 5),
 available_minutes integer NOT NULL CHECK (available_minutes BETWEEN 0 AND 720),
 recommended_mode text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,checkin_date)
);
ALTER TABLE student_os.daily_checkins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_os.daily_checkins FROM anon;
GRANT USAGE ON SCHEMA student_os TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON student_os.daily_checkins TO authenticated;
DROP POLICY IF EXISTS daily_checkins_owner ON student_os.daily_checkins;
CREATE POLICY daily_checkins_owner ON student_os.daily_checkins FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
COMMIT;
NOTIFY pgrst, 'reload schema';
