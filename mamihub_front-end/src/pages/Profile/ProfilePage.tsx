import { Link, useLocation, useSearchParams } from 'react-router';
import { useDemo } from '../../context/DemoContext';
import { ProfileShell } from '../../components/profile/ProfileShell';
import { ProfileOverview } from '../../components/profile/ProfileOverview';
import { AccountSecurity } from '../../components/profile/AccountSecurity';
import { PurchasedOrders } from '../../components/profile/PurchasedOrders';
import { FavoriteProducts } from '../../components/profile/FavoriteProducts';
import { SavedAddresses } from '../../components/address/SavedAddresses';
import { ReportButton } from '../../components/common/ReportButton';
import { ProfileListings } from './sections/ProfileListings';
import { SellerOrders } from './sections/SellerOrders';
import { ProfileUserProfileHeaderCard } from './sections/ProfileUserProfileHeaderCard';
import { toSearchProductCard } from '../../lib/productViews';
import { getCardContext } from '../../lib/runtimeCardContext';

export function ProfilePage() {
  const { state, user, account, catalog } = useDemo();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const sellerId = params.get('seller');
  const person = sellerId ? state.users.find(person => person.id === sellerId) : user;
  if (!person) return <main className="pt-36 px-4 pb-16"><h1>Chưa có hồ sơ để hiển thị</h1><Link className="text-primary underline" to="/login">Đăng nhập</Link></main>;
  const own = person.id === user?.id;
  const products = state.products.filter(product => product.sellerId === person.id && (own || ['ACTIVE', 'SOLD'].includes(product.status)));
  if (!own) return <main className="pt-28"><div className="mx-auto max-w-[1320px] space-y-5 px-4 py-8 md:px-6"><ProfileUserProfileHeaderCard person={person} activeListingCount={catalog?.total ?? products.filter(product => product.status === 'ACTIVE').length} /><ReportButton userId={person.id} /><ProfileListings products={products} own={false} /></div></main>;
  const requested = params.get('tab');
  const tab = ['selling', 'bought', 'orders', 'wishlist'].includes(requested ?? '') ? requested : requested ? 'selling' : 'overview';
  const favorites = account.favorites.filter(id => state.products.some(product => product.id === id && ['ACTIVE', 'SOLD'].includes(product.status))).map(id => toSearchProductCard(getCardContext(id, state.products, state.users, account.favorites)));
  const orders = state.orders.filter(order => order.userId === user?.id);
  return <main className="pt-28 bg-surface-container-low"><ProfileShell>
    {pathname === '/profile/addresses' ? <SavedAddresses /> : pathname === '/profile/settings' ? <AccountSecurity /> : tab === 'overview' ? <ProfileOverview /> : tab === 'selling' ? <ProfileListings products={products} own /> : tab === 'bought' ? <PurchasedOrders orders={orders} /> : tab === 'orders' ? <SellerOrders /> : <FavoriteProducts products={favorites} />}
  </ProfileShell></main>;
}