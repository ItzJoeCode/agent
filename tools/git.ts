import { runCommand } from './exec';

export async function initAndCommit(repoPath: string, message = 'Initial scaffold') {
  await runCommand('git', ['init'], { cwd: repoPath });
  await runCommand('git', ['add', '.'], { cwd: repoPath });
  await runCommand('git', ['commit', '-m', message], { cwd: repoPath });
}

export async function pushWithToken(repoPath: string, remoteUrl: string, token: string) {
  // remoteUrl should be https://github.com/user/repo.git
  if (!token) throw new Error('token required');
  const authed = remoteUrl.replace('https://', `https://${token}@`);
  await runCommand('git', ['remote', 'add', 'origin', authed], { cwd: repoPath });
  await runCommand('git', ['push', '-u', 'origin', 'main'], { cwd: repoPath });
}
