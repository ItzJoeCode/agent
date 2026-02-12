export const DEFAULT_CONFIG = {
  allowlistCommands: [
    'npm',
    'npx',
    'pnpm',
    'yarn',
    'git'
  ],
  maxFiles: 50,
  stepTimeoutMs: 1000 * 60 * 5, // 5 minutes
  outputBase: 'agent_output'
} as const;

export type Config = typeof DEFAULT_CONFIG;
