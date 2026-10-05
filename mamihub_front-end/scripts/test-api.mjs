import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const frontend = fileURLToPath(new URL('../', import.meta.url));
const backend = fileURLToPath(new URL('../../mevebe_back-end/', import.meta.url));
function run(cwd, args, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  return result.status ?? 1;
}
let status = run(backend, ['node_modules/@nestjs/cli/bin/nest.js', 'build']);
if (!status) status = run(frontend, ['node_modules/typescript/bin/tsc', '-b']);
if (!status) status = run(frontend, ['node_modules/vite/bin/vite.js', 'build'], { ...process.env, VITE_API_URL: 'http://127.0.0.1:3100/api' });
if (!status) status = run(frontend, ['node_modules/@playwright/test/cli.js', 'test', '--config', 'playwright.api.config.ts', ...process.argv.slice(2)]);
// Restore the normal application bundle after the isolated loopback test build.
const restored = run(frontend, ['node_modules/vite/bin/vite.js', 'build']);
process.exitCode = status || restored;
