-- Run after admin-setup.sql and calendar-setup.sql in Supabase SQL Editor.
BEGIN;
CREATE TABLE IF NOT EXISTS student_os.member_profiles (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT '' CHECK(char_length(display_name)<=80),
 disabled boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS student_os.member_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid NOT NULL,
 target_id uuid NOT NULL, action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE student_os.member_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_os.member_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_os.member_profiles,student_os.member_audit FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION student_os.member_active() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT auth.uid() IS NOT NULL AND NOT EXISTS(SELECT 1 FROM student_os.member_profiles WHERE user_id=auth.uid() AND disabled)
$$;
CREATE OR REPLACE FUNCTION student_os.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT student_os.member_active() AND EXISTS(SELECT 1 FROM student_os.admin_members WHERE user_id=auth.uid())
$$;
REVOKE ALL ON FUNCTION student_os.member_active(),student_os.is_admin() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION student_os.member_active(),student_os.is_admin() TO authenticated;
-- Restrictive policies combine with existing owner policies, not replace them.
DO $$ DECLARE t record; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='student_os' AND tablename IN ('tasks','courses','exams','study_logs','daily_checkins','calendar_events','calendar_categories','admin_announcements','admin_feedback','periods','user_settings','profiles') LOOP
 EXECUTE format('ALTER TABLE student_os.%I ENABLE ROW LEVEL SECURITY',t.tablename);
 EXECUTE format('DROP POLICY IF EXISTS member_active_gate ON student_os.%I',t.tablename);
 EXECUTE format('CREATE POLICY member_active_gate ON student_os.%I AS RESTRICTIVE FOR ALL TO authenticated USING (student_os.member_active()) WITH CHECK (student_os.member_active())',t.tablename);
 END LOOP;
END $$;
CREATE OR REPLACE FUNCTION student_os.member_list(p_search text DEFAULT '',p_offset integer DEFAULT 0) RETURNS TABLE(id uuid,email text,created_at timestamptz,last_sign_in_at timestamptz,is_admin boolean,display_name text,disabled boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT u.id,u.email::text,u.created_at,u.last_sign_in_at,EXISTS(SELECT 1 FROM student_os.admin_members a WHERE a.user_id=u.id),coalesce(p.display_name,''),coalesce(p.disabled,false) FROM auth.users u LEFT JOIN student_os.member_profiles p ON p.user_id=u.id WHERE strpos(lower(coalesce(u.email,'')||' '||coalesce(p.display_name,'')),lower(coalesce(p_search,'')))>0 OR coalesce(p_search,'')='' ORDER BY u.created_at DESC,u.id LIMIT 50 OFFSET greatest(coalesce(p_offset,0),0);
END $$;
CREATE OR REPLACE FUNCTION student_os.member_detail(p_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb; BEGIN
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 SELECT jsonb_build_object('id',u.id,'email',u.email,'created_at',u.created_at,'last_sign_in_at',u.last_sign_in_at,'verified',u.email_confirmed_at IS NOT NULL,'display_name',coalesce(p.display_name,''),'disabled',coalesce(p.disabled,false),'is_admin',EXISTS(SELECT 1 FROM student_os.admin_members a WHERE a.user_id=u.id),'tasks',(SELECT count(*) FROM student_os.tasks WHERE user_id=u.id),'courses',(SELECT count(*) FROM student_os.courses WHERE user_id=u.id),'exams',(SELECT count(*) FROM student_os.exams WHERE user_id=u.id),'logs',(SELECT count(*) FROM student_os.study_logs WHERE user_id=u.id),'events',(SELECT count(*) FROM student_os.calendar_events WHERE user_id=u.id)) INTO result FROM auth.users u LEFT JOIN student_os.member_profiles p ON p.user_id=u.id WHERE u.id=p_id;
 IF result IS NULL THEN RAISE EXCEPTION 'Member not found'; END IF; RETURN result;
END $$;
CREATE OR REPLACE FUNCTION student_os.member_update(p_id uuid,p_name text,p_disabled boolean,p_admin boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 LOCK TABLE student_os.admin_members IN SHARE ROW EXCLUSIVE MODE;
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF p_id IS NULL OR p_name IS NULL OR char_length(p_name)>80 OR p_disabled IS NULL OR p_admin IS NULL THEN RAISE EXCEPTION 'Invalid input'; END IF;
 IF p_id=auth.uid() AND (p_disabled OR NOT p_admin) THEN RAISE EXCEPTION 'Cannot disable or demote yourself'; END IF;
 IF p_disabled AND p_admin THEN RAISE EXCEPTION 'Disabled member cannot be administrator'; END IF;
 INSERT INTO student_os.member_profiles(user_id,display_name,disabled) VALUES(p_id,btrim(p_name),p_disabled) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,disabled=excluded.disabled;
 IF p_admin THEN INSERT INTO student_os.admin_members(user_id) VALUES(p_id) ON CONFLICT DO NOTHING; ELSE DELETE FROM student_os.admin_members WHERE user_id=p_id; END IF;
 INSERT INTO student_os.member_audit(actor_id,target_id,action) VALUES(auth.uid(),p_id,format('update: admin=%s disabled=%s',p_admin,p_disabled));
END $$;
CREATE OR REPLACE FUNCTION student_os.member_audit_list() RETURNS TABLE(created_at timestamptz,actor_id uuid,target_id uuid,action text) LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT a.created_at,a.actor_id,a.target_id,a.action FROM student_os.member_audit a ORDER BY a.created_at DESC LIMIT 100;
END $$;
REVOKE ALL ON FUNCTION student_os.member_list(text,integer),student_os.member_detail(uuid),student_os.member_update(uuid,text,boolean,boolean),student_os.member_audit_list() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION student_os.member_list(text,integer),student_os.member_detail(uuid),student_os.member_update(uuid,text,boolean,boolean),student_os.member_audit_list() TO authenticated;
COMMIT;
NOTIFY pgrst,'reload schema';
