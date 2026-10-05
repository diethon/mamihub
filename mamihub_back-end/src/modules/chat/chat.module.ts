import { Module } from '@nestjs/common';
import { SessionVerifier } from '../../common/auth.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatGateway } from './chat.gateway.js';
import { ChatEvents } from './chat.events.js';
@Module({ controllers: [ChatController], providers: [SessionVerifier, ChatService, ChatGateway, ChatEvents] })
export class ChatModule {}
