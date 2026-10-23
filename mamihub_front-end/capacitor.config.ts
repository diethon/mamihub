import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'shop.mamihub.app',
  appName: 'MamiHub',
  webDir: 'dist-android',
  loggingBehavior: 'none',
  // Bundled assets, not a remote server.url. Match the existing API CORS origin.
  // API traffic uses the separate api.mamihub.shop host, never this local host.
  server: { hostname: 'app.mamihub.shop', androidScheme: 'https', cleartext: false },
  android: { backgroundColor: '#FFFFFF', allowMixedContent: false },
  plugins: {
    SystemBars: { insetsHandling: 'native', style: 'LIGHT' },
    SocialLogin: {
      providers: { google: true, facebook: false, apple: false, twitter: false },
    },
  },
};

export default config;
