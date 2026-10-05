import { chatApi } from "../api/chat.api";
import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DemoContext, type DemoContextValue } from './DemoContext';
import { marketplace, type ApiProduct } from '../api/marketplace.api';
import { ApiError, hasSession, refreshToken, setSession } from '../api/client';
import { authApi } from '../api/auth.api';
import type { DemoState } from '../types/demo';
import type { OrderTotals, Product, ShippingAddress, User } from '../types';
import { authReturnTo, authLink } from '../lib/authRedirect';
import { MAX_LISTING_PRICE, listingFilterPrice } from '../lib/listingPrice';

const emptyTotals: OrderTotals = { subtotal: 0, shipping: 0, shippingDiscount: 0, voucherDiscount: 0, total: 0, savings: 0 };
export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedAddressId, setSelectedAddressId] = useState<string>();
  const [selected, setSelected] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string>();
  const params = new URLSearchParams(location.search);
  const session = useQuery({ queryKey: ['session'], queryFn: async () => {
    if (!hasSession()) return null;
    try { return await marketplace.me(); } catch (error) { if (error instanceof ApiError && error.status === 401) { setSession(null); return null; } throw error; }
  }, retry: false });
  const user = session.data ?? undefined;
  const categoryQuery = useQuery({ queryKey: ['categories'], queryFn: marketplace.categories });
  const search = new URLSearchParams();
  const giveaway = location.pathname === '/giveaway';
  const browsing = location.pathname === '/products' || giveaway;
  search.set('limit', browsing ? '9' : '24');
  search.set('page', params.get('page') ?? '1');
  if (params.get('q')) search.set('search', params.get('q') ?? '');
  for (const key of ['category', 'condition', 'location', 'listingType', 'provinceCode']) if (params.get(key)) search.set(key, params.get(key) ?? '');
  if (params.has('min')) search.set('min', String(listingFilterPrice(params.get('min'), 0)));
  const maxPrice = listingFilterPrice(params.get('max'), MAX_LISTING_PRICE);
  if (maxPrice < MAX_LISTING_PRICE) search.set('max', String(maxPrice));
  if (['newest', 'oldest', 'price-asc', 'price-desc'].includes(params.get('sort') ?? '')) search.set('sort', params.get('sort') ?? 'newest');
  if (giveaway) {
    search.set('listingType', 'FREE_EXCHANGE');
    search.delete('min');
    search.delete('max');
    search.set('sort', params.get('sort') === 'oldest' ? 'oldest' : 'newest');
  }
  if (location.pathname === '/profile' && params.get('seller')) { search.set('seller', params.get('seller') ?? ''); search.set('limit', '100'); }
  const catalog = useQuery({ queryKey: ['products', search.toString()], queryFn: () => marketplace.products(search.toString()), placeholderData: keepPreviousData });
  const detailId = /^\/products\/([^/]+)$/.exec(location.pathname)?.[1];
  const detail = useQuery({ queryKey: ['product', detailId], queryFn: () => marketplace.product(detailId ?? ''), enabled: Boolean(detailId), retry: false });
  const profileId = location.pathname === '/profile' ? params.get('seller') : null;
  const profile = useQuery({ queryKey: ['user', profileId], queryFn: () => marketplace.user(profileId ?? ''), enabled: location.pathname === '/profile' && Boolean(profileId), retry: false });
  const own = useQuery({ queryKey: ['own-products', user?.id], queryFn: marketplace.ownProducts, enabled: Boolean(user) });
  const cart = useQuery({ queryKey: ['cart', user?.id], queryFn: marketplace.cart, enabled: Boolean(user) });
  const favorites = useQuery({ queryKey: ['favorites', user?.id], queryFn: marketplace.favorites, enabled: Boolean(user) });
  const addresses = useQuery({ queryKey: ['addresses', user?.id], queryFn: marketplace.addresses, enabled: Boolean(user) });
  const orders = useQuery({ queryKey: ['orders', user?.id], queryFn: marketplace.orders, enabled: Boolean(user) });
  const orderId = /^\/orders\/([^/]+)(?:\/inspection)?$/.exec(location.pathname)?.[1];
  const order = useQuery({ queryKey: ['order', user?.id, orderId], queryFn: () => marketplace.order(orderId ?? ''), enabled: Boolean(user && orderId), retry: false });
  const selectedIds = selected.filter(id => cart.data?.items.some(item => item.productId === id));
  const quote = useQuery({ queryKey: ['quote', user?.id, selectedIds], queryFn: () => marketplace.quote(selectedIds), enabled: Boolean(user && selectedIds.length), retry: false });
  const products = new Map<string, ApiProduct>();
  for (const product of [...(catalog.data?.items ?? []), ...(own.data?.items ?? []), ...(favorites.data ?? []), ...(cart.data?.items.map(item => item.product) ?? []), ...(detail.data ? [detail.data] : [])]) products.set(product.id, product);
  const users = new Map<string, User>();
  for (const product of products.values()) if (product.seller) users.set(product.seller.id, product.seller);
  if (profile.data) users.set(profile.data.id, profile.data);
  if (user) users.set(user.id, user);
  const address: ShippingAddress = addresses.data?.find(item => item.id === selectedAddressId) ?? addresses.data?.find(item => item.isDefault) ?? addresses.data?.[0] ?? { id: '', userId: user?.id ?? '', recipientName: user?.name ?? '', phone: '', address: '', label: 'Nhà', instructions: '', quietHours: { startHour: 13, endHour: 15 } };
  const account = { cart: cart.data?.items.map(({ productId, quantity }) => ({ productId, quantity })) ?? [], favorites: favorites.data?.map(product => product.id) ?? [], selected: selectedIds, voucher: false };
  const orderMap = new Map((orders.data?.items ?? []).map(order => [order.id, order]));
  if (order.data) orderMap.set(order.data.id, order.data);
  const state: DemoState = { version: 1, userId: user?.id ?? null, users: [...users.values()], products: [...products.values()], accounts: user ? { [user.id]: account } : {}, orders: [...orderMap.values()], address, addresses: addresses.data ?? [], messages: [], conversations: [], inspection: {}, muted: [], blocked: [], sequence: 0, preferences };
  const mutation = useMutation({ mutationFn: async (operation: () => Promise<unknown>) => operation() });
  async function perform<T>(operation: () => Promise<T>, keys: string[], message?: string): Promise<T | undefined> {
    try {
      const result = await mutation.mutateAsync(operation);
      await Promise.all(keys.map(key => queryClient.invalidateQueries({ queryKey: [key] })));
      if (message) toast.success(message);
      return result as T;
    } catch (error) {
      const message = ['/login', '/register'].includes(location.pathname) && error instanceof ApiError
        ? error.status === 401 ? 'Email hoặc mật khẩu chưa đúng, hoặc tài khoản chưa xác minh email.'
        : error.status === 409 ? 'Email đã được đăng ký. Hãy đăng nhập hoặc đặt lại mật khẩu.'
        : error.status === 429 ? 'Bạn đã thử quá nhiều lần. Vui lòng chờ một phút rồi thử lại.'
        : error.message : error instanceof Error ? error.message : 'Không thể hoàn tất yêu cầu.';
      if (['/login', '/register'].includes(location.pathname)) setAuthError(message);
      toast.error(message); return undefined;
    }
  }
  function requireSession(): boolean { if (user) return true; toast.info('Vui lòng đăng nhập để tiếp tục.'); navigate(`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`); return false; }
  const unsupported = () => { toast.info('Tính năng này chưa khả dụng trong MVP.'); };
  const value: DemoContextValue = {
    mode: 'api', categories: categoryQuery.data ?? [], catalogLoading: catalog.isFetching, catalog: catalog.data ? { total: catalog.data.total, page: catalog.data.page, limit: catalog.data.limit, productIds: catalog.data.items.map(product => product.id) } : undefined, pending: mutation.isPending || quote.isFetching,
    state, user, account, authError, totals: selectedIds.length ? quote.data ?? emptyTotals : emptyTotals, requireSession, quoteError: selectedIds.length && quote.error instanceof Error ? quote.error.message : undefined,
    async login(email, name, password) {
      setAuthError(undefined);
      if (!password) { toast.error('Vui lòng nhập mật khẩu.'); return; }
      if (name) { const result = await perform(() => marketplace.register(email, name, password), []); if (result) navigate(authLink(`/verify-otp?email=${encodeURIComponent(email)}`, location.search)); }
      else { const result = await perform(() => marketplace.login(email, password), []); if (result) { setSession(result); queryClient.setQueryData(['session'], result.user); navigate(authReturnTo(params.get('returnTo'))); } }
    },
    async loginGoogle(credential) { if (!credential) return; const result = await perform(() => marketplace.google(credential), []); if (result) { setSession(result); queryClient.setQueryData(['session'], result.user); navigate(authReturnTo(params.get('returnTo'))); } },
    logout() { void perform(async () => { const token = refreshToken(); if (token) await authApi.logout(token); }, []).finally(() => { setSession(null); queryClient.clear(); setSelected([]); navigate('/login'); }); },
    addCart(id, buyNow) { if (!requireSession()) return; void perform(() => marketplace.putCart(id, 1), ['cart'], 'Đã thêm vào giỏ hàng.').then(result => { if (result) { setSelected(current => [...new Set([...current, id])]); if (buyNow) { setSelected([id]); navigate('/checkout'); } } }); },
    updateCart(id, quantity) { if (requireSession()) void perform(() => marketplace.putCart(id, quantity), ['cart', 'quote']); },
    removeCart(ids) { if (requireSession()) void perform(() => Promise.all(ids.map(id => marketplace.removeCart(id))), ['cart', 'quote']); },
    selectAddress: setSelectedAddressId,
    selectCart: setSelected,
    async favorite(id, force) { if (!requireSession()) return false; const add = force ?? !account.favorites.includes(id); return Boolean(await perform(async () => { await marketplace.favorite(id, add); return true; }, ['favorites'])); },
    voucher() { toast.info('MVP chưa hỗ trợ voucher.'); return false; },
    async placeOrder(paymentMethod) { if (!requireSession()) return; if (paymentMethod !== 'COD') { toast.error('Hiện chỉ hỗ trợ thanh toán COD.'); return; } const result = await perform(() => marketplace.createOrder(address.id, selectedIds), ['cart', 'orders', 'own-products', 'products', 'quote'], 'Đã tạo đơn hàng COD.'); if (result) { setSelected([]); navigate(`/orders/${result.id}`); } return result; },
    async saveProduct(product: Product) {
      const ownProduct = products.get(product.id);
      if (!ownProduct || !requireSession()) return;
      if (product.status === 'SOLD' || product.status === 'HIDDEN') await perform(() => marketplace.setProductState(product.id, product.status === 'SOLD' ? 'SOLD' : 'HIDDEN'), ['own-products', 'products'], 'Đã cập nhật tin đăng.');
      else unsupported();
    },
    async updateUser(values) { if (!requireSession()) return false; return Boolean(await perform(() => marketplace.updateProfile(values), ['session'], 'Đã cập nhật hồ sơ.')); },
    async updateAddress() { navigate('/profile'); return false; },
    openConversation(id) { if (!requireSession()) return; const product = products.get(id); if (!product || product.sellerId === user?.id) return; void perform(() => chatApi.create(product.sellerId, product.id), ['conversations']).then(result => { if (result) navigate(`/messages/${result.id}`); }); }, sendMessage: unsupported, markRead: unsupported, toggleMuted: unsupported, block: unsupported,
    inspect(id, accepted) { if (requireSession()) void perform(() => marketplace.inspectOrder(id, accepted), ['order', 'orders'], 'Đã ghi nhận kết quả nhận hàng.'); },
    preference(key, value) { setPreferences(current => ({ ...current, [key]: value })); },
  };
  const authPage = ['/login', '/register', '/verify-otp', '/forgot-password', '/reset-password'].includes(location.pathname);
  const requiredQueries = authPage ? [] : [session,
    ...(['/', '/products', '/giveaway', '/explore'].includes(location.pathname) || profileId ? [catalog, categoryQuery] : []),
    ...(detailId ? [detail, categoryQuery] : []), ...(profileId ? [profile] : []),
    ...(user && location.pathname === '/profile' && !profileId ? [own, favorites, orders] : []),
    ...(user && ['/cart', '/checkout'].includes(location.pathname) ? [cart, addresses] : []),
    ...(user && location.pathname === '/listings/new' ? [own, categoryQuery] : []),
    ...(user && orderId ? [order] : []),
  ];
  const loading = requiredQueries.some(query => query.isPending);
  const error = requiredQueries.find(query => query.isError)?.error;
  return <DemoContext.Provider value={{ ...value, loading, loadError: error instanceof Error ? error.message : undefined, retry: () => { void queryClient.invalidateQueries(); } }}>{children}</DemoContext.Provider>;
}
