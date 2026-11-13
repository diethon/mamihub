import { FREE_EXCHANGE_ENABLED } from '../lib/features';
import { useDemo } from "../context/DemoContext";
import { Navigate, Link, Route, Routes, useLocation } from "react-router";
import { lazy, Suspense, useEffect } from "react";
import { Header } from "../components/common/Header";
import { Footer } from "../components/common/Footer";
import { AuthHeader } from "../components/common/AuthHeader";
import { AuthFooter } from "../components/common/AuthFooter";
import { MobileBottomNav } from "../components/common/MobileBottomNav";
import { isNativeApp } from "../lib/platform";
import type { ReactNode } from "react";
import { PageLoading, type ScreenKind } from "../components/common/PageLoading";
import { PageLoadBoundary } from "../components/common/PageLoadBoundary";
import { AccountShell } from "../components/auth/AccountShell";
import { Button } from '../components/ui/button';
import { NotFoundPage } from '../pages/NotFound/NotFoundPage';
import { HelpPage } from '../pages/Help/HelpPage';
import { AboutPage } from '../pages/About/AboutPage';
import { FaqPage } from '../pages/Faq/FaqPage';
import { ExploreLoading } from '../pages/Explore/sections/ExploreSkeleton';
import { AdminLoading } from '../pages/Admin/components/AdminUi';
const ExplorePage = lazy(() =>
  import("../pages/Explore/ExplorePage").then((module) => ({
    default: module.ExplorePage,
  })),
);
const HomePage = lazy(() =>
  import("../pages/Home/HomePage").then((module) => ({
    default: module.HomePage,
  })),
);
const OrderTrackingPage = lazy(() =>
  import("../pages/OrderTracking/OrderTrackingPage").then((module) => ({
    default: module.OrderTrackingPage,
  })),
);
const CartPage = lazy(() =>
  import("../pages/Cart/CartPage").then((module) => ({
    default: module.CartPage,
  })),
);
const ProfilePage = lazy(() =>
  import("../pages/Profile/ProfilePage").then((module) => ({
    default: module.ProfilePage,
  })),
);
const ProductDetailPage = lazy(() =>
  import("../pages/ProductDetail/ProductDetailPage").then((module) => ({
    default: module.ProductDetailPage,
  })),
);
const CheckoutPage = lazy(() =>
  import("../pages/Checkout/CheckoutPage").then((module) => ({
    default: module.CheckoutPage,
  })),
);
const InspectionPage = lazy(() =>
  import("../pages/Inspection/InspectionPage").then((module) => ({
    default: module.InspectionPage,
  })),
);
const CreateListingPage = lazy(() =>
  import("../pages/CreateListing/CreateListingPage").then((module) => ({
    default: module.CreateListingPage,
  })),
);
const LoginPage = lazy(() =>
  import("../pages/Login/LoginPage").then((module) => ({
    default: module.LoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import("../pages/Register/RegisterPage").then((module) => ({
    default: module.RegisterPage,
  })),
);
const OtpVerificationPage = lazy(() =>
  import("../pages/OtpVerification/OtpVerificationPage").then((module) => ({
    default: module.OtpVerificationPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import("../pages/ForgotPassword/ForgotPasswordPage").then((module) => ({
    default: module.ForgotPasswordPage,
  })),
);
const AdminPage = lazy(() => import('../pages/Admin/AdminPage').then(module => ({ default: module.AdminPage })));
const ExchangePage = lazy(() => import('../pages/Exchange/ExchangePage').then(module => ({ default: module.ExchangePage })));

function ScreenLayout({
  children,
  kind,
  standalone = false,
}: {
  children: ReactNode;
  kind: ScreenKind;
  standalone?: boolean;
}) {
  const { user, loading, loadError, retry } = useDemo();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const privatePage = /^\/(cart|checkout|exchanges|admin|listings|orders)(\/|$)/.test(location.pathname)
    || (location.pathname.startsWith('/profile') && (location.pathname !== '/profile' || !params.get('seller')))
    || (location.pathname === '/products' && params.get('favorites') === '1');
  const loginPath = `/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`;
  const loadingScreen = ['/products', '/giveaway'].includes(location.pathname) ? <ExploreLoading /> : <PageLoading kind={kind} />;
  const content = (
    <PageLoadBoundary>
      {standalone ? children : loading ? loadingScreen : privatePage && !user ? <Navigate to={loginPath} replace /> : location.pathname === '/admin' && user?.role !== 'ADMIN' ? <main className="pt-36 px-margin pb-16 space-y-4"><h1 className="text-2xl font-semibold">Không có quyền truy cập quản trị</h1><p>Khu vực này dành cho tài khoản ADMIN.</p><Link className="text-primary underline" to="/">Về trang chủ</Link></main> : loadError ? <main className="pt-28 px-margin pb-16" role="alert"><h1>Không thể tải dữ liệu MamiHub</h1><p>{loadError}</p><Button onClick={retry}>Thử lại</Button><Link className="ml-4 text-primary underline" to="/products">Khám phá sản phẩm</Link></main> : <Suspense fallback={loadingScreen}>{children}</Suspense>}
    </PageLoadBoundary>
  );
  if (kind === "account") return <AccountShell>{content}</AccountShell>;
  if (kind === "auth")
    return (
      <div className="bg-background font-body-md text-body-md text-on-surface min-h-screen flex flex-col justify-between selection:bg-secondary-container selection:text-on-secondary-container">
        <AuthHeader />
        {content}
        {!isNativeApp && <AuthFooter />}
      </div>
    );
  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased min-h-screen flex flex-col">
      <Header user={user} />
      <div className={`flex-1 ${isNativeApp ? 'pb-20 native-content' : 'marketplace-content'}`}>
        {content}
      </div>
      {!isNativeApp && <Footer />}
      {isNativeApp && <MobileBottomNav />}
    </div>
  );
}

export function AppRoutes() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // InformationPage scrolls its mounted guide section for hash destinations.
    if (pathname !== '/help' || !hash) window.scrollTo(0, 0);
    const informationTitles: Record<string, string> = { '/about': 'Giới thiệu | MamiHub', '/help': 'Hướng dẫn sử dụng | MamiHub', '/faq': 'Câu hỏi thường gặp | MamiHub' };
    document.title = informationTitles[pathname] ?? (pathname.startsWith('/admin') ? 'Admin Portal | MamiHub' : pathname === '/giveaway' ? 'Cho tặng 0đ | MamiHub' : 'MamiHub');
  }, [pathname, hash]);
  return (
    <Routes>
      <Route path="/giveaway" element={FREE_EXCHANGE_ENABLED ? <ScreenLayout kind="marketplace"><ExplorePage preset="giveaway" /></ScreenLayout> : <Navigate to="/products" replace />} />
      <Route path="/profile/addresses" element={<ScreenLayout kind="marketplace"><ProfilePage /></ScreenLayout>} />
      <Route path="/profile/settings" element={<ScreenLayout kind="marketplace"><ProfilePage /></ScreenLayout>} />
      <Route path="/help" element={<ScreenLayout kind="marketplace" standalone><HelpPage /></ScreenLayout>} />
      <Route path="/about" element={<ScreenLayout kind="marketplace" standalone><AboutPage /></ScreenLayout>} />
      <Route path="/faq" element={<ScreenLayout kind="marketplace" standalone><FaqPage /></ScreenLayout>} />
      <Route path="/favorites" element={<Navigate to="/profile?tab=wishlist" replace />} />
      <Route path="/orders" element={<Navigate to="/profile?tab=bought" replace />} />
      <Route path="/listings" element={<Navigate to="/profile?tab=selling" replace />} />
      <Route path="/admin/*" element={<Suspense fallback={<div className="min-h-screen bg-slate-50 p-6"><AdminLoading /></div>}><AdminPage /></Suspense>} />
      <Route path="/unauthorized" element={<ScreenLayout kind="marketplace"><main className="px-6 pb-16 pt-40"><h1 className="text-2xl font-semibold">Không có quyền truy cập quản trị</h1><p className="mt-3 text-secondary">Khu vực này dành cho quản trị viên MamiHub.</p><Link to="/" className="mt-5 inline-block text-action">Về MamiHub</Link></main></ScreenLayout>} />
      <Route path="/exchanges" element={FREE_EXCHANGE_ENABLED ? <ScreenLayout kind="marketplace"><ExchangePage /></ScreenLayout> : <Navigate to="/products" replace />} />
      <Route
        path="/products"
        element={
          <ScreenLayout kind="marketplace">
            <ExplorePage />
          </ScreenLayout>
        }
      />
      <Route
        path="/"
        element={
          <ScreenLayout kind="marketplace">
            <HomePage />
          </ScreenLayout>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ScreenLayout kind="marketplace">
            <OrderTrackingPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/cart"
        element={
          <ScreenLayout kind="marketplace">
            <CartPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/profile"
        element={
          <ScreenLayout kind="marketplace">
            <ProfilePage />
          </ScreenLayout>
        }
      />
      <Route
        path="/products/:id"
        element={
          <ScreenLayout kind="marketplace">
            <ProductDetailPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/checkout"
        element={
          <ScreenLayout kind="marketplace">
            <CheckoutPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/orders/:id/inspection"
        element={
          <ScreenLayout kind="marketplace">
            <InspectionPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/listings/new"
        element={
          <ScreenLayout kind="marketplace">
            <CreateListingPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/login"
        element={
          <ScreenLayout kind="account">
            <LoginPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/register"
        element={
          <ScreenLayout kind="account">
            <RegisterPage />
          </ScreenLayout>
        }
      />
      <Route
        path="/verify-otp"
        element={
          <ScreenLayout kind="account">
            <OtpVerificationPage />
          </ScreenLayout>
        }
      />
      <Route path="/reset-password" element={<ScreenLayout kind="account"><OtpVerificationPage /></ScreenLayout>} />
      <Route path="/explore" element={<Navigate to="/products" replace />} />
      <Route
        path="/forgot-password"
        element={
          <ScreenLayout kind="account">
            <ForgotPasswordPage />
          </ScreenLayout>
        }
      />
      <Route
        path="*"
        element={
          <ScreenLayout kind="marketplace" standalone>
            <NotFoundPage />
          </ScreenLayout>
        }
      />
    </Routes>
  );
}
