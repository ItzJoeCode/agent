import * as path from 'path';
import * as fs from 'fs';
import { DEFAULT_CONFIG } from '../config';
import { listFilesRecursive, computeTreeHash, ensureDir } from '../tools/fs';
import * as projects from '../orchestrator/projects';
import * as templates from '../tools/templates';
import { runCommand } from '../tools/exec';

type ScaffoldArgs = {
  project_name: string;
  features?: string[];
  tech_constraints?: string[];
  installDeps?: boolean;
};

function sanitizeName(n: string) {
  return n.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
}

export async function scaffoldWorker(args: ScaffoldArgs) {
  if (!args || !args.project_name) throw new Error('project_name required');
  const name = sanitizeName(args.project_name);

  // Prevent duplicate project names across runs
  if (projects.exists(name)) {
    throw new Error('project already exists');
  }

  const runId = (args as any).runId || String(Date.now());
  const base = path.join(DEFAULT_CONFIG.outputBase, `${name}-${runId}`);

  // Build a deterministic set of files for a Next.js + TypeScript + Tailwind scaffold
  const files: Record<string, string> = {};
  files['package.json'] = JSON.stringify(templates.pkg(name), null, 2);
  files['tsconfig.json'] = templates.tsconfig;
  files['next.config.js'] = templates.nextConfig;
  files['pages/_app.tsx'] = templates.appTsx;
  files['pages/index.tsx'] = templates.indexTsx(args.project_name || 'Welcome');
  files['styles/globals.css'] = templates.globalsCss;
  files['tailwind.config.js'] = templates.tailwindConfig;
  files['postcss.config.js'] = templates.postcssConfig;
  files['.gitignore'] = templates.gitignore;

  if ((args.features || []).includes('prisma')) {
    files['prisma/schema.prisma'] = templates.prismaSchema;
    files['.env'] = 'DATABASE_URL="file:./dev.db"\n';
  }

  // Respect max files guardrail
  if (Object.keys(files).length > DEFAULT_CONFIG.maxFiles) {
    throw new Error('scaffold would exceed max files limit');
  }

  // Manual kill switch paths
  const killFile = path.join(base, '.kill');
  const globalKill = path.join(DEFAULT_CONFIG.outputBase, '.kill_all');

  // Write files with periodic kill checks to allow mid-job abort
  const created: string[] = [];
  await ensureDir(base);
  for (const [rel, content] of Object.entries(files)) {
    // check kill before each file
    if (fs.existsSync(killFile) || fs.existsSync(globalKill)) {
      return { status: 'failed', reason: 'killed', repo_path: base, artifacts: created };
    }
    const full = path.join(base, rel);
    await ensureDir(path.dirname(full));
    await fs.promises.writeFile(full, content, 'utf8');
    created.push(full);
  }

  // Compute file tree hash for reproducibility
  const filesList = await listFilesRecursive(base);
  const treeHash = computeTreeHash(filesList.map((f) => ({ path: f.path, content: f.content })));

  // Optionally install dependencies and build. All shell commands are validated by runCommand.
  const logs: { step: string; stdout: string; stderr: string; code: number | null }[] = [];
  if (args.installDeps) {
    try {
      const installResult = await runCommand('npm', ['install'], { cwd: base });
      logs.push({ step: 'install', stdout: installResult.stdout, stderr: installResult.stderr, code: installResult.code });
      if (installResult.code !== 0) {
        return { status: 'failed', reason: 'install failed', repo_path: base, artifacts: created, tree_hash: treeHash, logs };
      }
    } catch (err: any) {
      return { status: 'failed', reason: err?.message || String(err), repo_path: base, artifacts: created, tree_hash: treeHash, logs };
    }
  }

  // Optionally build only when installDeps was requested
  if (args.installDeps) {
    try {
      const buildResult = await runCommand('npm', ['run', 'build'], { cwd: base });
      logs.push({ step: 'build', stdout: buildResult.stdout, stderr: buildResult.stderr, code: buildResult.code });
      if (buildResult.code !== 0) {
        return { status: 'failed', reason: 'build failed', repo_path: base, artifacts: created, tree_hash: treeHash, logs };
      }
    } catch (err: any) {
      return { status: 'failed', reason: err?.message || String(err), repo_path: base, artifacts: created, tree_hash: treeHash };
    }
  }

  // Register project name -> repo path for future duplicate checks
  try {
    projects.register(name, base);
  } catch (e) {
    // non-fatal
  }

  return { status: 'success', repo_path: base, artifacts: created, tree_hash: treeHash, logs };
}
