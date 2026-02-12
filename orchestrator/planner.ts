import { DEFAULT_CONFIG } from '../config';

export const PLANNER_PROMPT = `You are a deterministic planner for the Website Starter Agent.

Rules (planner v1):
- Output valid JSON only.
- No explanations or extra fields.
- Allowed workers: scaffold, filegen, verify.
- Each allowed worker may appear at most once, in order.
- Stop on ambiguity or validation errors.
- Max files: ${DEFAULT_CONFIG.maxFiles}
`;

export type PlannerInput = {
  project_name: string;
  description: string;
  pages: string[];
  features?: string[];
  tech_constraints?: string[];
};

export function validateInput(input: PlannerInput) {
  if (!input || typeof input !== 'object') throw new Error('invalid input');
  if (!input.project_name || typeof input.project_name !== 'string') throw new Error('project_name required');
  if (input.pages && !Array.isArray(input.pages)) throw new Error('pages must be array');
}

export type FileSpec = { path: string; content: string };

export function planner(input: PlannerInput) {
  validateInput(input as any);

  const files: FileSpec[] = [];

  // Home page
  files.push({
    path: 'src/app/page.tsx',
    content: `export default function Home() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">${input.project_name}</h1>
      <p className="mt-2">${input.description}</p>
    </main>
  );
}
`.trim(),
  });

  // Additional pages
  for (const page of input.pages || []) {
    // sanitize page slug to avoid directory traversal or illegal chars
    const slugBase = String(page || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    const slug = slugBase || 'page';
    const fn = (slug.replace(/[^a-zA-Z0-9]/g, '') || 'Page') + 'Page';
    files.push({
      path: `src/app/${slug}/page.tsx`,
      content: `export default function ${fn}Page() {
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">${page}</h1>
    </main>
  );
}
`.trim(),
    });
  }

  // README
  files.push({
    path: 'README.md',
    content: `# ${input.project_name}

${input.description}

## Getting Started
\n\nnpm install
npm run dev
`.trim(),
  });

  if (files.length > DEFAULT_CONFIG.maxFiles) {
    throw new Error('planner would exceed max files limit');
  }

  return {
    steps: [
      { worker: 'scaffold', args: { project_name: input.project_name, features: input.features || [], tech_constraints: input.tech_constraints || [], installDeps: false } },
      { worker: 'filegen', args: { files } },
      { worker: 'verify', args: {} },
    ],
  } as const;
}
