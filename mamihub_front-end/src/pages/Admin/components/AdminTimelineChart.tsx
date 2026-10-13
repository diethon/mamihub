import { useState } from 'react';
import { AdminEmptyState } from './AdminUi';
import { adminDate } from '../admin.utils';

export function AdminTimelineChart({ items }: { items: { date: string; count: number }[] }) {
  const [active, setActive] = useState<string>(); const maximum = Math.max(1, ...items.map(item => item.count));
  const total = items.reduce((sum, item) => sum + item.count, 0);
  if (!total) return <AdminEmptyState title="Chưa có tin trong khoảng này" description="Chọn khoảng thời gian khác để xem hoạt động." />;
  const few = items.filter(item => item.count > 0).length < 3;
  return <><p className="mt-3 text-sm text-secondary">{total.toLocaleString('vi-VN')} tin trong khoảng đã chọn{few ? ' · Dữ liệu còn ít' : ''}</p><div className="relative mt-6 flex h-48 gap-2"><div aria-hidden="true" className="flex w-6 shrink-0 flex-col justify-between text-right text-xs text-secondary"><span>{maximum}</span><span>{Math.round(maximum / 2)}</span><span>0</span></div><div className="relative flex flex-1 items-end gap-1 border-b border-[var(--admin-border)]">{items.map((item, i) => <div key={item.date} className="group relative flex h-full min-w-0 flex-1 items-end justify-center"><button type="button" aria-label={`${adminDate(item.date)}: ${item.count} tin`} onFocus={() => setActive(item.date)} onBlur={() => setActive(undefined)} onMouseEnter={() => setActive(item.date)} onMouseLeave={() => setActive(undefined)} onClick={() => setActive(item.date)} className="max-w-7 flex-1 rounded-t-sm bg-primary-container/70 outline-none hover:bg-action focus-visible:ring-2 focus-visible:ring-action" style={{ height: item.count ? `${item.count / maximum * 100}%` : '3px' }} />{active === item.date && <span className={`absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-lg bg-slate-800 px-3 py-2 text-xs text-white shadow-sm ${i > items.length / 2 ? 'right-0' : 'left-0'}`}>{adminDate(item.date)} · {item.count} tin</span>}</div>)}</div></div><div className="mt-3 flex justify-between pl-8 text-xs text-secondary">{[items[0], items[Math.floor(items.length / 2)], items.at(-1)].filter(Boolean).map((item, index) => <span key={index}>{adminDate(item?.date)}</span>)}</div></>;
}
