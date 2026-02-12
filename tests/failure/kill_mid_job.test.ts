import fs from 'fs';
import path from 'path';
import { runJob } from '../../orchestrator/orchestrator';

async function run() {
  const name = 'KillApp';
  const runId = 'killtest-' + Date.now();
  const repoPath = path.join(process.cwd(), 'agent_output', `${name.toLowerCase()}-${runId}`);

  // Ensure no kill file
  const kill = path.join(repoPath, '.kill');
  if (fs.existsSync(kill)) fs.unlinkSync(kill);

  // Start a job that will create the repo (provide run_id so we can target it)
  const p = runJob({ project_name: name, run_id: runId } as any);

  // After a short delay, create the kill file to simulate external kill
  setTimeout(() => {
    try {
      fs.mkdirSync(repoPath, { recursive: true });
      fs.writeFileSync(kill, '1');
    } catch (e) {
      // ignore
    }
  }, 50);

  const res = await p;
  if (res.status === 'success') {
    console.error('kill_mid_job: FAIL, job succeeded despite kill file');
    process.exit(1);
  }

  console.log('kill_mid_job: PASS');
}

run().then(() => process.exit(0)).catch((e) => { console.error('kill_mid_job: FAIL', e); process.exit(1); });
