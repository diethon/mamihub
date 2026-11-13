import { ConfigService } from '@nestjs/config';
import { readFile } from 'node:fs/promises';
import { FrontendShellService } from './frontend-shell.service.js';

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));
const shell = '<html><head><title>MamiHub</title><script src="/assets/current.js"></script></head><body><div id="root"></div></body></html>';

describe('deployed frontend shell loading', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetAllMocks(); });

  it('reads a local Vite build when no internal URL is configured', async () => {
    vi.mocked(readFile).mockResolvedValue(shell);
    expect(await new FrontendShellService(new ConfigService()).load()).toBe(shell);
    expect(readFile).toHaveBeenCalledWith(expect.stringMatching(/mamihub_front-end[\\/]dist[\\/]index.html$/), 'utf8');
  });

  it('fetches only the configured shell, rejects redirects, uses a timeout and avoids caching old asset hashes', async () => {
    const fetchShell = vi.fn().mockResolvedValueOnce(new Response(shell, { headers: { 'content-type': 'text/html; charset=utf-8' } }))
      .mockResolvedValueOnce(new Response(shell.replace('current.js', 'new-release.js'), { headers: { 'content-type': 'text/html' } }));
    vi.stubGlobal('fetch', fetchShell);
    const service = new FrontendShellService(new ConfigService({ SOCIAL_PREVIEW_TEMPLATE_URL: 'http://frontend:8080/index.html' }));
    expect(await service.load()).toContain('current.js');
    expect(await service.load()).toContain('new-release.js');
    expect(fetchShell).toHaveBeenCalledWith('http://frontend:8080/index.html', { signal: expect.any(AbortSignal), redirect: 'error' });
  });

  it.each(['unbuilt', 'not-html', 'http-error', 'timeout'])('sanitizes %s template failures into a retryable 503', async failure => {
    const response = failure === 'http-error' ? new Response('private error', { status: 500 }) : new Response(failure === 'unbuilt' ? '<html><head><title>Dev</title></head><body><div id="root"></div></body></html>' : shell, { headers: { 'content-type': failure === 'not-html' ? 'application/json' : 'text/html' } });
    const fetchShell = failure === 'timeout' ? vi.fn().mockRejectedValue(new Error('private connection details')) : vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetchShell);
    const service = new FrontendShellService(new ConfigService({ SOCIAL_PREVIEW_TEMPLATE_URL: 'http://frontend:8080/index.html' }));
    await expect(service.load()).rejects.toMatchObject({ status: 503, message: 'Product page temporarily unavailable' });
  });
});
