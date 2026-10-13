import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { emailLink } from '../mail/mail.templates.js';
import type { OrderEmailData } from '../mail/mail.templates.js';
import { fulfillmentViews } from './order-lifecycle.js';

@Injectable()
export class OrderMailService {
  private readonly logger = new Logger(OrderMailService.name);
  constructor(private readonly db: PrismaService, private readonly mail: MailService, private readonly config: ConfigService) {}
  async orderCreated(orderId: string): Promise<void> {
    // This runs only after checkout commits. Read authoritative snapshots, never client totals or recipients.
    const order = await this.db.order.findUnique({ where: { id: orderId }, include: { user: { select: { name: true, email: true } }, items: true } });
    if (!order) return;
    const groups = fulfillmentViews(order);
    const sellers = await this.db.user.findMany({ where: { id: { in: groups.map(group => group.sellerId) } }, select: { id: true, name: true, email: true } });
    const frontend = this.config.getOrThrow<string>('FRONTEND_URL');
    const shared = { orderId: order.id, createdAt: order.createdAt, paymentMethod: order.paymentMethod };
    const buyerData: OrderEmailData = { ...shared, name: order.user.name, items: order.items,
      subtotal: order.subtotal, shipping: order.shipping, discountAmount: order.discountAmount, total: order.total,
      url: emailLink(frontend, `/orders/${encodeURIComponent(order.id)}`).toString() };
    const deliveries = [async () => this.deliver('BUYER', () => this.mail.sendOrderConfirmation(order.user.email, buyerData)),
      ...groups.map(group => async () => {
        const seller = sellers.find(value => value.id === group.sellerId);
        if (!seller) { this.logger.warn({ event: 'order_email_recipient_unavailable', role: 'SELLER' }); return; }
        const data: OrderEmailData = { ...shared, name: seller.name, items: order.items.filter(item => item.sellerId === seller.id),
          subtotal: group.subtotal, shipping: group.shipping, discountAmount: group.discountAmount, total: group.total,
          url: emailLink(frontend, '/profile?tab=orders').toString() };
        await this.deliver('SELLER', () => this.mail.sendSellerOrderNotification(seller.email, data));
      })];
    // Bound SMTP concurrency without a new queue or infrastructure dependency.
    for (let index = 0; index < deliveries.length; index += 3) await Promise.all(deliveries.slice(index, index + 3).map(send => send()));
  }
  private async deliver(role: 'BUYER' | 'SELLER', send: () => Promise<void>) {
    try { await send(); this.logger.log({ event: 'order_email_sent', role }); }
    catch { this.logger.warn({ event: 'order_email_failed', role }); }
  }
}
