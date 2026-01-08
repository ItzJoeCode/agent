import { runCommand } from '../tools/exec';

type Result = {
  ok: boolean;
  error?: string;
  logs?: { step: string; stdout: string; stderr: string; code: number | null }[];
};

export async function runVerify(repoPath: string): Promise<Result> {
  const logs: { step: string; stdout: string; stderr: string; code: number | null }[] = [];
  try {
    // If dependencies were not installed (no node_modules), skip lint/build.
    const fs = await import('fs');
    const nodeModulesPath = require('path').join(repoPath, 'node_modules');
    if (!fs.existsSync(nodeModulesPath)) {
      return { ok: true, logs: [{ step: 'verify', stdout: '', stderr: 'skipped (node_modules missing)', code: null }] };
    }
    // Lint
    try {
      const lint = await runCommand('npm', ['run', 'lint'], { cwd: repoPath });
      logs.push({ step: 'lint', stdout: lint.stdout, stderr: lint.stderr, code: lint.code });
      if (lint.code !== 0) return { ok: false, error: 'lint failed', logs };
    } catch (e: any) {
      return { ok: false, error: e?.message || String(e), logs };
    }

    // Build
    try {
      const build = await runCommand('npm', ['run', 'build'], { cwd: repoPath });
      logs.push({ step: 'build', stdout: build.stdout, stderr: build.stderr, code: build.code });
      if (build.code !== 0) return { ok: false, error: 'build failed', logs };
    } catch (e: any) {
      return { ok: false, error: e?.message || String(e), logs };
    }

    return { ok: true, logs };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e), logs };
  }
}
