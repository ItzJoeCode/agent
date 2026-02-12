import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';
import * as crypto from 'crypto';

const mkdir = promisify(fs.mkdir);
const writeFile = promisify(fs.writeFile);
const readFile = promisify(fs.readFile);

export async function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) await mkdir(dir, { recursive: true });
}

export async function writeFiles(base: string, files: Record<string, string>) {
  const created: string[] = [];
  await ensureDir(base);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(base, rel);
    await ensureDir(path.dirname(full));
    await writeFile(full, content, 'utf8');
    created.push(full);
  }
  return created;
}

export async function listFilesRecursive(base: string) {
  const out: { path: string; content: string }[] = [];
  async function walk(dir: string) {
    const entries = await promisify(fs.readdir)(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else {
        const content = await readFile(full, 'utf8');
        out.push({ path: full.replace(base + path.sep, ''), content });
      }
    }
  }
  if (!fs.existsSync(base)) return out;
  await walk(base);
  return out;
}

export function computeTreeHash(files: { path: string; content: string }[]) {
  const hash = crypto.createHash('sha256');
  // Sort for determinism
  const sorted = files.slice().sort((a, b) => a.path.localeCompare(b.path));
  for (const f of sorted) {
    hash.update(f.path + '\n');
    hash.update(f.content + '\n');
  }
  return hash.digest('hex');
}
