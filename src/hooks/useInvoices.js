/**
 * src/hooks/useInvoices.js
 * Hooks oficiales con TanStack React Query para la gestión reactiva de facturas del cliente.
 */

import { useQuery } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";

export const invoiceKeys = {
  all: ["customer-invoices"],
  list: (filters = {}, page = 1) => [...invoiceKeys.all, "list", filters, page],
  detail: (id) => [...invoiceKeys.all, "detail", String(id)],
};

export function useCustomerInvoices(filters = {}, page = 1, options = {}) {
  const query = useQuery({
    queryKey: invoiceKeys.list(filters, page),
    queryFn: async () => {
      const response = await marketplaceService.getCustomerInvoices(filters, page);
      const items = Array.isArray(response) ? response : (response?.results || []);
      const total = response?.count || items.length;
      return { items, total, raw: response };
    },
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

  return {
    invoices: query.data?.items || [],
    total: query.data?.total || 0,
    raw: query.data?.raw,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useCustomerInvoiceDetail(invoiceId, options = {}) {
  const query = useQuery({
    queryKey: invoiceKeys.detail(invoiceId),
    queryFn: () => (invoiceId ? marketplaceService.getCustomerInvoiceById(invoiceId) : null),
    enabled: Boolean(invoiceId),
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

  return {
    invoice: query.data || null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
