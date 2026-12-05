import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const children = [];

function run(cmd, args, name) {
  const proc = spawn(cmd, args, { cwd: ROOT, stdio: 'inherit', env: process.env });
  proc.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code}`);
  });
  return proc;
}

children.push(run('node', ['--watch', 'server/src/server.mjs'], 'api'));
children.push(run('npm', ['--prefix', 'client', 'run', 'dev'], 'vite'));

const shutdown = () => {
  for (const c of children) c.kill();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('Dev mode: UI at http://localhost:5173, API at http://localhost:3000');
