import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

export function InformationPage({ label, title, description, children }: {
  label: string; title: string; description: string; children: ReactNode;
}) {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [pathname, hash]);
  return <main className="bg-surface-container-low px-4 pb-16 pt-28 md:px-6">
    <div className="mx-auto max-w-6xl space-y-8 py-6 md:space-y-10 md:py-8">
      <header className="rounded-3xl border border-secondary-container bg-surface p-6 md:p-10">
        <p className="mb-3 text-sm font-semibold text-primary">{label}</p>
        <h1 className="font-display text-3xl font-bold leading-tight text-on-surface md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-secondary">{description}</p>
        <nav aria-label="Thông tin MamiHub" className="mt-6 flex flex-wrap gap-2">
          {[['/about', 'Giới thiệu'], ['/help', 'Hướng dẫn sử dụng'], ['/faq', 'Câu hỏi thường gặp']].map(([to, text]) => <Link
            key={to} to={to} aria-current={pathname === to ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${pathname === to ? 'border-primary bg-secondary-container text-on-surface' : 'border-border bg-white text-secondary hover:border-primary hover:text-primary'}`}
          >{text}</Link>)}
        </nav>
      </header>
      {children}
    </div>
  </main>;
}
