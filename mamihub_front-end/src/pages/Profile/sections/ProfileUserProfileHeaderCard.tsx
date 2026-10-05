import { Share2, MapPin } from 'lucide-react';
import type { User } from '../../../types';
import { formatMonthYear } from '../../../utils/formatDate';
import { Button } from '../../../components/ui/button';

export function ProfileUserProfileHeaderCard({ person, activeListingCount }: { person: User; activeListingCount: number }) {
  return <section className="rounded-3xl border border-secondary-container bg-surface-container-low p-6 md:p-8"><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-display text-4xl font-bold text-primary">{person.avatar ? <img src={person.avatar} alt={person.name} className="size-full object-cover" /> : person.name.charAt(0)}</div><div className="min-w-0 flex-1 space-y-2"><h1 className="font-display text-3xl font-bold">{person.name}</h1>{person.location && <p className="flex items-center gap-2 text-sm text-secondary"><MapPin size={16} />{person.location}</p>}<p className="text-sm text-secondary">Tham gia {formatMonthYear(person.joinedAt)} · {activeListingCount} tin đang hiển thị</p></div><Button variant="outline" className="rounded-xl" data-demo-action="share" data-demo-id={`${window.location.origin}/profile?seller=${person.id}`}><Share2 size={16} />Chia sẻ hồ sơ</Button></div></section>;
}