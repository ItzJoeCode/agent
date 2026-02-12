export type AgentInput = {
  project_name: string;
  description?: string;
  pages?: string[];
  features?: string[];
  tech_constraints?: string[];
};

export type AgentOutput = {
  status: 'success' | 'failed';
  repo_path?: string;
  artifacts?: string[];
  next_steps?: string[];
  error?: string;
};

export function validateAgentInput(inp: unknown): asserts inp is AgentInput {
  if (!inp || typeof inp !== 'object') throw new Error('input must be an object');
  const v = inp as any;
  if (!v.project_name || typeof v.project_name !== 'string') throw new Error('project_name required and must be string');
  if (v.description && typeof v.description !== 'string') throw new Error('description must be string');
  if (v.pages && !Array.isArray(v.pages)) throw new Error('pages must be array');
  if (v.features && !Array.isArray(v.features)) throw new Error('features must be array');
  if (v.tech_constraints && !Array.isArray(v.tech_constraints)) throw new Error('tech_constraints must be array');
}

export const ALLOWED_WORKERS = ['scaffold', 'filegen', 'verify'] as const;
