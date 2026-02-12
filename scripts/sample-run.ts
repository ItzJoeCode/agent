import { scaffoldWorker } from '../workers/scaffold.worker';
import { planner } from '../orchestrator/planner';
import { runFileGen } from '../workers/filegen.worker';

async function main() {
  const input = {
    project_name: 'demo-site',
    description: 'A deterministic demo site',
    pages: ['About', 'Contact']
  };

  console.log('Planning...');
  const plan = planner(input as any) as any;

  console.log('Scaffolding (installDeps=false)...');
  const scaffoldStep = (plan.steps || []).find((s: any) => s.worker === 'scaffold') || { args: {} };
  const scaffoldArgs = { ...(scaffoldStep.args || {}), installDeps: false } as any;
  const scaffoldRes = await scaffoldWorker(scaffoldArgs as any);
  console.log('scaffoldRes:', scaffoldRes);
  if (scaffoldRes.status !== 'success') {
    console.error('Scaffold failed, aborting');
    process.exit(1);
  }

  const repo = scaffoldRes.repo_path as string;

  console.log('Running filegen...');
  const filegenStep = (plan.steps || []).find((s: any) => s.worker === 'filegen') || { args: {} };
  const files = (filegenStep.args && filegenStep.args.files) || [];
  const filegenRes = await runFileGen(repo, files);
  console.log('filegenRes:', filegenRes);

  console.log('Done (verify step skipped in dry-run)');
}

main().catch((e) => {
  console.error('error', e);
  process.exit(1);
});
