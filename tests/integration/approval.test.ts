import { runJob, resumeJob } from '../../orchestrator/orchestrator';
import { findJob, saveJob } from '../../orchestrator/state';

function assert(cond: boolean, msg?: string) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

async function testPauseBeforeFilegen() {
  const id = 'approval-test-1';
  const input = { run_id: id, project_name: 'ApprovalApp', pages: ['Home', 'About'] } as any;
  const res = await runJob(input);
  assert(res && res.status === 'paused', 'job should pause before filegen');
  const job = findJob(id);
  assert(job !== null, 'job must exist');
  assert((job as any).status === 'waiting_approval', 'job status must be waiting_approval');
  assert((job as any).current_step === 'filegen', 'current_step must be filegen');
  console.log('pauseBeforeFilegen: OK');
}

async function testApprovalResumesJob() {
  const id = 'approval-test-2';
  const input = { run_id: id, project_name: 'ApprovalApp2', pages: ['Home'] } as any;
  const res = await runJob(input);
  assert(res && res.status === 'paused', 'should be paused');
  const job = findJob(id);
  assert(job !== null, 'job must exist');
  (job as any).approved = true;
  saveJob(job as any);
  const r = await resumeJob(id);
  const j2 = findJob(id)!;
  assert(j2.status === 'completed', 'job should complete after approval');
  console.log('approvalResumes: OK');
}

async function testWithoutApprovalDoesNotProceed() {
  const id = 'approval-test-3';
  const input = { run_id: id, project_name: 'ApprovalApp3', pages: ['Home'] } as any;
  const res = await runJob(input);
  assert(res && res.status === 'paused', 'should be paused initially');
  // attempt to resume without approving
  const r = await resumeJob(id);
  const job = findJob(id);
  assert(job !== null, 'job must exist');
  // still waiting for approval
  assert((job as any).status === 'waiting_approval', 'job must remain waiting without approval');
  console.log('withoutApprovalDoesNotProceed: OK');
}

async function testDoubleApprovalNoop() {
  const id = 'approval-test-4';
  const input = { run_id: id, project_name: 'ApprovalApp4', pages: ['Home'] } as any;
  const res = await runJob(input);
  assert(res && res.status === 'paused', 'should be paused initially');
  const job = findJob(id);
  assert(job !== null, 'job must exist');
  (job as any).approved = true;
  saveJob(job as any);
  await resumeJob(id);
  const done = findJob(id);
  assert(done !== null, 'job must exist');
  assert((done as any).status === 'completed', 'job should complete after approval');
  // second approval should not re-run steps
  (done as any).approved = true;
  saveJob(done as any);
  const second = await resumeJob(id);
  assert(second && (second as any).status !== 'failed', 'second resume should be noop or harmless');
  console.log('doubleApprovalNoop: OK');
}

(async function run() {
  try {
    await testPauseBeforeFilegen();
    await testApprovalResumesJob();
    await testWithoutApprovalDoesNotProceed();
    await testDoubleApprovalNoop();
    console.log('approval.test: PASS');
    process.exit(0);
  } catch (e: any) {
    console.error('approval.test: FAIL', e.message || e);
    process.exit(1);
  }
})();
