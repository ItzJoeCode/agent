import { runJob } from '../orchestrator/orchestrator';
import { findJob } from '../orchestrator/state';

(async function() {
  try {
    const id = 'debug-test-1';
    const input = { run_id: id, project_name: 'DebugApp', pages: ['Home'] } as any;
    console.log('Input:', input);
    
    const res = await runJob(input);
    console.log('runJob result:', res);
    
    const job = findJob(id);
    console.log('Job state:', {
      status: job?.status,
      requires_approval: (job as any)?.requires_approval,
      approved: (job as any)?.approved,
      current_step: (job as any)?.current_step,
      step_index: (job as any)?.step_index,
    });
  } catch (e) {
    console.error('Error:', e);
  }
})();
