import fs from 'fs';
import path from 'path';

const LOGS_DIR = path.join(__dirname, '..', 'memory', 'logs');

export function printJobLog(jobId: string) {
  const jsonPath = path.join(LOGS_DIR, `${jobId}.json`);
  const txtPath = path.join(LOGS_DIR, `${jobId}.log`);
  if (fs.existsSync(txtPath)) {
    console.log(fs.readFileSync(txtPath, 'utf8'));
    return;
  }
  if (!fs.existsSync(jsonPath)) {
    console.error('no log for job', jobId);
    return;
  }
  try {
    const raw = fs.readFileSync(jsonPath, 'utf8');
    const s = JSON.parse(raw);
    console.log(`Job ${s.id} status=${s.status} created=${s.createdAt} updated=${s.updatedAt}`);
    if (s.logs && s.logs.length) {
      for (const entry of s.logs) {
        console.log(`[${entry.ts}] ${entry.step} -> ${entry.status}`);
        if (entry.info) console.log(typeof entry.info === 'string' ? entry.info : JSON.stringify(entry.info, null, 2));
      }
    } else if (s.result) {
      console.log('Result:');
      console.log(JSON.stringify(s.result, null, 2));
    }
  } catch (e) {
    console.error('failed to print log', e);
  }
}

export default { printJobLog };
