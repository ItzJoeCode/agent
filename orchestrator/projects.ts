import fs from 'fs';
import path from 'path';

const DB_DIR = path.resolve(__dirname, '..', 'memory');
const REG_PATH = path.join(DB_DIR, 'projects.json');

function ensureDir() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
}

export function loadRegistry(): Record<string, string> {
  try {
    ensureDir();
    if (!fs.existsSync(REG_PATH)) return {};
    return JSON.parse(fs.readFileSync(REG_PATH, 'utf8')) || {};
  } catch (e) {
    return {};
  }
}

export function saveRegistry(map: Record<string, string>) {
  ensureDir();
  fs.writeFileSync(REG_PATH, JSON.stringify(map, null, 2), 'utf8');
}

export function exists(name: string) {
  const map = loadRegistry();
  const p = map[name];
  if (!p) return false;
  // If the recorded repo path no longer exists on disk, remove the stale entry
  try {
    if (!fs.existsSync(p)) {
      delete map[name];
      saveRegistry(map);
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

export function register(name: string, repoPath: string) {
  const map = loadRegistry();
  map[name] = repoPath;
  saveRegistry(map);
}

export function unregister(name: string) {
  const map = loadRegistry();
  delete map[name];
  saveRegistry(map);
}
