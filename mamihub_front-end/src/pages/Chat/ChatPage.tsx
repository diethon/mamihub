import { LoadingIndicator } from '../../components/common/LoadingIndicator';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, Send, Search, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { chatApi, type SendMessage } from '../../api/chat.api';
import { marketplace } from '../../api/marketplace.api';
import { useDemo } from '../../context/DemoContext';
import { useChat } from '../../context/ChatContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatCurrency } from '../../utils/formatCurrency';

interface Pending { conversationId: string; request: SendMessage; status: 'sending' | 'failed'; imageUrl?: string }
export function ChatPage() {
  const { id } = useParams();
  const { user } = useDemo();
  const { socket, connection } = useChat();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState<Pending[]>([]);
  const [uploading, setUploading] = useState(false);
  const [typing, setTyping] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const typingAt = useRef(0);
  const list = useInfiniteQuery({ queryKey: ['conversations', user?.id], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam }) => chatApi.list(pageParam), getNextPageParam: page => page.nextCursor ?? undefined });
  const conversation = useQuery({ queryKey: ['conversation', id], queryFn: () => chatApi.conversation(id ?? ''), enabled: Boolean(id), retry: false });
  const history = useInfiniteQuery({ queryKey: ['chat-messages', id], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam }) => chatApi.messages(id ?? '', pageParam), getNextPageParam: page => page.nextCursor ?? undefined, enabled: Boolean(id), retry: false });
  const messages = [...new Map((history.data?.pages.flatMap(page => page.items) ?? []).map(message => [message.id, message])).values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const latestId = messages.at(-1)?.id;
  const peer = conversation.data?.participants.find(p => p.user.id !== user?.id);
  useEffect(() => {
    if (!id || !latestId) return;
    const read = () => { if (document.visibilityState === 'visible') void chatApi.read(id, latestId).then(() => { void queryClient.invalidateQueries({ queryKey: ['chat-unread'] }); }).catch(() => {}); };
    read(); bottom.current?.scrollIntoView({ block: 'nearest' });
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [id, latestId, queryClient]);
  useEffect(() => {
    if (!socket || !id) return;
    let expiry: ReturnType<typeof setTimeout>;
    const receive = (event: { conversationId: string; active: boolean }) => { if (event.conversationId !== id) return; setTyping(event.active); clearTimeout(expiry); expiry = setTimeout(() => setTyping(false), 3500); };
    socket.on('typing', receive);
    return () => { socket.off('typing', receive); clearTimeout(expiry); };
  }, [socket, id]);
  async function send(item: Pending) {
    setPending(current => [...current.filter(p => p.request.clientId !== item.request.clientId), { ...item, status: 'sending' }]);
    try {
      await chatApi.send(item.conversationId, item.request);
      await queryClient.invalidateQueries({ queryKey: ['chat-messages', item.conversationId] });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setPending(current => current.filter(p => p.request.clientId !== item.request.clientId));
    } catch (e) { setPending(current => current.map(p => p.request.clientId === item.request.clientId ? { ...p, status: 'failed' } : p)); toast.error(e instanceof Error ? e.message : 'Gửi tin thất bại.'); }
  }
  const statusLabel = { connecting: 'Đang kết nối...', connected: 'Đã kết nối', reconnecting: 'Đang kết nối lại...', offline: 'Mất kết nối realtime; tin nhắn vẫn được lưu qua API' }[connection];
  return <main className="pt-32 pb-6 px-4 md:px-6 max-w-[1320px] mx-auto">
    <h1 className="font-display text-3xl font-bold mb-4">Tin nhắn</h1>
    <div className="grid md:grid-cols-[300px_minmax(0,1fr)] h-[calc(100dvh-15rem)] md:h-[calc(100dvh-13rem)] min-h-[360px] rounded-2xl bg-surface-container-lowest border border-border overflow-hidden shadow-sm">
      <aside className={`${id ? 'hidden md:flex' : 'flex'} min-w-0 flex-col border-r border-border overflow-y-auto`} aria-label="Danh sách cuộc trò chuyện">
        <div className="sticky top-0 z-10 border-b border-border bg-white p-4"><label className="relative block"><Search size={17} className="absolute left-3 top-3 text-secondary" /><Input aria-label="Tìm trong cuộc trò chuyện đã tải" placeholder="Tìm cuộc trò chuyện..." value={search} onChange={event => setSearch(event.target.value)} className="h-10 rounded-xl bg-surface-container-low pl-9" /></label></div>
        {list.isPending && <LoadingIndicator inline label="Đang tải cuộc trò chuyện..." className="p-4" />}
        {list.isError && <div role="alert" className="p-4">{list.error.message}<Button variant="outline" onClick={() => { void list.refetch(); }}>Thử lại</Button></div>}
        {list.data?.pages.flatMap(page => page.items).filter(row => [row.participants.find(p => p.user.id !== user?.id)?.user.name, row.product?.name, row.lastMessage?.content].some(value => value?.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')))).map(row => { const person = row.participants.find(p => p.user.id !== user?.id)?.user; return <Link key={row.id} to={`/messages/${row.id}`} aria-current={id === row.id ? 'page' : undefined} className={`flex gap-3 p-4 border-b border-border min-w-0 ${id === row.id ? 'bg-surface-container-low border-l-2 border-l-primary' : 'hover:bg-surface-container-low'}`}>
          {person?.avatar ? <img src={person.avatar} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" /> : <span className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center shrink-0">{person?.name.charAt(0)}</span>}
          <span className="min-w-0 flex-1"><strong className="block truncate">{person?.name}</strong><span className="block text-sm truncate">{row.lastMessage?.type === 'IMAGE' ? 'Hình ảnh' : row.lastMessage?.content || 'Bắt đầu trò chuyện'}</span>{row.product && <span className="block text-xs text-secondary truncate">{row.product.name}</span>}<time className="text-xs text-secondary">{new Date(row.lastMessageAt).toLocaleString('vi-VN')}</time></span>{row.unreadCount > 0 && <span className="rounded-full bg-primary text-on-primary text-xs px-2 h-5">{row.unreadCount}</span>}
        </Link>; })}
        {list.data?.pages[0]?.items.length === 0 && <div className="p-5 space-y-3"><p>Chưa có cuộc trò chuyện</p><p className="text-sm text-secondary">Hãy nhắn tin với người bán từ trang sản phẩm.</p><Link to="/products" className="text-primary underline">Khám phá sản phẩm</Link></div>}
        {list.hasNextPage && <Button variant="ghost" disabled={list.isFetchingNextPage} onClick={() => { void list.fetchNextPage(); }}>Xem thêm cuộc trò chuyện</Button>}
      </aside>
      <section className={`${id ? 'flex' : 'hidden md:flex'} min-w-0 min-h-0 flex-col`} aria-label="Nội dung cuộc trò chuyện">
        {!id ? <div className="m-auto max-w-sm p-6 text-center"><span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-surface-container-low text-primary"><MessageCircle size={30} /></span><h2 className="font-display text-2xl font-bold">Cùng nhau trò chuyện</h2><p className="mt-3 text-sm leading-relaxed text-secondary">Chọn cuộc trò chuyện hoặc nhắn người bán từ trang sản phẩm.</p><Button asChild variant="outline" className="mt-5 rounded-xl"><Link to="/products">Khám phá sản phẩm</Link></Button></div> : <>
          <header className="p-4 border-b border-border space-y-3 shrink-0"><div className="flex items-center gap-3"><Link to="/messages" aria-label="Quay lại danh sách" className="md:hidden"><ArrowLeft size={20} /></Link><span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-semibold text-primary">{peer?.user.avatar ? <img src={peer.user.avatar} alt="" className="size-full object-cover" /> : peer?.user.name.charAt(0)}</span><strong className="min-w-0 truncate">{peer?.user.name ?? 'Cuộc trò chuyện'}</strong></div><p className="text-xs text-secondary" role="status">{statusLabel}</p>
            {conversation.isError && <p role="alert">{conversation.error.message} <Button variant="link" onClick={() => { void conversation.refetch(); }}>Thử lại</Button></p>}
            {conversation.data?.product && <Link to={`/products/${conversation.data.product.id}`} className="flex gap-3 items-center min-w-0 rounded-xl border border-border bg-surface-container-low p-3 text-sm">{conversation.data.product.image && <img className="w-10 h-10 rounded-lg object-cover" src={conversation.data.product.image} alt="" />}<span className="min-w-0"><span className="block truncate">{conversation.data.product.name}</span><span className="text-primary">{conversation.data.product.listingType === 'FREE_EXCHANGE' ? 'FREE · 0đ' : formatCurrency(conversation.data.product.price)} · {conversation.data.product.status}</span></span></Link>}
          </header>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0" aria-label="Lịch sử tin nhắn">
            {history.isPending && <LoadingIndicator inline label="Đang tải tin nhắn..." />}
            {history.isError && <p role="alert">{history.error.message} <Button variant="outline" onClick={() => { void history.refetch(); }}>Thử lại</Button></p>}
            {history.hasNextPage && <Button variant="ghost" disabled={history.isFetchingNextPage} onClick={() => { void history.fetchNextPage(); }}>Tin nhắn trước đó</Button>}
            {history.isSuccess && !messages.length && <p className="text-sm text-secondary">Gửi lời chào để bắt đầu trò chuyện.</p>}
            {messages.map(message => <article key={message.id} className={`max-w-[85%] w-fit rounded-2xl p-3 ${message.senderId === user?.id ? 'ml-auto bg-secondary-container' : 'bg-surface-container-low'}`}>
              {message.imageUrl && <a href={message.imageUrl} target="_blank" rel="noreferrer"><img src={message.imageUrl} alt="Ảnh trong tin nhắn" className="max-h-64 max-w-full rounded-lg" /></a>}<p className="text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.content}</p><time className="text-xs text-secondary">{new Date(message.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</time>{message.senderId === user?.id && <span className="ml-2 text-xs text-secondary">{peer?.lastReadAt && peer.lastReadAt >= message.createdAt ? 'Đã đọc' : 'Đã gửi'}</span>}
            </article>)}
            {pending.filter(p => p.conversationId === id && !messages.some(m => m.clientId === p.request.clientId)).map(item => <article key={item.request.clientId} className="ml-auto max-w-[85%] rounded-2xl p-3 bg-secondary-container opacity-70"><p className="break-words text-sm">{item.request.type === 'IMAGE' ? 'Hình ảnh' : item.request.content}</p><span className="text-xs">{item.status === 'sending' ? 'Đang gửi...' : 'Gửi thất bại'}</span>{item.status === 'failed' && <Button variant="link" size="sm" onClick={() => { void send(item); }}>Gửi lại</Button>}</article>)}
            {typing && <p role="status" className="text-xs text-secondary">{peer?.user.name} đang nhập...</p>}<div ref={bottom} />
          </div>
          <form className="p-3 border-t border-border flex items-end gap-2 shrink-0" onSubmit={event => { event.preventDefault(); if (!text.trim()) return; const request: SendMessage = { type: 'TEXT', content: text.trim(), clientId: crypto.randomUUID() }; setText(''); socket?.emit('typing', { conversationId: id, active: false }); void send({ conversationId: id, request, status: 'sending' }); }}>
            <div className="text-primary" aria-label="Gửi ảnh"><Button type="button" variant="ghost" size="icon" aria-label="Gửi ảnh" disabled={uploading || !conversation.data} onClick={() => imageInput.current?.click()}><ImagePlus size={22} /></Button><input ref={imageInput} aria-label="Chọn ảnh gửi" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || !conversation.data} onChange={async event => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; if (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Chọn ảnh JPG, PNG, WebP tối đa 5MB.'); return; } setUploading(true); try { const uploaded = (await marketplace.upload([file]))[0]; if (uploaded) await send({ conversationId: id, status: 'sending', request: { type: 'IMAGE', uploadId: uploaded.id, clientId: crypto.randomUUID() } }); } catch (e) { toast.error(e instanceof Error ? e.message : 'Tải ảnh thất bại.'); } finally { setUploading(false); } }} /></div>
            <textarea aria-label="Nội dung tin nhắn" placeholder="Nhắn với người bán..." maxLength={4000} rows={2} value={text} disabled={!conversation.data} className="resize-none min-w-0 flex-1 rounded-xl border border-border p-2 text-sm focus:outline-primary" onChange={event => { setText(event.target.value); if (Date.now() - typingAt.current > 1000) { typingAt.current = Date.now(); socket?.emit('typing', { conversationId: id, active: true }); } }} />
            <Button type="submit" size="icon" aria-label="Gửi tin nhắn" disabled={!text.trim() || !conversation.data}><Send size={18} /></Button>
          </form>{uploading && <LoadingIndicator inline label="Đang tải ảnh..." className="text-xs px-3 pb-2" />}
        </>}
      </section>
    </div>
  </main>;
}
