UPDATE ai_shop_settings SET retention_days=30 WHERE retention_days>30;
ALTER TABLE ai_shop_settings ADD CHECK(retention_days<=30);
UPDATE ai_conversations SET expires_at=created_at+interval '720 hours' WHERE expires_at>created_at+interval '720 hours';
ALTER TABLE ai_conversations ADD CHECK(expires_at<=created_at+interval '720 hours');

CREATE POLICY notification_conversation_delete ON ai_notifications FOR DELETE TO atelier_app
  USING (tenant_id=current_tenant() AND resource='CONVERSATION');
GRANT DELETE ON ai_notifications TO atelier_app;
CREATE FUNCTION delete_expired_conversation_notifications() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
  DELETE FROM public.ai_notifications WHERE tenant_id=OLD.tenant_id AND resource='CONVERSATION' AND entity_id=OLD.id;
  RETURN OLD;
END $$;
CREATE TRIGGER delete_conversation_notifications AFTER DELETE ON ai_conversations
  FOR EACH ROW EXECUTE FUNCTION delete_expired_conversation_notifications();
