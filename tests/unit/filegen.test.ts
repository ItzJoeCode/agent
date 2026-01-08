import { runFileGen } from '../../workers/filegen.worker';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DEFAULT_CONFIG } from '../../config';

function assert(cond: boolean, msg?: string) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

async function run() {
  // Test allowed write + duplicate prevention
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-test-'));

  const ok = await runFileGen(repo, [{ path: 'README.md', content: 'hello' }]);
  assert(ok.ok, `expected ok write, got ${ok.error || 'unknown'}`);
  const got = fs.readFileSync(path.join(repo, 'README.md'), 'utf8');
  assert(got === 'hello', 'content mismatch');

  const dis = await runFileGen(repo, [{ path: 'etc/passwd', content: 'x' }]);
  assert(!dis.ok && /Disallowed path/i.test(dis.error || ''), 'disallowed path should fail');

  const first = await runFileGen(repo, [{ path: 'src/app/A.tsx', content: 'x' }]);
  assert(first.ok, 'first write should succeed');
  const second = await runFileGen(repo, [{ path: 'src/app/A.tsx', content: 'y' }]);
  assert(!second.ok && /already exists/i.test(second.error || ''), 'duplicate write should fail');

  // Test max files enforced
  const repo2 = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-test-'));
  const tooMany = Array.from({ length: DEFAULT_CONFIG.maxFiles + 1 }).map((_, i) => ({
    path: `src/app/page${i}.tsx`,
    content: 'x',
  }));
  const res = await runFileGen(repo2, tooMany as any);
  assert(!res.ok && /File limit exceeded/i.test(res.error || ''), 'should enforce max files');

  console.log('filegen.test: PASS');
}

run().then(() => process.exit(0)).catch((e) => {
  console.error('filegen.test: FAIL', e?.message || e);
  process.exit(1);
});
