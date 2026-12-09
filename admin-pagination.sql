BEGIN;
CREATE OR REPLACE FUNCTION student_os.member_page(p_search text DEFAULT '',p_offset integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF NOT student_os.is_admin() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 WITH matched AS (SELECT u.id,u.email::text,u.created_at,u.last_sign_in_at,EXISTS(SELECT 1 FROM student_os.admin_members a WHERE a.user_id=u.id) AS is_admin,coalesce(p.display_name,'') AS display_name,coalesce(p.disabled,false) AS disabled FROM auth.users u LEFT JOIN student_os.member_profiles p ON p.user_id=u.id WHERE strpos(lower(coalesce(u.email,'')||' '||coalesce(p.display_name,'')),lower(coalesce(p_search,'')))>0 OR coalesce(p_search,'')=''), page_rows AS (SELECT * FROM matched ORDER BY created_at DESC,id LIMIT 10 OFFSET greatest(coalesce(p_offset,0),0)) SELECT jsonb_build_object('total',(SELECT count(*) FROM matched),'rows',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.created_at DESC,r.id) FROM page_rows r),'[]'::jsonb)) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION student_os.member_page(text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION student_os.member_page(text,integer) TO authenticated;
COMMIT;
NOTIFY pgrst,'reload schema';
