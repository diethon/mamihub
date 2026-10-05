import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Package } from 'lucide-react';

export function EmptyState({ title, description, icon: Icon = Package, children }: { title: string; description: string; icon?: LucideIcon; children?: ReactNode }) {
  return <div role="status" className="rounded-2xl border border-border bg-white px-6 py-10 text-center"><span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-surface-container-low text-primary"><Icon size={30} /></span><h2 className="text-lg font-semibold">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">{description}</p>{children && <div className="mt-5">{children}</div>}</div>;
}
