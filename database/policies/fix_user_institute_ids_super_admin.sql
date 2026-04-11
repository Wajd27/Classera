-- Fix: users with user_type = super_admin in public.users but no row in super_admins
-- previously fell through auth.user_institute_ids() and got an empty UUID[], which broke
-- RLS-scoped reads (e.g. teachers for course assignment) even though the UI could list users.
-- Run against your DB if you use RLS from database/policies/rls_policies.sql.

CREATE OR REPLACE FUNCTION auth.user_institute_ids() RETURNS UUID[] AS $$
DECLARE
    u_type user_type_enum;
    institute_ids UUID[];
BEGIN
    u_type := auth.user_type();

    IF auth.is_super_admin() THEN
        SELECT ARRAY_AGG(id) INTO institute_ids FROM institutes;
    ELSIF u_type = 'super_admin' THEN
        SELECT ARRAY_AGG(id) INTO institute_ids FROM institutes WHERE is_active = true;
    ELSIF u_type = 'institute_manager' THEN
        SELECT ARRAY_AGG(institute_id) INTO institute_ids
        FROM institute_managers
        WHERE user_id = auth.user_id() AND is_active = true;
    ELSIF u_type = 'teacher' THEN
        SELECT ARRAY_AGG(institute_id) INTO institute_ids
        FROM teachers
        WHERE user_id = auth.user_id() AND is_active = true;
    ELSIF u_type = 'student' THEN
        SELECT ARRAY_AGG(institute_id) INTO institute_ids
        FROM students
        WHERE user_id = auth.user_id() AND is_active = true;
    END IF;

    RETURN COALESCE(institute_ids, ARRAY[]::UUID[]);
END;
$$ LANGUAGE plpgsql STABLE;
