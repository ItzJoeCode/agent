import * as fs from 'fs';
import * as path from 'path';

const DB = path.join(process.cwd(), 'memory', 'task.db');

function load() {
  if (!fs.existsSync(DB)) return [];
  return JSON.parse(fs.readFileSync(DB, 'utf8')) as any[];
}

const rows = load();
const found = rows.find((r) => r.id === 'manual-1');
if (!found) {
  console.error('job manual-1 not found');
  process.exit(2);
}

console.log('job:', JSON.stringify(found, null, 2));
process.exit(0);
