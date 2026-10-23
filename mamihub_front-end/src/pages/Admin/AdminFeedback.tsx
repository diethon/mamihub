import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { api } from '../../api/client';
import type { Page } from '../../api/marketplace.api';
import { Button } from '../../components/ui/button';
import { AdminDataTable, AdminEmptyState, AdminError, AdminLoading, AdminPageHeader, AdminPagination } from './components/AdminUi';
import { adminTime } from './admin.utils';

interface FeedbackItem {
  id: string;
  email: string;
  name: string | null;
  role: string | null;
  category: string | null;
  rating: number | null;
  feedback: string;
  createdAt: string;
}

export function AdminFeedback() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['admin', 'feedback', page],
    queryFn: () => api<Page<FeedbackItem>>(`/admin/feedback?page=${page}&limit=20`),
  });
  return <>
    <AdminPageHeader title="Góp ý từ người dùng" description="Phản hồi gửi từ landing page MamiHub, hiển thị mới nhất trước.">
      <Button variant="outline" disabled={query.isFetching} onClick={() => { void query.refetch(); }}><RefreshCw aria-hidden="true" />Làm mới</Button>
    </AdminPageHeader>
    {query.isPending ? <AdminLoading /> : query.isError ? <AdminError retry={() => { void query.refetch(); }} /> : !query.data.items.length ? <AdminEmptyState title="Chưa có góp ý" description="Phản hồi mới sẽ xuất hiện tại đây khi người dùng gửi góp ý." /> : <>
      <AdminDataTable headers={['Thời gian', 'Người gửi', 'Chủ đề', 'Đánh giá', 'Nội dung']}>
        {query.data.items.map(item => <tr key={item.id}>
          <td className="whitespace-nowrap">{adminTime(item.createdAt)}</td>
          <td><p className="font-medium">{item.name || 'Không cung cấp tên'}</p><p className="break-all text-secondary">{item.email}</p>{item.role && <p className="text-secondary">{item.role}</p>}</td>
          <td>{item.category || '—'}</td>
          <td className="whitespace-nowrap">{item.rating === null ? '—' : `${item.rating}/5 sao`}</td>
          <td className="min-w-64 max-w-xl whitespace-pre-wrap break-words">{item.feedback}</td>
        </tr>)}
      </AdminDataTable>
      <AdminPagination page={page} total={query.data.total} onPage={setPage} />
    </>}
  </>;
}
