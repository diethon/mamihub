import { createContext, useContext } from 'react';
import type { Socket } from 'socket.io-client';
export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'offline';
export const ChatContext = createContext<{ socket?: Socket; connection: ConnectionState }>({ connection: 'offline' });
export const useChat = () => useContext(ChatContext);
