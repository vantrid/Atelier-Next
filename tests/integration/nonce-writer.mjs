import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join,resolve} from 'node:path';
import {realpathSync} from 'node:fs';

const [scope,nonce]=process.argv.slice(2);
assert.match(scope,/^atelier_restore_[0-9a-f]{12}$/);
assert.match(nonce,/^[0-9a-f-]{36}$/);
const journal=resolve('transport.sqlite');
assert.equal(realpathSync(journal),join(resolve(import.meta.dirname,'../../.atelier/integration-lab/gate47'),scope+'-checkout','transport.sqlite'));
const ledger=new DatabaseSync(journal);
try{assert.equal(ledger.prepare('INSERT INTO receipts VALUES(?,?)').run(scope,nonce).changes,1)}
finally{ledger.close()}
