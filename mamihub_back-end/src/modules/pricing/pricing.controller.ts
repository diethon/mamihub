import { Body, Controller, Headers, HttpCode, Inject, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOkResponse, ApiProduces, ApiHeader } from '@nestjs/swagger';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { PricingSuggestionDto } from './pricing.dto.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';

@ApiTags('Products') @ApiBearerAuth() @Controller('products')
export class PricingController {
  constructor(@Inject(PricingSuggestionService) private readonly pricing: PricingSuggestionService) {}
  // Uses the application's global JWT session guard; accepts no user/seller identity in the DTO.
  @Post('pricing-suggestion') @HttpCode(200) @Throttle({ default: { ttl: 60000, limit: 10 } })
  @ApiOkResponse({ description: 'Validated AI/baseline suggestion or INSUFFICIENT_DATA. See docs/AI_PRICING.md.' })
  @ApiProduces('application/json', 'application/x-ndjson')
  @ApiHeader({ name: 'Accept', required: false, description: 'application/x-ndjson streams progress and final result; otherwise application/json.' })
  async suggest(@Body() dto: PricingSuggestionDto, @Headers('accept') accept: string | undefined, @Res() response: Response) {
    if (!accept?.includes('application/x-ndjson')) return response.status(200).json(await this.pricing.suggest(dto));
    const write = (event: unknown) => {
      if (response.destroyed || response.writableEnded) return;
      if (!response.headersSent) {
        response.status(200).set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        response.flushHeaders();
      }
      response.write(`${JSON.stringify(event)}\n`);
    };
    try {
      const result = await this.pricing.suggest(dto, stage => write({ type: 'progress', stage }));
      write({ type: 'result', result });
      response.end();
    } catch (error) {
      if (!response.headersSent) throw error; // Preserve normal HTTP validation errors before streaming starts.
      write({ type: 'error', message: 'Chưa thể phân tích giá. Bạn vẫn có thể đăng sản phẩm với mức giá đã chọn.' });
      response.end();
    }
  }
}
