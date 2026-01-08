import { planner } from '../../orchestrator/planner';

function assert(cond: boolean, msg?: string) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

function runPlannerShapeTest() {
  const input = { project_name: 'TestApp', description: 'desc', pages: ['About'] } as any;
  const plan = planner(input);
  assert(plan && Array.isArray(plan.steps), 'plan.steps must be array');
  const workers = plan.steps.map((s: any) => s.worker);
  assert(workers[0] === 'scaffold', 'first worker must be scaffold');
  assert(workers[1] === 'filegen', 'second worker must be filegen');
  assert(workers[2] === 'verify', 'third worker must be verify');
  const filegenArgs = plan.steps[1].args;
  assert(filegenArgs && Array.isArray(filegenArgs.files), 'filegen.args.files must be array');
  const f = filegenArgs.files[0];
  assert(typeof f.path === 'string' && typeof f.content === 'string', 'file spec must have path and content');
  console.log('planner.shape: OK');
}

try {
  runPlannerShapeTest();
  console.log('planner.test: PASS');
  process.exit(0);
} catch (e: any) {
  console.error('planner.test: FAIL', e.message || e);
  process.exit(1);
}
