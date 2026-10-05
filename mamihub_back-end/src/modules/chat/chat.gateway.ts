import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { OnGatewayInit, OnGatewayConnection } from '@nestjs/websockets';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import type { OnModuleDestroy } from '@nestjs/common';
import { Namespace, Socket } from 'socket.io';
import { SessionVerifier, Public } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { ChatService } from './chat.service.js';
import { ChatEvents } from './chat.events.js';
type ChatSocket = Socket & { data: { token?: string; user?: AuthUser; typingAt?: number } };
interface Delivery { users: string[]; event: string; payload: unknown }

@WebSocketGateway({ namespace: '/chat', transports: ['websocket'], maxHttpBufferSize: 8192 })
// HTTP guards cannot extract a request from socket events. Authentication and
// typing throttling are enforced explicitly for the connection and each event.
@Public() @SkipThrottle()
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  @WebSocketServer() server!: Namespace;
  private timer?: ReturnType<typeof setInterval>;
  private readonly deliver = (delivery: Delivery) => { void this.delivery(delivery); };
  constructor(private readonly verifier: SessionVerifier, private readonly config: ConfigService, private readonly chat: ChatService, private readonly events: ChatEvents) {}
  afterInit(server: Namespace) {
    server.use((socket: ChatSocket, next) => {
      void (async () => {
        const origin = socket.handshake.headers.origin;
        if (origin && origin !== this.config.get<string>('FRONTEND_URL')) throw new Error('Origin denied');
        const token: unknown = socket.handshake.auth?.token;
        if (typeof token !== 'string' || token.length > 8192) throw new Error('Authentication required');
        socket.data.user = await this.verifier.verify(token); socket.data.token = token;
      })().then(() => next(), () => next(new Error('Authentication required')));
    });
    this.events.emitter.on('delivery', this.deliver);
    this.timer = setInterval(() => { for (const socket of server.sockets.values()) void this.valid(socket); }, 30000);
    this.timer.unref();
  }
  async handleConnection(socket: ChatSocket) { if (socket.data.user) await socket.join(`user:${socket.data.user.id}`); else socket.disconnect(true); }
  private async valid(socket: ChatSocket) {
    try { const user = await this.verifier.verify(socket.data.token ?? ''); if (user.id !== socket.data.user?.id) throw new Error(); return user; }
    catch { socket.emit('session.invalid'); socket.disconnect(true); return undefined; }
  }
  private async delivery({ users, event, payload }: Delivery) {
    if (!this.server) return;
    await Promise.all([...this.server.sockets.values()].filter(socket => users.includes(socket.data.user?.id ?? '')).map(async socket => { if (await this.valid(socket)) socket.emit(event, payload); }));
  }
  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() socket: ChatSocket, @MessageBody() body: unknown) {
    const user = await this.valid(socket);
    if (!user) return { ok: false };
    if (!body || typeof body !== 'object' || !('conversationId' in body) || typeof body.conversationId !== 'string' || body.conversationId.length > 100 || !('active' in body) || typeof body.active !== 'boolean') return { ok: false };
    if (Date.now() - (socket.data.typingAt ?? 0) < 800) return { ok: false };
    socket.data.typingAt = Date.now();
    try {
      await this.chat.member(user.id, body.conversationId);
      const conversation = await this.chat.get(user.id, body.conversationId);
      await this.delivery({ users: conversation.participants.map(p => p.user.id).filter(id => id !== user.id), event: 'typing', payload: { conversationId: conversation.id, userId: user.id, active: body.active } });
      return { ok: true };
    } catch { return { ok: false }; }
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); this.events.emitter.off('delivery', this.deliver); }
}
