import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { SepayWebhookDto } from './subscriptions.dto.js';

export const PLUS_PRICE = 49000;
export const PLUS_DURATION_DAYS = 30;
export const PLUS_GRACE_PERIOD_DAYS = 3;

export interface UserPlanStatus {
  plan: 'BASIC' | 'PLUS';
  isGracePeriod: boolean;
  daysRemaining?: number;
  graceDaysRemaining?: number;
  planExpiresAt?: string | null;
  planGracePeriodExpiresAt?: string | null;
  lockedListingsCount: number;
}

@Injectable()
export class SubscriptionsService {
  constructor(private readonly db: PrismaService) {}

  getBankConfig() {
    const clean = (val?: string) => (val || '').replace(/["']/g, '').split('#')[0].trim();
    return {
      bankName: clean(process.env.SEPAY_BANK_NAME) || 'MBBank',
      accountNo: clean(process.env.SEPAY_ACCOUNT_NO) || '0399999999',
      accountName: clean(process.env.SEPAY_ACCOUNT_NAME) || 'MAMIHUB VIETNAM',
      price: PLUS_PRICE,
    };
  }

  async syncUserPlan(userId: string): Promise<UserPlanStatus> {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { id: true, plan: true, planExpiresAt: true, planGracePeriodExpiresAt: true },
    });
    if (!user) throw new NotFoundException('Người dùng không tồn tại');

    const now = new Date();
    let currentPlan: 'BASIC' | 'PLUS' = user.plan;
    let isGracePeriod = false;
    let graceDaysRemaining: number | undefined;
    let daysRemaining: number | undefined;

    if (user.plan === 'PLUS') {
      if (user.planExpiresAt && now <= user.planExpiresAt) {
        // Gói Plus còn hiệu lực bình thường trong 30 ngày
        daysRemaining = Math.max(0, Math.ceil((user.planExpiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      } else if (user.planGracePeriodExpiresAt && now <= user.planGracePeriodExpiresAt) {
        // Đã hết 30 ngày nhưng đang trong thời gian ân hạn 3 ngày
        isGracePeriod = true;
        graceDaysRemaining = Math.max(0, Math.ceil((user.planGracePeriodExpiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      } else {
        // Quá 3 ngày ân hạn: Hủy Plus, hạ cấp về BASIC và khóa 10 bài mới nhất (nếu có > 10 bài active)
        currentPlan = 'BASIC';
        await this.downgradeToBasicAndLockOverQuota(userId);
      }
    }

    const lockedListingsCount = await this.db.listing.count({
      where: { sellerId: userId, deletedAt: null, isPlanLocked: true },
    });

    return {
      plan: currentPlan,
      isGracePeriod,
      daysRemaining,
      graceDaysRemaining,
      planExpiresAt: user.planExpiresAt ? user.planExpiresAt.toISOString() : null,
      planGracePeriodExpiresAt: user.planGracePeriodExpiresAt ? user.planGracePeriodExpiresAt.toISOString() : null,
      lockedListingsCount,
    };
  }

  private async downgradeToBasicAndLockOverQuota(userId: string) {
    await this.db.$transaction(async tx => {
      // 1. Hạ cấp user về BASIC
      await tx.user.update({
        where: { id: userId },
        data: { plan: 'BASIC' },
      });

      // 2. Lấy danh sách tin đang active chưa bị khóa
      const activeListings = await tx.listing.findMany({
        where: {
          sellerId: userId,
          deletedAt: null,
          isPlanLocked: false,
          status: { notIn: ['SOLD', 'HIDDEN'] },
        },
        orderBy: { createdAt: 'desc' }, // Mới nhất lên đầu
        select: { id: true },
      });

      // Nếu có nhiều hơn 10 bài (ví dụ 11-20 bài), khóa (N - 10) bài mới nhất, giữ lại đúng 10 bài cũ
      if (activeListings.length > 10) {
        const listingsToLock = activeListings.slice(0, activeListings.length - 10);
        const lockIds = listingsToLock.map(item => item.id);
        await tx.listing.updateMany({
          where: { id: { in: lockIds } },
          data: { isPlanLocked: true },
        });
      }
    });
  }

  async createPlusPayment(userId: string) {
    // Đảm bảo sync trạng thái gói trước khi tạo payment
    await this.syncUserPlan(userId);

    const config = this.getBankConfig();
    const shortCode = Math.floor(100000 + Math.random() * 900000);
    const paymentCode = `PLUS${shortCode}`;

    const payment = await this.db.subscriptionPayment.create({
      data: {
        userId,
        plan: 'PLUS',
        amount: PLUS_PRICE,
        status: 'PENDING',
        paymentCode,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
      },
    });

    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(config.accountNo)}&bank=${encodeURIComponent(config.bankName)}&amount=${config.price}&des=${encodeURIComponent(paymentCode)}`;

    return {
      paymentId: payment.id,
      paymentCode,
      amount: config.price,
      bankName: config.bankName,
      accountNo: config.accountNo,
      accountName: config.accountName,
      qrUrl,
      status: payment.status,
      expiresAt: payment.expiresAt?.toISOString(),
    };
  }

  async getPaymentStatus(userId: string, paymentId: string) {
    const payment = await this.db.subscriptionPayment.findFirst({
      where: { id: paymentId, userId },
    });
    if (!payment) throw new NotFoundException('Giao dịch không tồn tại');

    const planStatus = await this.syncUserPlan(userId);
    return {
      paymentId: payment.id,
      status: payment.status,
      paidAt: payment.paidAt?.toISOString() ?? null,
      planStatus,
    };
  }

  async activatePlus(userId: string, paymentId?: string, sepayTransactionId?: string) {
    return this.db.$transaction(async tx => {
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      const now = new Date();

      // Nếu đang còn hạn Plus thì cộng dồn thêm 30 ngày từ ngày hết hạn cũ, ngược lại tính từ now
      const baseDate = (user.plan === 'PLUS' && user.planExpiresAt && user.planExpiresAt > now)
        ? user.planExpiresAt
        : now;

      const newExpiresAt = new Date(baseDate.getTime() + PLUS_DURATION_DAYS * 24 * 60 * 60 * 1000);
      const newGracePeriod = new Date(newExpiresAt.getTime() + PLUS_GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000);

      await tx.user.update({
        where: { id: userId },
        data: {
          plan: 'PLUS',
          planExpiresAt: newExpiresAt,
          planGracePeriodExpiresAt: newGracePeriod,
        },
      });

      if (paymentId) {
        await tx.subscriptionPayment.update({
          where: { id: paymentId },
          data: {
            status: 'PAID',
            paidAt: now,
            sepayTransactionId: sepayTransactionId ?? 'SEPAY_' + Date.now(),
          },
        });
      }

      // Mở khóa TẤT CẢ các tin đăng từng bị khóa do hết hạn gói Plus
      await tx.listing.updateMany({
        where: { sellerId: userId, isPlanLocked: true },
        data: { isPlanLocked: false },
      });

      return {
        success: true,
        plan: 'PLUS',
        planExpiresAt: newExpiresAt.toISOString(),
        planGracePeriodExpiresAt: newGracePeriod.toISOString(),
      };
    });
  }

  async handleSepayWebhook(dto: SepayWebhookDto, authHeader?: string) {
    const apiKey = (process.env.SEPAY_API_KEY || '').replace(/["']/g, '').split('#')[0].trim();
    if (apiKey) {
      const token = authHeader?.replace(/^Bearer\s+/i, '').replace(/^Apikey\s+/i, '').trim();
      if (token !== apiKey) {
        throw new ForbiddenException('Invalid SePay Webhook Token');
      }
    }

    const content = (dto.content || '').toUpperCase();
    const amount = Number(dto.transferAmount || 0);

    // Tìm paymentCode dạng PLUS\d+ trong nội dung chuyển khoản
    const match = /PLUS\d+/.exec(content);
    const paymentCode = match ? match[0] : (dto.code || '').toUpperCase();

    if (!paymentCode) {
      return { success: false, message: 'Nội dung chuyển khoản không chứa mã giao dịch hợp lệ' };
    }

    const payment = await this.db.subscriptionPayment.findUnique({
      where: { paymentCode },
    });

    if (!payment) {
      return { success: false, message: `Không tìm thấy yêu cầu thanh toán với mã ${paymentCode}` };
    }

    if (payment.status === 'PAID') {
      return { success: true, message: 'Giao dịch đã được ghi nhận trước đó (Idempotent)' };
    }

    if (amount < payment.amount) {
      throw new BadRequestException(`Số tiền thanh toán ${amount} không đủ ${payment.amount}`);
    }

    await this.activatePlus(payment.userId, payment.id, String(dto.id));

    return {
      success: true,
      message: 'Kích hoạt Gói Plus thành công',
      userId: payment.userId,
      paymentCode,
    };
  }
}
