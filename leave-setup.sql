BEGIN;
CREATE TABLE IF NOT EXISTS student_os.leave_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 leave_date date NOT NULL, leave_type text NOT NULL, all_day boolean NOT NULL DEFAULT false,
 periods integer[] NOT NULL DEFAULT '{}', notes text NOT NULL DEFAULT '',
 followups jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(followups)='array'),
 UNIQUE(user_id,leave_date), CHECK(all_day OR cardinality(periods)>0)
);
ALTER TABLE student_os.leave_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_os.leave_records FROM anon;
GRANT USAGE ON SCHEMA student_os TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON student_os.leave_records TO authenticated;
DROP POLICY IF EXISTS leave_owner ON student_os.leave_records;
CREATE POLICY leave_owner ON student_os.leave_records FOR ALL TO authenticated USING ((select auth.uid())=user_id AND student_os.member_active()) WITH CHECK ((select auth.uid())=user_id AND student_os.member_active());
COMMIT;
NOTIFY pgrst,'reload schema';
