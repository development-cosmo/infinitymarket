/**
 * src/hooks/useSellers.js
 * Hook oficial para asesores y líneas de contacto en tiempo real desde el ERP vía TanStack Query.
 */

import { useQuery } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";
import { Sellers } from "@/api/sellers";

const sellersCtrl = new Sellers();

export function useSellers() {
  const query = useQuery({
    queryKey: ["sellers"],
    queryFn: async () => {
      let list = [];
      try {
        const remote = await marketplaceService.getCatalogSellers();
        if (Array.isArray(remote) && remote.length > 0) {
          list = remote;
        }
      } catch (err) {
        console.warn("[useSellers] Fallback a líneas locales:", err);
      }

      if (list.length === 0) {
        const fallback = await sellersCtrl.getAllSeller();
        list = Array.isArray(fallback) ? fallback : [];
      }

      const valid = list.filter((s) => Boolean(s?.phone_number));
      return {
        sellers: valid,
        phoneNumbers: valid.map((s) => s.phone_number),
        names: valid.map((s) => s.name || s.code || "Asesor"),
      };
    },
    staleTime: 0,
    refetchOnMount: "always",
  });

  return {
    sellers: query.data?.sellers || [],
    phoneNumbers: query.data?.phoneNumbers || [],
    names: query.data?.names || [],
    isLoading: query.isLoading,
    isError: query.isError,
  };
}
