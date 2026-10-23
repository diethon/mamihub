import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, accessToken } from '../api/client';
import { createChatSocket } from '../services/chatSocket';
import { ChatContext, type ConnectionState } from './ChatContext';
import { useDemo } from './DemoContext';
import { useLocation } from 'react-router';
export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useDemo();
  const { pathname } = useLocation();
  const userId = pathname === '/admin' || pathname.startsWith('/admin/') ? undefined : user?.id;
  const queryClient = useQueryClient();
  const [socket] = useState(createChatSocket);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    let renewing = false;
    const invalidate = () => { for (const key of ['conversations', 'chat-messages', 'conversation', 'chat-unread']) void queryClient.invalidateQueries({ queryKey: [key] }); };
    const connect = () => { setConnection('connected'); invalidate(); };
    const disconnect = () => setConnection(navigator.onLine ? 'reconnecting' : 'offline');
    const renew = () => { if (!alive || renewing) return; renewing = true; const old = accessToken(); void api('/users/me').then(() => { if (alive && accessToken() && accessToken() !== old) socket.connect(); }).catch(() => setConnection('offline')).finally(() => { renewing = false; }); };
    const session = () => { socket.disconnect(); if (accessToken()) socket.connect(); else setConnection('offline'); };
    socket.on('connect', connect); socket.on('disconnect', disconnect); socket.on('connect_error', renew); socket.on('session.invalid', renew);
    socket.on('message.new', invalidate); socket.on('conversation.read', invalidate);
    socket.io.on('reconnect_attempt', disconnect);
    window.addEventListener('mamihub-session', session); window.addEventListener('online', session); window.addEventListener('offline', disconnect);
    socket.connect();
    return () => { alive = false; socket.off('connect', connect); socket.off('disconnect', disconnect); socket.off('connect_error', renew); socket.off('session.invalid', renew); socket.off('message.new', invalidate); socket.off('conversation.read', invalidate); socket.io.off('reconnect_attempt', disconnect); window.removeEventListener('mamihub-session', session); window.removeEventListener('online', session); window.removeEventListener('offline', disconnect); socket.disconnect(); };
  }, [userId, socket, queryClient]);
  return <ChatContext.Provider value={{ socket: user ? socket : undefined, connection: user ? connection : 'offline' }}>{children}</ChatContext.Provider>;
}
