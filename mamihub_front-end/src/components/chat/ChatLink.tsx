import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { MessageCircle } from 'lucide-react';
import { chatApi } from '../../api/chat.api';
import { useDemo } from '../../context/DemoContext';
export function ChatLink() {
  const { user } = useDemo();
  const query = useQuery({ queryKey: ['chat-unread', user?.id], queryFn: chatApi.unread, enabled: Boolean(user), refetchInterval: 60000 });
  const count = query.data?.unreadCount ?? 0;
  return <Link to="/messages" aria-label={`Tin nhắn${count ? `, ${count} chưa đọc` : ''}`} className="relative inline-flex items-center text-primary p-1"><MessageCircle size={22} />{count > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-primary text-on-primary text-[10px] px-1 min-w-4 text-center">{count > 99 ? '99+' : count}</span>}</Link>;
}
