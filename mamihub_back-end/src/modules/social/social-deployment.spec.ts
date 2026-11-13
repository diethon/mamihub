import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { FrontendShellService } from './frontend-shell.service.js';
import { renderProductHtml } from './social-metadata.js';
import { ConfigService } from '@nestjs/config';

const root = resolve(process.cwd(), '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('social preview deployment contract', () => {
  it('configures the shell URL in both standard Compose and the pinned VPS release overlay', () => {
    for (const path of ['compose.production.yml', 'deploy/compose.domains.yml']) {
      expect(read(path)).toContain('SOCIAL_PREVIEW_TEMPLATE_URL: http://frontend:8080/index.html');
    }
    expect(read('deploy/compose.domains.yml')).toContain('FRONTEND_URL: https://app.mamihub.shop');
    expect(read('compose.production.yml')).not.toMatch(/\d*:8080["']/);
  });

  it.each(['mamihub_front-end/Caddyfile', 'deploy/Caddyfile.domains', 'deploy/Caddyfile.ssh-preview'])('keeps product HTML, JSON APIs, static assets and the internal shell separate in %s', path => {
    const caddy = read(path);
    expect(caddy).toContain('^/products/([^/]+)/?$');
    expect(caddy).toContain('rewrite * /api/social/products/{re.productDetail.1}');
    expect(caddy).toContain('@api path /api /api/*');
    expect(caddy).toContain('http://:8080 {');
    expect(caddy).toContain('handle /index.html {');
    expect(caddy).toContain('try_files {path} /index.html');
    expect(caddy).not.toMatch(/User-Agent|facebookexternalhit|Facebot/);
  });

  it('serves the fallback image from the frontend public directory', () => {
    const fallback = readFileSync(resolve(root, 'mamihub_front-end/public/assets/images/Tho.png'));
    expect(fallback.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(fallback.readUInt32BE(16)).toBeGreaterThanOrEqual(200);
    expect(fallback.readUInt32BE(20)).toBeGreaterThanOrEqual(200);
  });

  it.skipIf(!existsSync(resolve(root, 'mamihub_front-end/dist/index.html')))('loads and renders the real Vite production shell with its hashed assets unchanged', async () => {
    const shell = await new FrontendShellService(new ConfigService()).load();
    const html = renderProductHtml(shell, {
      slug: 'production-shell-check', name: 'Sản phẩm thử', description: 'Mô tả thử nghiệm.', conditionDescription: 'Còn tốt',
      listingType: 'SALE', price: 100000, images: [], imageAlt: 'Ảnh thử',
    }, 'https://app.mamihub.shop');
    const assets = shell.match(/(?:src|href)="\/assets\/[^"\s]+\.(?:js|css)"/g) ?? [];
    expect(assets.length).toBeGreaterThan(0);
    for (const asset of assets) expect(html).toContain(asset);
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('property="og:url" content="https://app.mamihub.shop/products/production-shell-check"');
  });
});
