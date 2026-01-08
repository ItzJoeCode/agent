import { spawn } from 'child_process';
import { DEFAULT_CONFIG } from '../config';

export type ExecOptions = {
  cwd?: string;
  timeoutMs?: number;
};

export function isCommandAllowed(cmd: string) {
  const base = cmd.split(/[\s]/)[0];
  return (DEFAULT_CONFIG.allowlistCommands as readonly string[]).includes(base);
}

export function runCommand(cmd: string, args: string[] = [], opts: ExecOptions = {}) {
  return new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    if (!isCommandAllowed(cmd)) return reject(new Error(`command not allowed: ${cmd}`));
    const child = spawn(cmd, args, { cwd: opts.cwd, shell: true });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (d) => (stdout += d.toString()));
    child.stderr?.on('data', (d) => (stderr += d.toString()));
    const timeout = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error('command timeout'));
    }, opts.timeoutMs ?? DEFAULT_CONFIG.stepTimeoutMs);
    child.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timeout);
      resolve({ code, stdout, stderr });
    });
  });
}
