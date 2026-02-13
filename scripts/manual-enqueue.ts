import { enqueueJob } from '../queue/redis';

(async function run() {
  try {
    const payload = { run_id: 'manual-1', project_name: 'ManualApp', pages: ['Home'] } as any;
    const job = await enqueueJob(payload as any);
    console.log('enqueued', job.id || job);
    process.exit(0);
  } catch (e: any) {
    console.error('enqueue failed', e?.message || e);
    process.exit(1);
  }
})();
