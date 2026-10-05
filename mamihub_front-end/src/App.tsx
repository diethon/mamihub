import { ChatProvider } from "./context/ChatProvider";
import { BrowserRouter } from "react-router";
import { AppRoutes } from "./routes/AppRoutes";
import { TooltipProvider } from "./components/ui/tooltip";
import { Toaster } from "./components/ui/sonner";
import { MarketplaceProvider } from "./context/MarketplaceProvider";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { InteractionSurface } from "./components/common/InteractionSurface";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30000, retry: 1 } } });
export default function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}><MarketplaceProvider>
        <ChatProvider><TooltipProvider delayDuration={350}>
          <InteractionSurface>
            <AppRoutes />
          </InteractionSurface>
          <Toaster />
        </TooltipProvider></ChatProvider>
      </MarketplaceProvider></QueryClientProvider>
    </BrowserRouter>
  );
}
