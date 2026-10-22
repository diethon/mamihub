import { describe, expect, it, vi } from 'vitest';
import { FeedbackController } from './feedback.controller.js';
import type { FeedbackService } from './feedback.service.js';

describe('FeedbackController', () => {
  it('calls service submit with dto', async () => {
    const mockSubmit = vi.fn().mockResolvedValue({
      success: true,
      message: 'OK',
      id: 'fb-1',
    });
    const mockListLatest = vi.fn().mockResolvedValue([]);

    const service = {
      submit: mockSubmit,
      listLatest: mockListLatest,
    } as unknown as FeedbackService;

    const controller = new FeedbackController(service);

    const dto = {
      email: 'test@example.com',
      feedback: 'Landing page rất đẹp!',
      rating: 5,
    };

    const res = await controller.submitFeedback(dto);
    expect(res.success).toBe(true);
    expect(mockSubmit).toHaveBeenCalledWith(dto);
  });
});
