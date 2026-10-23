import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import { FeedbackService } from './feedback.service.js';

describe('FeedbackService', () => {
  it('creates a feedback record with trimmed inputs', async () => {
    const mockCreate = vi.fn().mockResolvedValue({
      id: 'fb-123',
      createdAt: new Date(),
      email: 'user@example.com',
      feedback: 'App rất tốt và dễ dùng!',
    });

    const mockPrisma = {
      feedback: {
        create: mockCreate,
        findMany: vi.fn(),
      },
    };

    const service = new FeedbackService(mockPrisma as unknown as PrismaService);

    const result = await service.submit({
      email: ' USER@example.com ',
      feedback: '  App rất tốt và dễ dùng!  ',
      name: '  Nguyen Van A  ',
      role: 'Mẹ bỉm',
      rating: 5,
      category: 'Trải nghiệm',
    });

    expect(result.success).toBe(true);
    expect(result.id).toBe('fb-123');
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        email: 'user@example.com',
        feedback: 'App rất tốt và dễ dùng!',
        name: 'Nguyen Van A',
        role: 'Mẹ bỉm',
        rating: 5,
        category: 'Trải nghiệm',
      },
    });
  });
});
