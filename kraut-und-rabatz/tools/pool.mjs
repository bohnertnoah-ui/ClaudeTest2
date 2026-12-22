// Kleiner Prozess-Pool für Massensimulationen.
import { Worker } from 'node:worker_threads';
import os from 'node:os';
export async function pool(file, jobs, onRes) {
  const n = Math.max(1, os.cpus().length - 1); let i = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise((res, rej) => { const w = new Worker(file); const next = () => i < jobs.length ? w.postMessage(jobs[i++]) : (w.terminate(), res()); w.on('message', m => { onRes(m); next(); }); w.on('error', rej); next(); })));
}
