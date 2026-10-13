import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join, delimiter } from 'node:path';
import dotenv from 'dotenv';
import { databaseKeys, assertTestEnvironment, verifyTestDatabase } from './test-safety.mjs';

const backend = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(backend, '..');
const frontend = join(root, 'mamihub_front-end');
const localEnv = join(root, '.env.test.local');
const output = join(root, '.tmp', 'baseline');
mkdirSync(output, { recursive: true });
const action = process.argv[2];
// Narrow browser filters preserve the same guarded environment/server/config.
const browserArgs = process.argv.slice(3);
if (browserArgs.length && (action !== 'browser' || browserArgs.length !== 2 || browserArgs[0] !== '--grep' || !browserArgs[1] || browserArgs[1].startsWith('-'))) throw new Error('Only browser --grep <pattern> is supported');
const actions = ['init', 'up', 'down', 'migrate', 'verify', 'seed', 'unit', 'integration', 'e2e', 'browser', 'release', 'support-ui', 'privacy-ui', 'model-b-ui', 'lint-backend', 'lint-frontend', 'type-backend', 'type-frontend', 'build-backend', 'build-frontend', 'validate', 'generate', 'drift', 'safety'];
if (!actions.includes(action)) throw new Error(`Use one of: ${actions.join(', ')}`);
// Reject inherited targets BEFORE constructing our own environment; never silently mask a dangerous URL.
if (databaseKeys.some(key => process.env[key]) || process.env.MAMIHUB_TEST_DATABASE) assertTestEnvironment();
if (action === 'init') {
  if (!existsSync(localEnv)) writeFileSync(localEnv, `MAMIHUB_TEST_PASSWORD=${randomBytes(32).toString('hex')}\n`, { flag: 'wx', mode: 0o600 });
  console.log('Created or preserved ignored local sandbox settings; no credentials printed.');
  process.exit(0);
}
if (!existsSync(localEnv)) throw new Error('Run sandbox init first');
const { MAMIHUB_TEST_PASSWORD: password } = dotenv.parse(readFileSync(localEnv));
if (!/^[a-f0-9]{64}$/.test(password ?? '')) throw new Error('Invalid local sandbox password file');
// Retain OS/toolchain configuration only. App/provider credentials are not inherited.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(PATH|PATHEXT|SYSTEMROOT|WINDIR|COMSPEC|TEMP|TMP|USERPROFILE|HOME|APPDATA|LOCALAPPDATA|PROGRAMFILES|PROGRAMFILES\(X86\)|PROGRAMDATA|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE|DOCKER_HOST|DOCKER_CONTEXT)$/i.test(key)));
const pathKey = Object.keys(env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH';
env[pathKey] = join(backend, 'node_modules', '.bin') + delimiter + (env[pathKey] ?? '');
// Nest/Vite can read dotenv themselves: prepopulate every key from project env files with a blank value.
for (const dir of [backend, frontend]) for (const file of ['.env', '.env.local', '.env.production', '.env.production.local', '.env.test', '.env.test.local']) {
  const path = join(dir, file);
  if (existsSync(path)) for (const key of Object.keys(dotenv.parse(readFileSync(path)))) env[key] = '';
}
// Non-secret example defaults provide valid durations/limits without consuming .env values.
Object.assign(env, dotenv.parse(readFileSync(join(backend, '.env.example'))));
for (const key of Object.keys(env)) if (/(?:SECRET|PASSWORD|API_KEY|ANON_KEY|SERVICE_ROLE_KEY|TOKEN)$/.test(key)) env[key] = '';
const url = `postgresql://mamihub_test:${password}@127.0.0.1:55432/mamihub_test`;
Object.assign(env, {
  NODE_ENV: 'test', MAMIHUB_TEST_DATABASE: 'mamihub-disposable-test-v1', MAMIHUB_TEST_PASSWORD: password,
  ...Object.fromEntries(databaseKeys.map(key => [key, url])),
  DOTENV_CONFIG_PATH: join(output, 'empty.env'), DOTENV_CONFIG_QUIET: 'true',
  JWT_ACCESS_SECRET: randomBytes(32).toString('hex'), JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
  FRONTEND_URL: 'http://127.0.0.1:4173', GOOGLE_CLIENT_ID: 'isolated-test-client',
  MAIL_HOST: '127.0.0.1', MAIL_PORT: '1', MAIL_SECURE: 'false', MAIL_USER: 'test-only', MAIL_PASSWORD: 'test-only',
  MAIL_FROM_NAME: 'Mamihub test', MAIL_FROM_EMAIL: 'test@example.com', CLOUDINARY_URL: 'cloudinary://test-only:test-only@test-only',
  MAIL_REPLY_TO: '', SUPPORT_EMAIL: '',
  OPENROUTER_API_KEY: '', EXTERNAL_MARKET_API_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '',
  AI_PRICING_ENABLED: 'false', EXTERNAL_MARKET_ENABLED: 'false', MARKET_SOURCE_VERIFICATION_ENABLED: 'false',
  VITE_API_URL: 'http://127.0.0.1:3100/api', VITE_GOOGLE_CLIENT_ID: '',
  VITE_SUPPORT_EMAIL: 'support@example.test',
  CI: '1', FORCE_COLOR: '0',
});
writeFileSync(env.DOTENV_CONFIG_PATH, '');
assertTestEnvironment(env);
const secrets = [url, password, env.JWT_ACCESS_SECRET, env.JWT_REFRESH_SECRET];
const redact = text => secrets.reduce((value, secret) => value.split(secret).join('[REDACTED]'), text);
async function run(label, cwd, executable, args, childEnv = env) {
  const started = Date.now();
  let log = '';
  const status = await new Promise((done, reject) => {
    const child = spawn(executable, args, { cwd, env: childEnv, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const pipe of [child.stdout, child.stderr]) pipe.on('data', data => { log += data.toString(); });
    child.on('error', reject); child.on('close', code => done(code ?? 1));
  });
  log = redact(log);
  const resultsFile = join(output, 'results.json');
  const results = existsSync(resultsFile) ? JSON.parse(readFileSync(resultsFile, 'utf8')) : [];
  const previous = results.filter(result => result.label === label);
  if (previous.length && existsSync(join(output, `${label}.log`))) {
    const last = previous.at(-1);
    if (!last.logFile) {
      last.logFile = `${label}-attempt${previous.length}.log`;
      writeFileSync(join(output, last.logFile), readFileSync(join(output, `${label}.log`)));
    }
  }
  const logFile = `${label}-attempt${previous.length + 1}.log`;
  writeFileSync(join(output, logFile), log);
  writeFileSync(join(output, `${label}.log`), log);
  process.stdout.write(log);
  results.push({ label, args, logFile, exitCode: status, durationMs: Date.now() - started, at: new Date().toISOString() });
  writeFileSync(resultsFile, JSON.stringify(results, null, 2));
  return status;
}
const node = (label, cwd, args, childEnv) => run(label, cwd, process.execPath, args, childEnv);
const prisma = (...args) => node(action, backend, ['node_modules/prisma/build/index.js', ...args, '--config', 'prisma.test.config.ts']);
const compose = ['compose', '--project-name', 'mamihub-test', '--env-file', localEnv, '--file', join(root, 'compose.test.yml')];
let status = 0;
if (['up', 'down'].includes(action)) {
  // Do not manage a remote Docker daemon, including a remote TCP context.
  const { execFileSync } = await import('node:child_process');
  const host = execFileSync('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'], { env, encoding: 'utf8', windowsHide: true }).trim();
  if (env.DOCKER_HOST || !/^(npipe:|unix:)/.test(host)) throw new Error('Sandbox Docker refused: require a local daemon/context');
  status = await run(action, root, 'docker', [...compose, ...(action === 'up' ? ['up', '-d', '--wait', '--wait-timeout', '90', 'postgres'] : ['down'])]);
} else if (['migrate', 'seed', 'verify', 'integration', 'e2e', 'browser'].includes(action)) {
  await verifyTestDatabase(env);
  if (action === 'migrate') status = await prisma('migrate', 'deploy');
  if (action === 'seed') status = await node('seed', backend, ['node_modules/prisma/build/index.js', 'db', 'seed', '--config', 'prisma.test.config.ts'], { ...env, NODE_ENV: 'development', SEED_DEMO_DATA: 'false' });
  if (action === 'verify') status = await node('verify', backend, ['test/verify-migrations.mjs']);
  if (action === 'integration') status = await node('integration', backend, ['node_modules/vitest/vitest.mjs', 'run', '--maxWorkers', '2', 'test/purchase-acceptance-postgres.integration.spec.ts', 'test/purchase-quotes-postgres.integration.spec.ts', 'test/buyer-purchase-postgres.integration.spec.ts', 'test/private-contact-postgres.integration.spec.ts', 'test/purchase-request-postgres.integration.spec.ts', 'src/modules/listings/listings-inventory-postgres.integration.spec.ts', 'src/modules/exchange/exchange-postgres.integration.spec.ts', 'src/modules/orders/orders-postgres.integration.spec.ts', 'src/modules/coupons/coupons-postgres.integration.spec.ts', 'src/modules/pricing/pricing-postgres.integration.spec.ts', 'src/modules/pricing/external-market-cache-postgres.integration.spec.ts']);
  if (action === 'e2e') status = await node('e2e', backend, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.config.e2e.ts']);
  if (action === 'browser') status = await node('browser', frontend, ['scripts/test-api.mjs', ...browserArgs]);
} else {
  const commands = {
    'lint-backend': [backend, ['node_modules/oxlint/bin/oxlint', '--type-aware', 'src/', 'test/']],
    'lint-frontend': [frontend, ['node_modules/eslint/bin/eslint.js', '.']],
    'type-backend': [backend, ['node_modules/typescript/bin/tsc', '--noEmit', '--incremental', 'false']],
    'type-frontend': [frontend, ['node_modules/typescript/bin/tsc', '-b']],
    'build-backend': [backend, ['node_modules/@nestjs/cli/bin/nest.js', 'build']],
    'build-frontend': [frontend, ['node_modules/vite/bin/vite.js', 'build']],
    release: [frontend, ['node_modules/@playwright/test/cli.js', 'test', '--config', 'playwright.release.config.ts']],
    'support-ui': [frontend, [join(backend, 'node_modules/tsx/dist/cli.mjs'), '--tsconfig', 'tsconfig.app.json', '--test', 'tests/support-email.test.ts']],
    'privacy-ui': [frontend, [join(backend, 'node_modules/tsx/dist/cli.mjs'), '--tsconfig', 'tsconfig.app.json', '--test', 'tests/privacy-session.test.ts']],
    'model-b-ui': [frontend, [join(backend, 'node_modules/tsx/dist/cli.mjs'), '--tsconfig', 'tsconfig.app.json', '--test', 'tests/purchase-requests.test.ts', 'tests/purchase-requests-quality.test.ts']],
    safety: [backend, ['--test', 'test/test-safety.test.mjs', 'test/network-isolation.test.mjs']],
  };
  if (action === 'validate') status = await prisma('validate');
  else if (action === 'generate') status = await prisma('generate');
  else if (action === 'drift') { await verifyTestDatabase(env); status = await prisma('migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code'); }
  else if (action === 'unit') {
    // Unit/HTTP mocks run without opting into PostgreSQL integration suites.
    // Do not force disabled AI flags/blank model defaults into tests of mocked providers.
    // Units have no AppModule/dotenv import; provider calls are blocked by unit-setup.
    const unitEnv = Object.fromEntries(Object.entries(env).filter(([key]) => /^(PATH|PATHEXT|SYSTEMROOT|WINDIR|COMSPEC|TEMP|TMP|USERPROFILE|HOME|APPDATA|LOCALAPPDATA|PROGRAMFILES|PROGRAMFILES\(X86\)|PROGRAMDATA|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE|NODE_ENV|DOTENV_CONFIG_PATH|DOTENV_CONFIG_QUIET|CI|FORCE_COLOR)$/i.test(key)));
    // Serialize cold Nest application bootstraps on the local test host; retain every test and timeout.
    status = await node('unit', backend, ['node_modules/vitest/vitest.mjs', 'run', '--maxWorkers', '1'], unitEnv);
  } else {
    const [cwd, args] = commands[action]; status = await node(action, cwd, args);
  }
}
process.exitCode = status;
