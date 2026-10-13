import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import './network-isolation.mjs';

await test('blocks unmocked external fetch and SMTP socket without sending a request', async () => {
  await assert.rejects(fetch('https://provider.example.invalid/chat/completions'), /external fetch/);
  assert.throws(() => net.connect({ host: 'smtp.example.invalid', port: 587 }), /loopback TCP/);
  assert.throws(() => net.connect({ host: '203.0.113.1', port: 443 }), /loopback TCP/);
});
await test('permits loopback HTTP but refuses redirects to a provider', async () => {
  const server = http.createServer((request, response) => {
    if (request.url === '/redirect') { response.writeHead(302, { Location: 'https://provider.example.invalid/' }); response.end(); }
    else { response.end('isolated'); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    assert.equal(await (await fetch(`http://127.0.0.1:${port}/`)).text(), 'isolated');
    await assert.rejects(fetch(`http://127.0.0.1:${port}/redirect`));
  } finally { await new Promise(resolve => server.close(resolve)); }
});
