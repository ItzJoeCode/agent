import { Queue, Worker } from 'bullmq';
import { runJob } from '../orchestrator/orchestrator';

// Use plain connection options to avoid ioredis version/type conflicts
const connection = { host: '127.0.0.1', port: 6379 };

export const jobQueue = new Queue('agent-jobs', { connection });

export async function enqueueJob(input: any) {
  return jobQueue.add('build', input, { removeOnComplete: true, removeOnFail: false });
}

// Worker: runs jobs sequentially; each job calls the orchestrator runJob.
// Note: runJob persists state to memory/task.db.
// Start a worker unless explicitly disabled via AGENT_START_WORKER=0
if (process.env.AGENT_START_WORKER !== '0') {
  // Worker: runs jobs sequentially; each job calls the orchestrator runJob.
  // Note: runJob persists state to memory/task.db.
  new Worker(
    'agent-jobs',
    async (job: any) => {
      try {
        await runJob(job.data);
      } catch (err) {
        // runJob handles persistence; swallow errors here to keep worker alive
        console.error('job failed', err);
      }
    },
    { connection }
  );
}

