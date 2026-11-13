// Run with: node deploy/verify-social-routing.mjs /path/to/caddy
// Exercises the real Caddy routes against a loopback-only backend double.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer, request } from 'node:http';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const caddy = process.argv[2] || 'caddy';
const temporary = await mkdtemp(join(tmpdir(), 'mamihub-social-routing-'));
const shell = '<html><head><title>SPA shell</title></head><body><div id="root"></div></body></html>';
await writeFile(join(temporary, 'index.html'), shell);
const backend = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = req.url.startsWith('/api/social/products/missing') ? 404 : 200;
  res.end(`UPSTREAM ${req.method} ${req.url}`);
});
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const backendPort = await listen(backend);
const freePort = async () => {
  const server = createServer();
  const port = await listen(server);
  await new Promise(resolve => server.close(resolve));
  return port;
};
function get(port, host, path, agent = 'Mozilla/5.0', method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers: { Host: host, 'User-Agent': agent } }, res => {
      let body = '';
      res.setEncoding('utf8').on('data', chunk => { body += chunk; }).on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.setTimeout(5000, () => req.destroy(new Error('Request timed out')));
    req.on('error', reject).end();
  });
}

try {
  for (const [file, host] of [
    ['mamihub_front-end/Caddyfile', 'app.mamihub.test'],
    ['deploy/Caddyfile.domains', 'app.mamihub.shop'],
    ['deploy/Caddyfile.ssh-preview', 'localhost'],
    ['deploy/Caddyfile.ip-preview', '127.0.0.1'],
  ]) {
    // The IP preview's optional server-owned domain import is not part of this
    // standalone fixture. The domain release is validated separately above.
    const source = (await readFile(join(root, file), 'utf8')).replace(/^import \/etc\/caddy\/Caddyfile\.domains\r?\n/m, '');
    const fixture = join(temporary, 'Caddyfile');
    await writeFile(fixture, source);
    const adapted = spawnSync(caddy, ['adapt', '--config', fixture, '--adapter', 'caddyfile'], {
      encoding: 'utf8', windowsHide: true,
      env: { ...process.env, APP_DOMAIN: 'app.mamihub.test', API_DOMAIN: 'api.mamihub.test', PREVIEW_IP: '127.0.0.1' },
    });
    assert.equal(adapted.status, 0, adapted.error?.message || adapted.stderr);
    const config = JSON.parse(adapted.stdout);
    const servers = Object.values(config.apps.http.servers);
    const publicServer = servers.find(server => !server.listen.includes(':8080'));
    const internalServer = servers.find(server => server.listen.includes(':8080'));
    assert.ok(publicServer);
    const publicPort = await freePort();
    const internalPort = await freePort();
    const publicConfig = { ...publicServer, listen: [`127.0.0.1:${publicPort}`], automatic_https: { disable: true } };
    delete publicConfig.tls_connection_policies;
    const runtime = { admin: { disabled: true }, apps: { http: { servers: { public: publicConfig,
      ...(internalServer ? { internal: { ...internalServer, listen: [`127.0.0.1:${internalPort}`] } } : {}),
    } } } };
    const runtimePath = join(temporary, 'runtime.json');
    await writeFile(runtimePath, JSON.stringify(runtime).replaceAll('backend:3000', `127.0.0.1:${backendPort}`)
      .replaceAll('/srv-landing', temporary.replaceAll('\\', '/')).replaceAll('/srv-ip', temporary.replaceAll('\\', '/')).replaceAll('/srv', temporary.replaceAll('\\', '/')));
    const caddyProcess = spawn(caddy, ['run', '--config', runtimePath], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let diagnostics = '';
    caddyProcess.stderr.on('data', chunk => { diagnostics += chunk; });
    try {
      let ready = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        try { await get(publicPort, host, '/products'); ready = true; break; }
        catch { await new Promise(resolve => setTimeout(resolve, 50)); }
      }
      assert.ok(ready, diagnostics);
      for (const agent of ['Mozilla/5.0', 'facebookexternalhit/1.1', 'Facebot', 'meta-externalagent/1.1', 'meta-externalfetcher/1.1', 'Zalo']) {
        const response = await get(publicPort, host, '/products/xe-day', agent);
        assert.equal(response.status, 200);
        assert.equal(response.headers['cache-control'], 'no-store');
        assert.equal(response.body, 'UPSTREAM GET /api/social/products/xe-day');
      }
      assert.match((await get(publicPort, host, '/products/xe-day/?fbclid=tracking')).body, /^UPSTREAM GET \/api\/social\/products\/xe-day(?:\?fbclid=tracking)?$/);
      assert.equal((await get(publicPort, host, '/products/missing')).status, 404);
      assert.equal((await get(publicPort, host, '/products/xe-day', 'Zalo', 'HEAD')).body, '');
      assert.equal((await get(publicPort, host, '/products')).body, shell);
      assert.equal((await get(publicPort, host, '/api/products/xe-day')).body, 'UPSTREAM GET /api/products/xe-day');
      assert.equal((await get(publicPort, host, '/api/docs')).status, 404);
      if (internalServer) {
        assert.equal((await get(internalPort, 'localhost', '/index.html')).body, shell);
        assert.equal((await get(internalPort, 'localhost', '/private')).status, 404);
      }
      console.log(`PASS ${file}: product/browser/crawler, HEAD, 404, SPA, JSON API, private routes${internalServer ? ', internal shell' : ''}`);
    } finally {
      caddyProcess.kill();
      await new Promise(resolve => caddyProcess.once('close', resolve));
    }
  }
} finally {
  await new Promise(resolve => backend.close(resolve));
  assert.equal(dirname(temporary), resolve(tmpdir()));
  await rm(temporary, { recursive: true, force: true });
}
