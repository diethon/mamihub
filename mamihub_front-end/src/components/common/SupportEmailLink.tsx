import * as React from 'react';
import { Mail } from 'lucide-react';
import { Button } from '../ui/button';
import { supportEmail, supportMailto } from '../../lib/supportEmail';

type Props = { email: unknown; compact?: boolean } & Pick<React.ComponentProps<'a'>, 'className'>;

export function SupportEmailLink({ email: configuredEmail, compact = false, className }: Props) {
  const email = supportEmail(configuredEmail);
  if (!email) return null;
  const href = supportMailto(email);
  if (compact) return <a href={href} className={className}>Gửi email hỗ trợ<span className="ml-1 break-all">({email})</span></a>;
  return <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
    <span className="max-w-full break-all text-sm text-secondary">{email}</span>
    <Button asChild><a href={href}><Mail size={18} aria-hidden="true" />Gửi email hỗ trợ</a></Button>
  </div>;
}
