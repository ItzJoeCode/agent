import { planner } from '../../orchestrator/planner';

function assert(cond: boolean, msg?: string) { if (!cond) throw new Error(msg || 'assertion failed'); }

function run() {
  // Planner should reject illegal page names (e.g., with ../ or starting with /)
  const input = { project_name: 'P', description: 'x', pages: ['../etc', '/abs', 'Good'] } as any;
  try {
      const plan = planner(input as any) as any;
      // filegen step files should not contain disallowed paths
      const filegen = (plan.steps as any[]).find((s: any) => s.worker === 'filegen');
      const files = (filegen?.args?.files || []) as any[];
    for (const f of files) {
      if (f.path.includes('..') || f.path.startsWith('/')) throw new Error('illegal path generated: ' + f.path);
    }
    console.log('illegal_page_name: PASS');
  } catch (e: any) {
    console.error('illegal_page_name: FAIL', e?.message || e);
    process.exit(1);
  }
}

run();
