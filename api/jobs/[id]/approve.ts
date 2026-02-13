import { findJob, saveJob } from '../../../orchestrator/state';
import { resumeJob } from '../../../orchestrator/orchestrator';

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const id = ctx.params.id;
  const job = findJob(id);
  if (!job) return new Response(JSON.stringify({ error: 'not found' }), { status: 404 });
  if (job.approved) return new Response(JSON.stringify({ status: 'already_approved' }), { status: 200 });

  job.approved = true;
  job.updatedAt = new Date().toISOString();
  saveJob(job);

  try {
    // attempt to resume; resumeJob is idempotent if job isn't waiting
    const res = await resumeJob(id);
    return new Response(JSON.stringify({ status: 'resumed', result: res }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ status: 'error', error: e?.message || String(e) }), { status: 500 });
  }
}
