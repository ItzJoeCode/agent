import { runJob } from '../../orchestrator/orchestrator';
import fs from 'fs';
import path from 'path';

async function run() {
  const input = { project_name: 'DupApp', description: 'first' } as any;
  const r1 = await runJob(input);
  if (r1.status !== 'success') {
    console.error('duplicate_project: first job failed unexpectedly', r1);
    process.exit(1);
  }

  // Second job with same project_name should fail due to existing directory
  const r2 = await runJob(input);
  if (r2.status === 'success') {
    console.error('duplicate_project: second job succeeded but should have failed');
    process.exit(1);
  }

  // Clean up created repo
  const repo = path.join(process.cwd(), 'agent_output', 'dupapp');
  if (fs.existsSync(repo)) {
    // leave it for inspection; not deleting automatically
  }

  console.log('duplicate_project: PASS');
}

run().then(() => process.exit(0)).catch((e) => { console.error('duplicate_project: FAIL', e); process.exit(1); });
