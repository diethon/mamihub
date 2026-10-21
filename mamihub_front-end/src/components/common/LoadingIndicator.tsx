import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

/** Reuse the original 07 artwork, cropping its transparent canvas in the viewport. */
export function LoadingMark({ className, size, ...props }: ComponentProps<'svg'> & { size?: number }) {
  return <svg
    {...props}
    viewBox="300 240 1400 1450"
    width={size}
    height={size}
    aria-hidden="true"
    focusable="false"
    data-loading-mark="mamihub-07"
    className={cn('mamihub-loading-mark size-5 shrink-0', className)}
  >
    <image href="/assets/images/LOGO%20MAMIHUB-07.webp" width="2000" height="2000" />
  </svg>;
}

export function LoadingIndicator({ className, inline = false, label = 'Đang tải' }: { className?: string; inline?: boolean; label?: string }) {
  return <div
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label={label}
    className={cn('flex items-center justify-center text-secondary', inline ? 'inline-flex gap-2 text-sm' : 'min-h-64 flex-col gap-4 py-10 text-center', className)}
  >
    {inline ? <LoadingMark className="size-6" /> : <div className="mamihub-loader-scene" aria-hidden="true">
      <span className="mamihub-loader-halo" />
      <span className="mamihub-loader-orbit mamihub-loader-orbit-outer" />
      <span className="mamihub-loader-orbit mamihub-loader-orbit-inner" />
      <span className="mamihub-loader-spark mamihub-loader-spark-one" />
      <span className="mamihub-loader-spark mamihub-loader-spark-two" />
      <LoadingMark className="mamihub-loader-logo size-20 sm:size-24" />
    </div>}
    <span aria-hidden="true" className={cn('mamihub-loading-caption font-medium', !inline && 'text-base tracking-widest text-action')}>Loading<span className="mamihub-loading-ellipsis"><span>.</span><span>.</span><span>.</span></span></span>
  </div>;
}
