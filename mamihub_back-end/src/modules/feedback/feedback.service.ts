import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { SubmitFeedbackDto } from './feedback.dto.js';
import type { PaginationDto } from '../../common/pagination.dto.js';

@Injectable()
export class FeedbackService {
  constructor(private readonly db: PrismaService) {}

  async submit(dto: SubmitFeedbackDto) {
    const record = await this.db.feedback.create({
      data: {
        email: dto.email.trim().toLowerCase(),
        feedback: dto.feedback.trim(),
        name: dto.name?.trim() || null,
        role: dto.role?.trim() || null,
        category: dto.category?.trim() || null,
        rating: dto.rating ?? null,
      },
    });

    return {
      success: true,
      message: 'Cảm ơn bạn đã gửi phản hồi và đóng góp ý kiến cho MamiHub!',
      id: record.id,
      createdAt: record.createdAt,
    };
  }

  async list({ page, limit }: PaginationDto) {
    const [items, total] = await Promise.all([
      this.db.feedback.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.db.feedback.count(),
    ]);
    return { items, total, page, limit };
  }
}
