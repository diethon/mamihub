import { cn } from '../../lib/utils';
import { LoadingIndicator } from './LoadingIndicator';

export type ScreenKind = 'marketplace' | 'auth' | 'account';

export function PageLoading({ kind = 'marketplace' }: { kind?: ScreenKind }) {
  return <main aria-busy="true" data-testid="page-loading" className={cn('w-full min-h-[70vh] px-6 pb-12', kind === 'marketplace' ? 'pt-40 sm:pt-36' : kind === 'auth' ? 'pt-28' : 'pt-8')}>
    <LoadingIndicator className="min-h-[45vh]" label="Đang tải giao diện MamiHub" />
  </main>;
}
