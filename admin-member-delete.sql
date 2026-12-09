-- Run after admin-member-upgrade.sql. Back up data before testing.
BEGIN;
CREATE OR REPLACE FUNCTION student_os.member_delete(p_id uuid, p_confirmation text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 LOCK TABLE student_os.admin_members IN SHARE ROW EXCLUSIVE MODE;
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF p_id IS NULL OR p_id=auth.uid() OR p_confirmation IS DISTINCT FROM 'DELETE' THEN RAISE EXCEPTION 'Invalid deletion request'; END IF;
 -- Protect all administrator accounts; demote another administrator first if necessary.
 IF EXISTS(SELECT 1 FROM student_os.admin_members WHERE user_id=p_id) THEN RAISE EXCEPTION 'Cannot delete administrator'; END IF;
 -- Auth foreign keys must cascade or allow deletion; otherwise transaction rolls back.
 DELETE FROM auth.users WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
 INSERT INTO student_os.member_audit(actor_id,target_id,action) VALUES(auth.uid(),p_id,'delete account');
END $$;
REVOKE ALL ON FUNCTION student_os.member_delete(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION student_os.member_delete(uuid,text) TO authenticated;
COMMIT;
NOTIFY pgrst,'reload schema';
