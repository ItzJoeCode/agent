import { validate } from './validator';
import { planner } from './planner';
import { scaffoldWorker } from '../workers/scaffold.worker';
import { runFileGen } from '../workers/filegen.worker';
import { runVerify } from '../workers/verify.worker';
import { saveJob, JobState, findJob } from './state';

type Step = { worker: string; args: any };

async function executeStepsFrom(state: JobState, plan: { steps: Step[] }, startIndex = 0) {
  let repoPath: string | undefined;

  // if previous results include scaffold, pick up repoPath
  if (state.result && (state.result as any).scaffold && (state.result as any).scaffold.repo_path) {
    repoPath = (state.result as any).scaffold.repo_path;
  }

  for (let idx = startIndex; idx < plan.steps.length; idx++) {
    const step = plan.steps[idx];
    state.logs = state.logs || [];
    const stepTs = new Date().toISOString();

    // If this step is filegen and approval is required and not granted, pause
    if (step.worker === 'filegen' && state.requires_approval && !state.approved) {
      state.status = 'waiting_approval';
      state.current_step = 'filegen';
      state.step_index = idx;
      state.pausedAt = new Date().toISOString();
      saveJob(state);
      return { status: 'paused', step: 'filegen' };
    }

    let result: any = null;
    if (step.worker === 'scaffold') {
      result = await scaffoldWorker({ ...(step.args || {}), runId: state.id } as any);
      if (result?.status === 'success') repoPath = result.repo_path;
    } else if (step.worker === 'filegen') {
      if (!repoPath) throw new Error('repoPath missing for filegen');
      result = await runFileGen(repoPath, step.args.files || []);
    } else if (step.worker === 'verify') {
      if (!repoPath) throw new Error('repoPath missing for verify');
      result = await runVerify(repoPath);
    } else {
      throw new Error(`unknown worker: ${step.worker}`);
    }

    state.updatedAt = new Date().toISOString();
    state.result = state.result || {};
    state.result[step.worker] = result;
    const ok = (result && (result.ok === true || result.status === 'success')) || false;
    state.logs.push({ ts: stepTs, step: step.worker, status: ok ? 'ok' : 'failed', info: result?.logs || result });
    // advance step index
    state.step_index = idx + 1;
    saveJob(state);

    if (!ok) {
      state.status = 'failed';
      state.updatedAt = new Date().toISOString();
      saveJob(state);
      return { status: 'failed', error: result?.error || result?.reason || 'step failed', step: step.worker };
    }
  }

  state.status = 'completed';
  state.updatedAt = new Date().toISOString();
  saveJob(state);
  return { status: 'success' };
}

export async function runJob(input: any) {
  const id = String((input && (input as any).run_id) || Date.now());
  const createdAt = new Date().toISOString();

  try {
    validate(input);
    const plan = planner(input as any);
    // planner returns readonly arrays; create a mutable copy for execution and persistence
    const mutablePlan = { steps: (plan.steps as unknown) as Step[] };

    // Determine if approval is needed for this plan (filegen requires approval)
    const requiresApproval = (plan.steps || []).some((s: Step) => s.worker === 'filegen');

    const baseState: JobState = {
      id,
      status: 'running',
      createdAt,
      updatedAt: createdAt,
      payload: input,
      requires_approval: requiresApproval,
      approved: false,
      current_step: null,
      step_index: 0,
      planned_steps: JSON.parse(JSON.stringify(plan.steps || [])),
    } as JobState;

    saveJob(baseState);

    const res = await executeStepsFrom(baseState, mutablePlan, 0);
    return res;
  } catch (e: any) {
    const failedAt = new Date().toISOString();
    const failedState: JobState = { id, status: 'failed', createdAt, updatedAt: failedAt, payload: input, result: { error: e?.message || String(e) } };
    saveJob(failedState);
    return { status: 'failed', error: e?.message || String(e) };
  }
}

export async function resumeJob(id: string) {
  const job = findJob(id);
  if (!job) throw new Error('job not found');
  if (job.status !== 'waiting_approval') return { status: 'noop' };
  // ensure planned_steps exists
  const plan = { steps: (job.planned_steps || []) as Step[] };
  const start = typeof job.step_index === 'number' ? job.step_index : 0;
  // mark running
  job.status = 'running';
  job.updatedAt = new Date().toISOString();
  saveJob(job);
  const res = await executeStepsFrom(job, plan, start);
  return res;
}
