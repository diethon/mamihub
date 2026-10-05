export interface MessageAttachment {
  image: string;
  alt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  sentAt: string;
  readAt?: string;
  attachments?: MessageAttachment[];
  offeredPrice?: number;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  productId: string;
  updatedAt: string;
  unreadCount: number;
  messageIds: string[];
}
