ALTER TABLE domains ADD COLUMN verified_until timestamptz;
UPDATE domains SET verified_until=now()+interval '7 days' WHERE verification='VERIFIED';
GRANT UPDATE (verified_until) ON domains TO atelier_app;
CREATE INDEX domains_due_dns ON domains(checked_at,host) WHERE verification='VERIFIED' AND revoked_at IS NULL;

CREATE TABLE saas_backup_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL CHECK(scope IN ('FULL','TENANT')),
  action text NOT NULL CHECK(action IN ('BACKUP','RESTORE')),
  checked_at timestamptz NOT NULL DEFAULT now(),
  tables int NOT NULL CHECK(tables>=0),
  digest text CHECK(digest ~ '^[a-f0-9]{64}$')
);
GRANT SELECT ON saas_backup_checks TO atelier_app;
