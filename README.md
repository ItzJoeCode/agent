# Website Starter Agent (core)

This folder contains the core contract, planner prompt, and a scaffold worker for the Website Starter Agent.

What is included:
- `orchestrator/planner.ts` — deterministic planner prompt and `generatePlan` helper.
- `workers/scaffold.worker.ts` — scaffolds a deterministic Next.js + TypeScript + Tailwind starter app.
- `tools/*` — helper utilities for safe file I/O, templating, and guarded command execution.
- `config.ts` — guardrails (max files, allowlisted commands, timeouts).

Quick usage (Node + TypeScript):

1. Build/Run in a node environment with TypeScript support (or use `ts-node`).

Example (from repo root):

```pwsh
# Install ts-node globally if needed
npm install -g ts-node typescript
# Run an ad-hoc script that uses the scaffold worker
node -e "require('./agent/workers/scaffold.worker').scaffoldWorker({ project_name: 'demo', features: [] }).then(r => console.log(r)).catch(e => console.error(e))"
```

Notes:
- By default `installDeps` is false to avoid running package managers. If you set `installDeps: true`, only commands in the allowlist from `config.ts` are permitted.
- The scaffold worker writes files to `agent_output/<project_name>` and returns a deterministic SHA256 file-tree hash.

Next steps you might ask me to do:
- Add the `filegen.worker` and `verify.worker` implementations.
- Add a small CLI to invoke the planner and queue workers.
- Integrate a real Redis queue and add persistent task state in `memory/task.db`.