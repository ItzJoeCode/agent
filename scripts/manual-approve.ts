import { findJob, saveJob } from '../orchestrator/state';
import { resumeJob } from '../orchestrator/orchestrator';

(async function run() {
  try {
    const id = 'manual-1';
    const job = findJob(id);
    if (!job) {
      console.error('job not found');
      process.exit(2);
    }
    job.approved = true;
    saveJob(job as any);
    console.log('approved job, attempting resume...');
    const res = await resumeJob(id);
    console.log('resume result:', res);
    process.exit(0);
  } catch (e: any) {
    console.error('approve failed', e?.message || e);
    process.exit(1);
  }
})();
