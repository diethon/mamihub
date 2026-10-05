import { Skeleton } from '../../../components/ui/skeleton';
import '../ExplorePage.css';

export function ExploreLoading() {
  return <main className="explore-page w-full bg-surface pt-28 font-sans" aria-busy="true" data-testid="page-loading">
    <p role="status" className="sr-only">Đang tải sản phẩm...</p>
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 md:px-6 md:pt-8 lg:px-8" aria-hidden="true">
      <Skeleton className="mb-4 h-4 w-32" /><Skeleton className="h-9 w-64" /><Skeleton className="mb-8 mt-3 h-4 w-56" />
      <div className="explore-layout"><div className="explore-sidebar space-y-6 rounded-[20px] border border-border/60 p-5"><Skeleton className="h-5 w-28" />{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-24 w-full" />)}</div><div><Skeleton className="mb-5 h-14 rounded-2xl" /><ExploreSkeleton /></div></div>
    </div>
  </main>;
}

export function ExploreSkeleton() {
  return <div className="explore-grid" aria-hidden="true">
    {Array.from({ length: 9 }, (_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-border/60 bg-surface">
      <Skeleton className="aspect-square rounded-none" />
      <div className="space-y-3 p-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-6 w-1/2" /><Skeleton className="h-5 w-1/3 rounded-full" /><div className="flex items-center gap-2 pt-2"><Skeleton className="size-6 rounded-full" /><Skeleton className="h-4 w-2/3" /></div></div>
    </div>)}
  </div>;
}
