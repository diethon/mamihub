import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '../../api/client';

export function useAdminAction(onSuccess?: () => void, successMessage = 'Đã cập nhật thành công.') {
  const client = useQueryClient();
  return useMutation({ mutationFn: (operation: () => Promise<unknown>) => operation(),
    onSuccess: async () => { await Promise.all(['admin', 'products', 'categories'].map(key => client.invalidateQueries({ queryKey: [key] }))); toast.success(successMessage); onSuccess?.(); },
    onError: error => { const safe = error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message.length <= 400 && /[à-ỹđĐ]/u.test(error.message) && !/stack|prisma|token|secret|password/i.test(error.message); toast.error(safe ? error.message : error instanceof ApiError && error.status === 409 ? 'Dữ liệu trùng lặp hoặc trạng thái vừa thay đổi. Vui lòng kiểm tra lại.' : 'Không thể cập nhật. Vui lòng kiểm tra dữ liệu hoặc thử lại.'); },
  });
}
