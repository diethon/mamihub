import { describe, it, expect, vi } from 'vitest';
import { SubscriptionsService, PLUS_PRICE } from './subscriptions.service.js';
import type { PrismaService } from '../../database/prisma.service.js';

describe('SubscriptionsService & SePay Plus Package Lifecycle', () => {
  function fixture(userOverride: any = {}) {
    const user = {
      id: 'user-1',
      plan: 'BASIC',
      planExpiresAt: null,
      planGracePeriodExpiresAt: null,
      ...userOverride,
    };

    const payment = {
      id: 'pay-1',
      userId: 'user-1',
      plan: 'PLUS',
      amount: PLUS_PRICE,
      status: 'PENDING',
      paymentCode: 'PLUS123456',
      expiresAt: new Date(Date.now() + 86400000),
    };

    const tx = {
      user: {
        findUniqueOrThrow: vi.fn().mockResolvedValue(user),
        update: vi.fn().mockImplementation(({ data }) => Promise.resolve({ ...user, ...data })),
      },
      subscriptionPayment: {
        update: vi.fn().mockResolvedValue({ ...payment, status: 'PAID' }),
      },
      listing: {
        findMany: vi.fn().mockResolvedValue([]),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };

    const db = {
      $transaction: vi.fn().mockImplementation((op: (t: typeof tx) => Promise<any>) => op(tx)),
      user: {
        findUnique: vi.fn().mockResolvedValue(user),
        update: vi.fn().mockImplementation(({ data }) => Promise.resolve({ ...user, ...data })),
      },
      subscriptionPayment: {
        create: vi.fn().mockResolvedValue(payment),
        findFirst: vi.fn().mockResolvedValue(payment),
        findUnique: vi.fn().mockResolvedValue(payment),
        update: vi.fn().mockResolvedValue({ ...payment, status: 'PAID' }),
      },
      listing: {
        findMany: vi.fn().mockResolvedValue([]),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        count: vi.fn().mockResolvedValue(0),
      },
    };

    const service = new SubscriptionsService(db as unknown as PrismaService);
    return { service, db, tx, user, payment };
  }

  it('generates a SePay VietQR payment for Plus package at 49k VND', async () => {
    const { service, db } = fixture();
    const result = await service.createPlusPayment('user-1');

    expect(result.amount).toBe(49000);
    expect(result.paymentCode).toMatch(/^PLUS\d+/);
    expect(result.qrUrl).toContain('https://qr.sepay.vn/img');
    expect(result.qrUrl).toContain('amount=49000');
    expect(db.subscriptionPayment.create).toHaveBeenCalled();
  });

  it('activates Plus package for 30 days + 3 days grace period upon successful payment', async () => {
    const { service, tx } = fixture();
    const result = await service.activatePlus('user-1', 'pay-1', 'TRX_999');

    expect(result.success).toBe(true);
    expect(result.plan).toBe('PLUS');
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: expect.objectContaining({
        plan: 'PLUS',
        planExpiresAt: expect.any(Date),
        planGracePeriodExpiresAt: expect.any(Date),
      }),
    });
    // Unlocks any previously locked listings
    expect(tx.listing.updateMany).toHaveBeenCalledWith({
      where: { sellerId: 'user-1', isPlanLocked: true },
      data: { isPlanLocked: false },
    });
  });

  it('handles SePay webhook and matches paymentCode in transfer content', async () => {
    const { service, db } = fixture();
    const webhookPayload = {
      id: 998877,
      gateway: 'MBBank',
      transferAmount: 49000,
      content: 'Chuyen khoan nang cap PLUS123456 thanh toan',
    };

    const result = await service.handleSepayWebhook(webhookPayload);
    expect(result.success).toBe(true);
    expect(db.subscriptionPayment.findUnique).toHaveBeenCalledWith({
      where: { paymentCode: 'PLUS123456' },
    });
  });

  it('keeps user in Plus plan with grace period alert during the 3 extra grace days', async () => {
    const now = new Date();
    // Expired 1 day ago (day 31), but within 3 days grace period (ends in 2 days)
    const planExpiresAt = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const planGracePeriodExpiresAt = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    const { service } = fixture({
      plan: 'PLUS',
      planExpiresAt,
      planGracePeriodExpiresAt,
    });

    const status = await service.syncUserPlan('user-1');
    expect(status.plan).toBe('PLUS');
    expect(status.isGracePeriod).toBe(true);
    expect(status.graceDaysRemaining).toBeGreaterThanOrEqual(1);
  });

  it('downgrades to BASIC and locks 10 newest listings when 3 days grace period expires with 20 active listings', async () => {
    const now = new Date();
    // Grace period expired 1 hour ago
    const planExpiresAt = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);
    const planGracePeriodExpiresAt = new Date(now.getTime() - 60 * 60 * 1000);

    // Mock 20 active listings ordered newest to oldest
    const mockListings = Array.from({ length: 20 }, (_, i) => ({
      id: `listing-${i + 1}`,
      createdAt: new Date(now.getTime() - i * 1000),
    }));

    const { service, tx } = fixture({
      plan: 'PLUS',
      planExpiresAt,
      planGracePeriodExpiresAt,
    });
    tx.listing.findMany.mockResolvedValue(mockListings);

    const status = await service.syncUserPlan('user-1');
    expect(status.plan).toBe('BASIC');
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { plan: 'BASIC' },
    });

    // Verifies that the 10 newest listings (indices 0 to 9) are locked, leaving 10 oldest active
    expect(tx.listing.updateMany).toHaveBeenCalledWith({
      where: {
        id: {
          in: ['listing-1', 'listing-2', 'listing-3', 'listing-4', 'listing-5',
               'listing-6', 'listing-7', 'listing-8', 'listing-9', 'listing-10'],
        },
      },
      data: { isPlanLocked: true },
    });
  });
});
