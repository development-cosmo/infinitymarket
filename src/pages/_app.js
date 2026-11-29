import React, { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import "bootstrap/dist/css/bootstrap.min.css";
import "../scss/global.scss";
import { CartProvider, ProductModalProvider } from "@/contexts";
import { RouteLoadingSpinner } from "@/components";
import { useNotificationSocket } from "@/hooks";

function RealtimeListener() {
  useNotificationSocket();
  return null;
}

export default function App({ Component, pageProps }) {
  // QueryClient con caché extendido a 3 HORAS
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 60 * 3, // 3 horas de persistencia fresca en memoria
            gcTime: 1000 * 60 * 60 * 4,    // 4 horas de ciclo de vida
            refetchOnMount: false,         // Reutiliza instantáneamente datos en caché
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <RealtimeListener />
      <RouteLoadingSpinner />
      <CartProvider>
        <ProductModalProvider>
          <Component {...pageProps} />
        </ProductModalProvider>
        <Toaster richColors position="top-right" duration={3500} />
      </CartProvider>
    </QueryClientProvider>
  );
}
