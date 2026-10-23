import { Body, Controller, Get, Header, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public, Roles } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { SubmitFeedbackDto } from './feedback.dto.js';
import { FeedbackService } from './feedback.service.js';

@ApiTags('Feedback')
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Public()
  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Gửi phản hồi đóng góp ý kiến từ Landing Page' })
  async submitFeedback(@Body() dto: SubmitFeedbackDto) {
    return this.feedbackService.submit(dto);
  }

}

@ApiTags('Admin')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin/feedback')
export class AdminFeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Query() query: PaginationDto) {
    return this.feedbackService.list(query);
  }
}
