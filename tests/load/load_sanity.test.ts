import { runJob } from '../../orchestrator/orchestrator';
import fs from 'fs';
import path from 'path';

async function run() {
  const names = ['LoadA', 'LoadB', 'LoadC'];
  const inputs = names.map((n) => ({ project_name: n, description: 'load test', pages: ['Home'] }));

  // Run jobs in parallel to simulate load
  const results = await Promise.all(inputs.map((inp) => runJob(inp as any)));

  // Verify we got three results and persisted three job states
  const dbPath = path.join(process.cwd(), 'memory', 'task.db');
  if (!fs.existsSync(dbPath)) {
    console.error('load_sanity: FAIL, memory/task.db missing');
    process.exit(1);
  }
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  if (!Array.isArray(db) || db.length < 3) {
    console.error('load_sanity: FAIL, expected >=3 jobs in DB', db && db.length);
    process.exit(1);
  }

  console.log('load_sanity: PASS', results.map((r) => r.status));
}

run().then(() => process.exit(0)).catch((e) => { console.error('load_sanity: FAIL', e); process.exit(1); });
