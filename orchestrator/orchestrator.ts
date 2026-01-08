import { validate } from './validator';
import { planner } from './planner';
import { scaffoldWorker } from '../workers/scaffold.worker';
import { runFileGen } from '../workers/filegen.worker';
import { runVerify } from '../workers/verify.worker';
import { saveJob, JobState } from './state';

type Step = { worker: string; args: any };

export async function runJob(input: any) {
  const id = String((input && (input as any).run_id) || Date.now());
  const createdAt = new Date().toISOString();
  const baseState: JobState = { id, status: 'pending', createdAt, updatedAt: createdAt, payload: input };
  saveJob(baseState);

  try {
    validate(input);
    const plan = planner(input as any);

    let state: JobState = { ...baseState, status: 'running', updatedAt: new Date().toISOString() } as JobState;
    saveJob(state);

    let repoPath: string | undefined;

    for (const step of plan.steps as readonly Step[]) {
        // prepare log entry container
        state.logs = state.logs || [];
        const stepTs = new Date().toISOString();
      let result: any = null;
      if (step.worker === 'scaffold') {
        // ensure scaffold gets the run id so it can create a unique per-run directory
        result = await scaffoldWorker({ ...(step.args || {}), runId: id } as any);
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

      // Log and persist intermediate result
      state.updatedAt = new Date().toISOString();
      state.result = state.result || {};
      state.result[step.worker] = result;
        // Append structured log for this step
        const ok = (result && (result.ok === true || result.status === 'success')) || false;
        state.logs.push({ ts: stepTs, step: step.worker, status: ok ? 'ok' : 'failed', info: result?.logs || result });
      saveJob(state);

      // Treat non-ok / failed statuses as termination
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

    return { status: 'success', repo_path: repoPath };
  } catch (e: any) {
    const failedAt = new Date().toISOString();
    const failedState: JobState = { id, status: 'failed', createdAt, updatedAt: failedAt, payload: input, result: { error: e?.message || String(e) } };
    saveJob(failedState);
    return { status: 'failed', error: e?.message || String(e) };
  }
}
