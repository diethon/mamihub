import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { userView } from '../../common/serializers.js';
import { ChatEvents } from './chat.events.js';
import type { ChatPageDto, ConversationDto, MessageDto, ReadDto } from './chat.dto.js';

const include = { participants: { include: { user: true } }, product: { include: { images: { orderBy: { sortOrder: 'asc' as const }, take: 1 } } }, messages: { orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }], take: 1 } };
type Conversation = Prisma.ConversationGetPayload<{ include: typeof include }>;
@Injectable()
export class ChatService {
  constructor(private readonly db: PrismaService, private readonly events: ChatEvents) {}
  async member(userId: string, id: string) {
    const member = await this.db.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId: id, userId } } });
    if (!member) throw new NotFoundException('Conversation not found');
    return member;
  }
  private async view(row: Conversation, userId: string) {
    const member = row.participants.find(p => p.userId === userId);
    const unreadCount = await this.db.chatMessage.count({ where: { conversationId: row.id, senderId: { not: userId }, ...(member?.lastReadAt ? { createdAt: { gt: member.lastReadAt } } : {}) } });
    return { id: row.id, createdAt: row.createdAt, lastMessageAt: row.lastMessageAt, participants: row.participants.map(p => ({ user: userView(p.user), lastReadAt: p.lastReadAt })), product: row.product ? { id: row.product.id, name: row.product.name, price: row.product.price, listingType: row.product.listingType, status: row.product.status, image: row.product.images[0]?.url } : null, lastMessage: row.messages[0] ?? null, unreadCount };
  }
  async create(userId: string, dto: ConversationDto) {
    if (!dto.participantId || dto.participantId === userId) throw new BadRequestException('Không thể chat với chính mình.');
    const peer = await this.db.user.findFirst({ where: { id: dto.participantId, suspendedAt: null } });
    if (!peer) throw new NotFoundException('User unavailable');
    if (dto.productId) {
      const product = await this.db.listing.findFirst({ where: { id: dto.productId, sellerId: dto.participantId, deletedAt: null, status: { in: ['ACTIVE', 'SOLD'] }, category: { hidden: false } } });
      if (!product) throw new NotFoundException('Product unavailable');
    }
    const key = JSON.stringify([[userId, dto.participantId].sort(), dto.productId ?? null]);
    let row: Conversation;
    try { row = await this.db.conversation.upsert({ where: { key }, update: {}, create: { key, productId: dto.productId, participants: { create: [{ userId }, { userId: dto.participantId }] } }, include }); }
    catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
      row = await this.db.conversation.findUniqueOrThrow({ where: {key}, include });
    }
    return this.view(row, userId);
  }
  async get(userId: string, id: string) { await this.member(userId, id); return this.view(await this.db.conversation.findUniqueOrThrow({ where: { id }, include }), userId); }
  async list(userId: string, query: ChatPageDto) {
    const anchor = query.cursor ? await this.db.conversation.findFirst({ where: { id: query.cursor, participants: { some: { userId } } } }) : null;
    if (query.cursor && !anchor) throw new BadRequestException('Invalid cursor');
    const rows = await this.db.conversation.findMany({ where: { participants: { some: { userId } }, ...(anchor ? { OR: [{ lastMessageAt: { lt: anchor.lastMessageAt } }, { lastMessageAt: anchor.lastMessageAt, id: { lt: anchor.id } }] } : {}) }, include, orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }], take: query.limit + 1 });
    const page = rows.slice(0, query.limit);
    return { items: await Promise.all(page.map(row => this.view(row, userId))), nextCursor: rows.length > query.limit ? page.at(-1)?.id : null };
  }
  async unread(userId: string) {
    const members = await this.db.conversationParticipant.findMany({ where: { userId } });
    const counts = await Promise.all(members.map(m => this.db.chatMessage.count({ where: { conversationId: m.conversationId, senderId: { not: userId }, ...(m.lastReadAt ? { createdAt: { gt: m.lastReadAt } } : {}) } })));
    return { unreadCount: counts.reduce((a, b) => a + b, 0) };
  }
  async messages(userId: string, id: string, query: ChatPageDto) {
    await this.member(userId, id);
    const anchor = query.cursor ? await this.db.chatMessage.findFirst({ where: { id: query.cursor, conversationId: id } }) : null;
    if (query.cursor && !anchor) throw new BadRequestException('Invalid cursor');
    const rows = await this.db.chatMessage.findMany({ where: { conversationId: id, ...(anchor ? { OR: [{ createdAt: { lt: anchor.createdAt } }, { createdAt: anchor.createdAt, id: { lt: anchor.id } }] } : {}) }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: query.limit + 1 });
    return { items: rows.slice(0, query.limit), nextCursor: rows.length > query.limit ? rows[query.limit - 1]?.id : null };
  }
  async send(userId: string, id: string, dto: MessageDto) {
    await this.member(userId, id);
    const content = dto.content?.trim() ?? '';
    if (dto.type === 'TEXT' && (!content || dto.uploadId)) throw new BadRequestException('Tin nhắn văn bản cần nội dung và không đính kèm ảnh.');
    if (dto.type === 'IMAGE' && !dto.uploadId) throw new BadRequestException('Image upload required');
    const message = await this.db.$transaction(async tx => {
      // Lock serializes timestamps/read watermark and prevents out-of-order lastMessageAt.
      await tx.$queryRaw`SELECT id FROM "Conversation" WHERE id=${id} FOR UPDATE`;
      const participants = await tx.conversationParticipant.findMany({ where: { conversationId: id }, include: { user: true } });
      if (!participants.some(p => p.userId === userId)) throw new NotFoundException('Conversation not found');
      if (participants.some(p => p.user.suspendedAt)) throw new ConflictException('Participant unavailable');
      const previous = await tx.chatMessage.findUnique({ where: { senderId_clientId: { senderId: userId, clientId: dto.clientId } } });
      if (previous) { if (previous.conversationId !== id || previous.type !== dto.type || previous.content !== content || previous.uploadId !== (dto.uploadId ?? null)) throw new ConflictException('Message retry differs from original'); return previous; }
      const upload = dto.uploadId ? await tx.upload.findFirst({ where: { id: dto.uploadId, ownerId: userId } }) : null;
      if (dto.type === 'IMAGE' && !upload) throw new BadRequestException('Image must belong to current user');
      const conversation = await tx.conversation.findUniqueOrThrow({ where: { id } });
      const createdAt = new Date(Math.max(Date.now(), conversation.lastMessageAt.getTime() + 1));
      const saved = await tx.chatMessage.create({ data: { conversationId: id, senderId: userId, type: dto.type, content, uploadId: upload?.id, imageUrl: upload?.url, clientId: dto.clientId, createdAt } });
      await tx.conversation.update({ where: { id }, data: { lastMessageAt: createdAt } });
      return saved;
    });
    const peers = await this.db.conversationParticipant.findMany({ where: { conversationId: id }, select: { userId: true } });
    this.events.publish(peers.map(p => p.userId), 'message.new', message);
    return message;
  }
  async read(userId: string, id: string, dto: ReadDto) {
    await this.member(userId, id);
    const lastReadAt = await this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Conversation" WHERE id=${id} FOR UPDATE`;
      const message = await tx.chatMessage.findFirst({ where: { conversationId: id, ...(dto.messageId ? { id: dto.messageId } : {}) }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
      if (dto.messageId && !message) throw new BadRequestException('Invalid read message');
      const member = await tx.conversationParticipant.findUniqueOrThrow({ where: { conversationId_userId: { conversationId: id, userId } } });
      const at = message?.createdAt ?? member.lastReadAt;
      if (at && (!member.lastReadAt || at > member.lastReadAt)) await tx.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId } }, data: { lastReadAt: at } });
      return member.lastReadAt && at && member.lastReadAt > at ? member.lastReadAt : at;
    });
    const peers = await this.db.conversationParticipant.findMany({ where: { conversationId: id } });
    const payload = { conversationId: id, userId, lastReadAt };
    this.events.publish(peers.map(p => p.userId), 'conversation.read', payload);
    return payload;
  }
}
