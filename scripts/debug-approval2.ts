import { runJob, resumeJob } from '../orchestrator/orchestrator';
import { findJob, saveJob } from '../orchestrator/state';

(async function(){
  const id = 'approval-test-2';
  const input = { run_id: id, project_name: 'ApprovalApp2', pages: ['Home'] } as any;
  const res = await runJob(input);
  console.log('initial runJob:', res);
  const job = findJob(id)!;
  console.log('job after pause:', job?.status, job?.current_step, job?.step_index, job?.requires_approval);
  job.approved = true;
  saveJob(job);
  const r2 = await resumeJob(id);
  console.log('resume result:', r2);
  const j2 = findJob(id);
  console.log('job after resume:', j2?.status, j2?.result);
})();