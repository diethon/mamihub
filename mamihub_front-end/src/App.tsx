import { BrowserRouter } from "react-router";
import { AppRoutes } from "./routes/AppRoutes";
import { TooltipProvider } from "./components/ui/tooltip";
import { Toaster } from "./components/ui/sonner";
import { MarketplaceProvider } from "./context/MarketplaceProvider";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { bindAuthCache } from './api/authCache';
import { useSyncExternalStore } from 'react';
import { sessionGeneration, subscribeSession } from './api/client';
import { sanitizeListingAddressStorage } from './lib/listingAddressStorage';
import { InteractionSurface } from "./components/common/InteractionSurface";
import { NativeAppBridge } from './components/common/NativeAppBridge';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30000 } } });
bindAuthCache(queryClient);
sanitizeListingAddressStorage();
subscribeSession(() => {
  sanitizeListingAddressStorage();
});
export default function App() {
  const generation = useSyncExternalStore(subscribeSession, sessionGeneration);
  return (
    <BrowserRouter>
      <NativeAppBridge />
      <QueryClientProvider client={queryClient}><MarketplaceProvider key={generation}>
        <TooltipProvider delayDuration={350}>
          <InteractionSurface>
            <AppRoutes />
          </InteractionSurface>
          <Toaster />
        </TooltipProvider>
      </MarketplaceProvider></QueryClientProvider>
    </BrowserRouter>
  );
}
