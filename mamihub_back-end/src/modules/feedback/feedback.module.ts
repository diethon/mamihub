import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module.js';
import { AdminFeedbackController, FeedbackController } from './feedback.controller.js';
import { FeedbackService } from './feedback.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [FeedbackController, AdminFeedbackController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
