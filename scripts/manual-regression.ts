import { runJob, resumeJob } from '../orchestrator/orchestrator';
import { findJob } from '../orchestrator/state';

(async function run() {
  try {
    console.log('\n=== Manual Regression Test for Approval Gates ===\n');

    // 1. Enqueue and run job
    console.log('1. Running job (should pause at filegen)...');
    const jobId = 'manual-regression-' + Date.now();
    const uniqueName = 'ManualReg' + Date.now();
    const input = { run_id: jobId, project_name: uniqueName, pages: ['Home', 'About'] };
    const res1 = await runJob(input as any);
    console.log('   Result:', res1);
    if (res1.status !== 'paused') {
      throw new Error(`Expected paused status, got ${res1.status}`);
    }

    // 2. Inspect DB state
    console.log('\n2. Inspecting job state in memory/task.db...');
    const job = findJob(jobId);
    if (!job) throw new Error('job not found in DB');
    console.log('   ID:', job.id);
    console.log('   Status:', job.status);
    if (job.status !== 'waiting_approval') {
      throw new Error(`Expected waiting_approval, got ${job.status}`);
    }
    console.log('   Current step:', job.current_step);
    if (job.current_step !== 'filegen') {
      throw new Error(`Expected current_step=filegen, got ${job.current_step}`);
    }
    console.log('   Step index:', job.step_index);
    console.log('   Planned steps count:', job.planned_steps?.length);
    console.log('   Logs so far:', job.logs?.length || 0);

    // 3. Approve job
    console.log('\n3. Approving job and resuming...');
    const jobForApproval = findJob(jobId);
    if (!jobForApproval) throw new Error('job vanished');
    jobForApproval.approved = true;
    jobForApproval.updatedAt = new Date().toISOString();
    (await import('../orchestrator/state')).saveJob(jobForApproval as any);
    const res2 = await resumeJob(jobId);
    console.log('   Resume result:', res2);

    // 4. Inspect final state
    console.log('\n4. Verifying job completed...');
    const finalJob = findJob(jobId);
    if (!finalJob) throw new Error('job lost after resume');
    console.log('   Final status:', finalJob.status);
    if (finalJob.status !== 'completed') {
      throw new Error(`Expected completed, got ${finalJob.status}`);
    }
    console.log('   Verify worker ran:', !!finalJob.result?.verify);
    console.log('   Build logs:', finalJob.result?.verify?.logs ? 'present' : 'missing');

    // 5. Check for no duplicate execution
    console.log('\n5. Checking for duplicate step execution...');
    const logEntries = finalJob.logs || [];
    const scaffoldLogs = logEntries.filter((l) => l.step === 'scaffold');
    const filegenLogs = logEntries.filter((l) => l.step === 'filegen');
    const verifyLogs = logEntries.filter((l) => l.step === 'verify');
    if (scaffoldLogs.length !== 1) {
      throw new Error(`scaffold executed ${scaffoldLogs.length} times, expected 1`);
    }
    if (filegenLogs.length !== 1) {
      throw new Error(`filegen executed ${filegenLogs.length} times, expected 1`);
    }
    if (verifyLogs.length !== 1) {
      throw new Error(`verify executed ${verifyLogs.length} times, expected 1`);
    }
    console.log('   Scaffold: 1x (✓)');
    console.log('   Filegen: 1x (✓)');
    console.log('   Verify: 1x (✓)');

    console.log('\n✓ All manual regression tests PASSED\n');
    process.exit(0);
  } catch (e: any) {
    console.error('\n✗ FAILED:', e?.message || e);
    process.exit(1);
  }
})();
