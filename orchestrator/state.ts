import * as fs from 'fs';
import * as path from 'path';

// Resolve DB path relative to the workspace root (one level above orchestrator)
const DB_DIR = path.resolve(__dirname, '..', 'memory');
const DB_PATH = path.join(DB_DIR, 'task.db');

const LOGS_DIR = path.join(DB_DIR, 'logs');

export type JobState = {
  id: string;
  // queued | running | waiting_approval | failed | completed
  status: 'queued' | 'running' | 'waiting_approval' | 'failed' | 'completed';
  createdAt: string;
  updatedAt: string;
  payload?: any;
  result?: any;
  // Structured logs per step
  logs?: Array<{
    ts: string;
    step: string;
    status: string;
    info?: any;
  }>;
  // Approval gate fields
  requires_approval?: boolean;
  approved?: boolean;
  // Which worker name is the current paused step (e.g. 'filegen')
  current_step?: string | null;
  // Index of next step to execute
  step_index?: number;
  // Planned steps (serialized); kept so resuming can continue deterministically
  planned_steps?: any[];
  // Paused timestamp
  pausedAt?: string | null;
};

function ensureDbDir() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });
}

export function loadAll(): JobState[] {
  try {
    if (!fs.existsSync(DB_PATH)) return [];
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as JobState[];
  } catch (err) {
    return [];
  }
}

export function saveJob(s: JobState) {
  ensureDbDir();
  const all = loadAll().filter((j) => j.id !== s.id);
  all.push(s);
  fs.writeFileSync(DB_PATH, JSON.stringify(all, null, 2), 'utf8');
  // Also write a per-job log file for easier tailing
  try {
    const jobLogPath = path.join(LOGS_DIR, `${s.id}.json`);
    fs.writeFileSync(jobLogPath, JSON.stringify(s, null, 2), 'utf8');
    // Create a human-readable .log file too
    const jobTextPath = path.join(LOGS_DIR, `${s.id}.log`);
    const lines: string[] = [];
    lines.push(`Job ${s.id} - status=${s.status} created=${s.createdAt} updated=${s.updatedAt}`);
    if (s.payload) lines.push(`Payload: ${JSON.stringify(s.payload)}`);
    if (s.logs && s.logs.length) {
      for (const entry of s.logs) {
        lines.push(`\n[${entry.ts}] ${entry.step} -> ${entry.status}`);
        if (entry.info) {
          try {
            lines.push(typeof entry.info === 'string' ? entry.info : JSON.stringify(entry.info, null, 2));
          } catch (e) {
            lines.push(String(entry.info));
          }
        }
      }
    } else if (s.result) {
      lines.push(`Result: ${JSON.stringify(s.result, null, 2)}`);
    }
    fs.writeFileSync(jobTextPath, lines.join('\n'), 'utf8');
  } catch (err) {
    // noop
  }
}

export function findJob(id: string) {
  return loadAll().find((j) => j.id === id) || null;
}
