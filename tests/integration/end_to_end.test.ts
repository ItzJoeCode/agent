import { runJob } from '../../orchestrator/orchestrator';
import fs from 'fs';
import path from 'path';

async function run() {
  // Build input that will attempt to write > maxFiles to trigger enforcement
  const pages = Array.from({ length: 55 }).map((_, i) => `P${i}`);
  const input = { project_name: 'E2EApp', description: 'e2e test', pages } as any;

  const res = await runJob(input);
  if (res.status === 'success') {
    console.error('end_to_end.test: FAIL, expected failure due to max files');
    process.exit(1);
  }

  // Ensure job recorded as failed in memory/task.db
  const db = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'memory', 'task.db'), 'utf8'));
  const last = db[db.length - 1];
  if (!last || last.status !== 'failed') {
    console.error('end_to_end.test: FAIL, job not recorded as failed');
    process.exit(1);
  }

  console.log('end_to_end.test: PASS');
}

run().then(() => process.exit(0)).catch((e) => {
  console.error('end_to_end.test: FAIL', e?.message || e);
  process.exit(1);
});
