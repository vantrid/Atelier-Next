-- Only installed by the synthetic integration launcher. The runtime role
-- deliberately has no UPDATE privilege on platform_sessions or shop_sessions.
CREATE FUNCTION integration_guard_actor() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 IF TG_TABLE_NAME IN ('platform_sessions','shop_sessions') THEN
  actor := OLD.user_id;
 ELSE
  actor := OLD.id;
 END IF;
 PERFORM pg_advisory_xact_lock(48026,hashtext(actor::text));
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END
$$;
CREATE TRIGGER integration_platform_session BEFORE DELETE OR UPDATE ON platform_sessions
 FOR EACH ROW EXECUTE FUNCTION integration_guard_actor();
CREATE TRIGGER integration_shop_session BEFORE DELETE OR UPDATE ON shop_sessions
 FOR EACH ROW EXECUTE FUNCTION integration_guard_actor();
CREATE TRIGGER integration_platform_actor BEFORE UPDATE OF active OR DELETE ON platform_users
 FOR EACH ROW EXECUTE FUNCTION integration_guard_actor();
CREATE TRIGGER integration_shop_actor BEFORE UPDATE OF active,role OR DELETE ON shop_users
 FOR EACH ROW EXECUTE FUNCTION integration_guard_actor();
