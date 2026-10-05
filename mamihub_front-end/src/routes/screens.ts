export const screens = [
  {
    source: "01-messages/index.html",
    page: "MessagesPage",
    path: "/messages",
  },
  {
    source: "02-explore-search/index.html",
    page: "ExplorePage",
    path: "/products",
  },
  {
    source: "03-home/index.html",
    page: "HomePage",
    path: "/",
  },
  {
    source: "04-order-success-tracking/index.html",
    page: "OrderTrackingPage",
    path: "/orders/MB-89240185",
  },
  {
    source: "05-cart/index.html",
    page: "CartPage",
    path: "/cart",
  },
  {
    source: "06-profile/index.html",
    page: "ProfilePage",
    path: "/profile",
  },
  {
    source: "07-product-detail/index.html",
    page: "ProductDetailPage",
    path: "/products/:id",
  },
  {
    source: "08-checkout/index.html",
    page: "CheckoutPage",
    path: "/checkout",
  },
  {
    source: "09-escrow-inspection/index.html",
    page: "InspectionPage",
    path: "/orders/MB-89240185/inspection",
  },
  {
    source: "10-create-listing/index.html",
    page: "CreateListingPage",
    path: "/listings/new",
  },
  {
    source: "11-login/index.html",
    page: "LoginPage",
    design: "simplified-auth",
    path: "/login",
  },
  {
    source: "12-register/index.html",
    page: "RegisterPage",
    design: "simplified-auth",
    path: "/register",
  },
  {
    source: "13-otp-verification/index.html",
    page: "OtpVerificationPage",
    design: "simplified-auth",
    path: "/verify-otp",
  },
  {
    source: "14-guest-explore/index.html",
    page: "GuestExplorePage",
    path: "/explore",
  },
  {
    source: "15-forgot-password/index.html",
    page: "ForgotPasswordPage",
    design: "simplified-auth",
    path: "/forgot-password",
  },
] as const;
