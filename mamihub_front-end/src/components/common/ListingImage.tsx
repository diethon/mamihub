import { useState, type ComponentProps } from 'react';
import { ImageOff } from 'lucide-react';

/** The failed URL is remembered so another URL can render without an effect. */
export function ListingImage({ src, alt, className, ...props }: ComponentProps<'img'>) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return <span role="img" aria-label={alt || 'Chưa có ảnh'} className={`inline-flex items-center justify-center bg-surface-container-low text-secondary ${className ?? ''}`}><ImageOff className="size-8" aria-hidden="true" /></span>;
  return <img {...props} src={src} alt={alt ?? ''} className={className} onError={() => setFailed(src)} />;
}
