-- Run in Supabase SQL Editor as postgres. Existing student tables are not modified.
BEGIN;
CREATE TABLE IF NOT EXISTS student_os.admin_members (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE student_os.admin_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_os.admin_members FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION student_os.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT EXISTS (SELECT 1 FROM student_os.admin_members WHERE user_id = auth.uid()) $$;
REVOKE ALL ON FUNCTION student_os.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION student_os.is_admin() TO authenticated;
CREATE OR REPLACE FUNCTION student_os.admin_stats() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('members',(SELECT count(*) FROM auth.users),'active',(SELECT count(*) FROM auth.users WHERE last_sign_in_at >= now()-interval '24 hours'),'tasks',(SELECT count(*) FROM student_os.tasks),'courses',(SELECT count(*) FROM student_os.courses),'exams',(SELECT count(*) FROM student_os.exams),'logs',(SELECT count(*) FROM student_os.study_logs));
END $$;
CREATE OR REPLACE FUNCTION student_os.admin_users(p_search text DEFAULT '', p_offset integer DEFAULT 0) RETURNS TABLE(id uuid,email text,created_at timestamptz,last_sign_in_at timestamptz,is_admin boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT u.id,u.email::text,u.created_at,u.last_sign_in_at,EXISTS(SELECT 1 FROM student_os.admin_members a WHERE a.user_id=u.id) FROM auth.users u WHERE strpos(lower(coalesce(u.email,'')),lower(coalesce(p_search,'')))>0 OR coalesce(p_search,'')='' ORDER BY u.created_at DESC,u.id LIMIT 50 OFFSET greatest(coalesce(p_offset,0),0);
END $$;
REVOKE ALL ON FUNCTION student_os.admin_stats(), student_os.admin_users(text,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION student_os.admin_stats(), student_os.admin_users(text,integer) TO authenticated;
CREATE TABLE IF NOT EXISTS student_os.admin_announcements (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 120), body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 3000), published boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS student_os.admin_feedback (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE, body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000), resolved boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE student_os.admin_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_os.admin_feedback ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_os.admin_announcements, student_os.admin_feedback FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA student_os TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON student_os.admin_announcements TO authenticated;
GRANT SELECT ON student_os.admin_feedback TO authenticated;
GRANT INSERT(body), UPDATE(resolved) ON student_os.admin_feedback TO authenticated;
DROP POLICY IF EXISTS announcements_read ON student_os.admin_announcements;
CREATE POLICY announcements_read ON student_os.admin_announcements FOR SELECT TO authenticated USING (published OR student_os.is_admin());
DROP POLICY IF EXISTS announcements_admin ON student_os.admin_announcements;
CREATE POLICY announcements_admin ON student_os.admin_announcements FOR ALL TO authenticated USING (student_os.is_admin()) WITH CHECK (student_os.is_admin());
DROP POLICY IF EXISTS feedback_read ON student_os.admin_feedback;
CREATE POLICY feedback_read ON student_os.admin_feedback FOR SELECT TO authenticated USING (student_os.is_admin());
DROP POLICY IF EXISTS feedback_insert ON student_os.admin_feedback;
CREATE POLICY feedback_insert ON student_os.admin_feedback FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid() AND NOT resolved);
DROP POLICY IF EXISTS feedback_update ON student_os.admin_feedback;
CREATE POLICY feedback_update ON student_os.admin_feedback FOR UPDATE TO authenticated USING (student_os.is_admin()) WITH CHECK (student_os.is_admin());
COMMIT;
NOTIFY pgrst, 'reload schema';
-- Separately run after replacing the email with your registered account:
-- INSERT INTO student_os.admin_members(user_id) SELECT id FROM auth.users WHERE email='YOUR_EMAIL' ON CONFLICT DO NOTHING;
