import { enqueueJob } from '../queue/redis';
import { findJob } from '../orchestrator/state';

export async function POST(req: Request) {
  const input = await req.json();
  const job = await enqueueJob(input);
  return new Response(JSON.stringify({ jobId: job.id }), { status: 200 });
}

export async function GET(req: Request, ctx: { params: { id: string } }) {
  const id = ctx.params.id;
  const job = findJob(id);
  if (!job) return new Response(JSON.stringify({ error: 'not found' }), { status: 404 });
  return new Response(JSON.stringify(job), { status: 200 });
}
