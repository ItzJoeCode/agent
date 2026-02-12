import fs from 'fs';
import path from 'path';
import { DEFAULT_CONFIG } from '../config';

type FileSpec = {
  path: string;
  content: string;
};

type Result = {
  ok: boolean;
  written?: number;
  error?: string;
};

const ALLOWED_PREFIXES = ['src/app/', 'src/components/', 'README.md'];

function isAllowed(p: string) {
  return ALLOWED_PREFIXES.some((prefix) => p.startsWith(prefix));
}

export async function runFileGen(repoPath: string, files: FileSpec[]): Promise<Result> {
  try {
    if (!Array.isArray(files)) throw new Error('files must be array');
    if (files.length > DEFAULT_CONFIG.maxFiles) throw new Error('File limit exceeded');

    let written = 0;
    for (const file of files) {
      if (!isAllowed(file.path)) throw new Error(`Disallowed path: ${file.path}`);

      const fullPath = path.join(repoPath, file.path);

      if (fs.existsSync(fullPath)) throw new Error(`File already exists: ${file.path}`);

      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, file.content, 'utf8');
      written++;
    }

    return { ok: true, written };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  }
}
