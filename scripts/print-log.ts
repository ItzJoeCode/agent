#!/usr/bin/env ts-node
import { printJobLog } from '../tools/logs';
import { loadAll } from '../orchestrator/state';

async function main() {
  const arg = process.argv[2];
  let jobId: string | undefined = arg;
  if (!jobId) {
    const all = loadAll();
    jobId = all.length ? all[all.length - 1].id : undefined;
  }
  if (!jobId) {
    console.error('No job id provided and no jobs in DB');
    process.exit(1);
  }
  printJobLog(jobId);
}

main();
