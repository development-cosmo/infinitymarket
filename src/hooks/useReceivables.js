/**
 * src/hooks/useReceivables.js
 * Hooks oficiales con TanStack React Query para la gestión reactiva de cartera y recibos.
 */

import { useQuery } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";

export const receivableKeys = {
  all: ["customer-receivables"],
  list: (filters = {}, page = 1) => [...receivableKeys.all, "list", filters, page],
  summary: () => [...receivableKeys.all, "summary"],
  receipts: (page = 1) => [...receivableKeys.all, "receipts", page],
};

export function useCustomerReceivables(filters = {}, page = 1, options = {}) {
  const query = useQuery({
    queryKey: receivableKeys.list(filters, page),
    queryFn: async () => {
      const response = await marketplaceService.getCustomerReceivables(filters, page);
      const items = Array.isArray(response) ? response : (response?.results || []);
      const total = response?.count || items.length;
      return { items, total, raw: response };
    },
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

  return {
    receivables: query.data?.items || [],
    total: query.data?.total || 0,
    raw: query.data?.raw,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useCustomerReceivablesSummary(options = {}) {
  const query = useQuery({
    queryKey: receivableKeys.summary(),
    queryFn: () => marketplaceService.getCustomerReceivablesSummary(),
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

  return {
    summary: query.data || null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useCustomerPaymentReceipts(page = 1, options = {}) {
  const query = useQuery({
    queryKey: receivableKeys.receipts(page),
    queryFn: async () => {
      const response = await marketplaceService.getCustomerPaymentReceipts(page);
      const items = Array.isArray(response) ? response : (response?.results || []);
      return { items, raw: response };
    },
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

  return {
    receipts: query.data?.items || [],
    raw: query.data?.raw,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
