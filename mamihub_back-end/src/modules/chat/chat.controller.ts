import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { ChatService } from './chat.service.js';
import { ChatPageDto, ConversationDto, MessageDto, ReadDto } from './chat.dto.js';
@ApiBearerAuth() @ApiTags('Chat') @Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}
  @Get('unread') unread(@CurrentUser() user: AuthUser) { return this.chat.unread(user.id); }
  @Get('conversations') list(@CurrentUser() user: AuthUser, @Query() query: ChatPageDto) { return this.chat.list(user.id, query); }
  @Post('conversations') create(@CurrentUser() user: AuthUser, @Body() dto: ConversationDto) { return this.chat.create(user.id, dto); }
  @Get('conversations/:id') get(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.chat.get(user.id, id); }
  @Get('conversations/:id/messages') messages(@CurrentUser() user: AuthUser, @Param('id') id: string, @Query() query: ChatPageDto) { return this.chat.messages(user.id, id, query); }
  @Throttle({ default: { limit: 30, ttl: 60000 } }) @Post('conversations/:id/messages') send(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: MessageDto) { return this.chat.send(user.id, id, dto); }
  @Patch('conversations/:id/read') read(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ReadDto) { return this.chat.read(user.id, id, dto); }
}
