import { api, jsonBody } from './client';
import type { User, Product } from '../types';
export interface ChatMessage { id: string; conversationId: string; senderId: string; type: 'TEXT' | 'IMAGE'; content: string; imageUrl: string | null; uploadId: string | null; clientId: string; createdAt: string }
export interface ChatParticipant { user: Pick<User, 'id' | 'name' | 'avatar'>; lastReadAt: string | null }
export interface Conversation { id: string; createdAt: string; lastMessageAt: string; participants: ChatParticipant[]; product: Pick<Product, 'id' | 'name' | 'price' | 'status' | 'listingType'> & { image?: string } | null; lastMessage: ChatMessage | null; unreadCount: number }
export interface CursorPage<T> { items: T[]; nextCursor: string | null }
export interface SendMessage { type: ChatMessage['type']; content?: string; uploadId?: string; clientId: string }
export const chatApi = {
  list: (cursor?: string) => api<CursorPage<Conversation>>(`/chat/conversations?limit=30${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
  conversation: (id: string) => api<Conversation>(`/chat/conversations/${id}`),
  create: (participantId: string, productId?: string) => api<Conversation>('/chat/conversations', jsonBody({ participantId, productId })),
  messages: (id: string, cursor?: string) => api<CursorPage<ChatMessage>>(`/chat/conversations/${id}/messages?limit=30${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
  send: (id: string, message: SendMessage) => api<ChatMessage>(`/chat/conversations/${id}/messages`, jsonBody(message)),
  read: (id: string, messageId?: string) => api(`/chat/conversations/${id}/read`, jsonBody({ messageId }, 'PATCH')),
  unread: () => api<{ unreadCount: number }>('/chat/unread'),
};
