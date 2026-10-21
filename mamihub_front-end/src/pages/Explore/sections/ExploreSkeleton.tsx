import { PageLoading } from '../../../components/common/PageLoading';
import { LoadingIndicator } from '../../../components/common/LoadingIndicator';

export function ExploreLoading() { return <PageLoading />; }
export function ExploreSkeleton() { return <LoadingIndicator className="min-h-80" label="Đang tải sản phẩm" />; }
