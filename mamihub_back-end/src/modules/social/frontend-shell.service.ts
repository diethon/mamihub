import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

@Injectable()
export class FrontendShellService {
  constructor(private readonly config: ConfigService) {}

  async load(): Promise<string> {
    try {
      const source = this.config.get<string>('SOCIAL_PREVIEW_TEMPLATE_URL');
      let html: string;
      if (source) {
        // Fixed operator configuration, never a request Host/query/header. The
        // internal Caddy listener serves the exact currently deployed Vite shell.
        const response = await fetch(source, { signal: AbortSignal.timeout(3000), redirect: 'error' });
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Invalid shell response');
        html = await response.text();
      } else {
        html = await readFile(resolve(process.cwd(), '../mamihub_front-end/dist/index.html'), 'utf8');
      }
      if (!/<title>[^]*?<\/title>/i.test(html) || !/<\/head>/i.test(html) || !/id=["']root["']/.test(html) || !/src=["']\/assets\//.test(html)) throw new Error('Frontend must be built');
      return html;
    } catch {
      throw new ServiceUnavailableException('Product page temporarily unavailable');
    }
  }
}
