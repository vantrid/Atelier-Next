import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {inspectDeployment} from '../../scripts/preflight-production.mjs';

function fixture() {
  const secret=()=>randomBytes(32).toString('base64url');
  const url=user=>'postgresql://'+user+':'+secret()+'@127.0.0.1/test';
  const caddy={ATELIER_INGRESS_SECRET:secret(),ATELIER_CONFIRMED_HOSTS:'atelier.example.org'};
  const shared={...caddy,ATELIER_EDGE_SECRET:secret(),ATELIER_MODE:'production',NODE_ENV:'production',
    ATELIER_AI_EGRESS:'disabled',ATELIER_ENABLE_MOCKS:'0'};
  const api={...shared,ATELIER_PLATFORM_HOST:'atelier.example.org',ATELIER_DATABASE_URL:url('atelier_app')};
  return {api,worker:{...api},caddy,web:{...shared,ATELIER_API_URL:'http://127.0.0.1:4310'},
    backup:{ATELIER_MIGRATION_URL:url('backup'),ATELIER_BACKUP_KEY:secret()},migrate:{ATELIER_MIGRATION_URL:url('migration')}};
}
test('Cấu hình tách vai trò hợp lệ, không gọi dịch vụ',()=>{
  assert.equal(inspectDeployment(fixture()).valid,true);
  assert.equal(inspectDeployment({}).valid,false);
});
test('Chặn sai host, quyền, khóa, egress và không in bí mật',()=>{
  for(const edit of [
    cfg=>cfg.web.ATELIER_EDGE_SECRET='mismatch',cfg=>cfg.api.ATELIER_AI_EGRESS='groq-fixtures',
    cfg=>cfg.web.ATELIER_API_URL='https://example.org',cfg=>cfg.caddy.ATELIER_CONFIRMED_HOSTS='example.org',
    cfg=>cfg.worker.ATELIER_MIGRATION_URL=cfg.migrate.ATELIER_MIGRATION_URL,
    cfg=>cfg.backup.ATELIER_BACKUP_KEY=cfg.api.ATELIER_INGRESS_SECRET,
    cfg=>cfg.migrate.ATELIER_MIGRATION_URL=cfg.api.ATELIER_DATABASE_URL,
    cfg=>cfg.worker.GROQ_API_KEY=randomBytes(24).toString('hex'),
  ]) {
    const cfg=fixture();
    edit(cfg);
    const report=inspectDeployment(cfg);
    assert.equal(report.valid,false);
    assert.ok(!JSON.stringify(report).includes(cfg.api.ATELIER_DATABASE_URL));
    assert.ok(!JSON.stringify(report).includes(cfg.backup.ATELIER_BACKUP_KEY));
  }
});
