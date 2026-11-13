import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadConfigFromFile } from 'vite';

const previous = process.env.VITE_SITE_URL;
try {
  for (const [configured, expected] of [['', 'https://app.mamihub.shop'], ['https://marketplace.example.test/', 'https://marketplace.example.test']]) {
    process.env.VITE_SITE_URL = configured;
    const result = await loadConfigFromFile({ command: 'build', mode: 'production' });
    const plugin = result.config.plugins.flat().find(plugin => plugin.name === 'mamihub-social-metadata');
    const tags = plugin.transformIndexHtml();
    assert(tags.some(tag => tag.attrs.rel === 'canonical' && tag.attrs.href === `${expected}/`));
    assert(tags.some(tag => tag.attrs.property === 'og:image' && tag.attrs.content === `${expected}/assets/images/Tho.png`));
    assert.equal(JSON.parse(result.config.define['import.meta.env.VITE_SITE_URL']), expected);
  }
  for (const invalid of ['http://example.test', 'https://localhost', 'https://user:secret@example.test', 'https://example.test/products', 'https://example.test?token=secret', 'javascript:alert(1)']) {
    process.env.VITE_SITE_URL = invalid;
    // Vite logs config load failures; check the validation directly via its error.
    await assert.rejects(() => loadConfigFromFile({ command: 'build', mode: 'production' }), /VITE_SITE_URL/);
  }
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  for (const key of ['og:type', 'og:site_name', 'og:locale', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt']) {
    assert.equal(head.split(`property="${key}"`).length - 1, 1, `Expected exactly one ${key} in the built head`);
  }
  assert.equal(head.split('rel="canonical"').length - 1, 1);
  assert(!head.includes('noindex'));
  const png = readFileSync(new URL('../dist/assets/images/Tho.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 2000);
  assert.equal(png.readUInt32BE(20), 2000);
  console.log('PASS raw build metadata, public origin configuration, canonical uniqueness and actual PNG dimensions');
} finally {
  if (previous === undefined) delete process.env.VITE_SITE_URL;
  else process.env.VITE_SITE_URL = previous;
}
