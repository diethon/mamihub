import { Controller, Get, Header, Logger, NotFoundException, Param, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../../common/auth.js';
import { ListingsService } from '../listings/listings.service.js';
import { FrontendShellService } from './frontend-shell.service.js';
import { renderProductHtml, unavailableHtml } from './social-metadata.js';

@ApiExcludeController()
@Public()
@Controller('social/products')
export class SocialController {
  private readonly logger = new Logger(SocialController.name);
  constructor(private readonly listings: ListingsService, private readonly shell: FrontendShellService, private readonly config: ConfigService) {}

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  async product(@Param('id') id: string, @Res() response: Response): Promise<void> {
    response.setHeader('Cache-Control', 'no-store');
    response.type('html');
    try {
      // Reuse the public API visibility/ID/slug rules, including sold/reserved
      // listings. No owner-only or admin-only fields enter the rendered metadata.
      const product = await this.listings.get(id);
      const html = renderProductHtml(await this.shell.load(), product, this.config.getOrThrow<string>('FRONTEND_URL'));
      // Match the existing static SPA policy; Helmet's API default CSP would
      // block the SPA's Cloudinary images, Google fonts and cross-origin API.
      response.removeHeader('Content-Security-Policy');
      // Keep popup sign-in and referrer behavior consistent with the static SPA.
      response.removeHeader('Cross-Origin-Opener-Policy');
      response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      response.status(200).send(html);
    } catch (error) {
      if (error instanceof NotFoundException) {
        response.status(404).send(unavailableHtml('Không tìm thấy sản phẩm'));
      } else {
        // Neither database diagnostics nor shell fetch details belong in HTML/logs.
        this.logger.error('Product sharing page temporarily unavailable');
        response.setHeader('Retry-After', '30');
        response.status(503).send(unavailableHtml('Sản phẩm tạm thời chưa thể hiển thị'));
      }
    }
  }
}
