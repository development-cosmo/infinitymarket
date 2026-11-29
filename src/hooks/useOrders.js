/**
 * src/hooks/useOrders.js
 * Hooks oficiales con TanStack React Query para la gestión reactiva de pedidos del cliente.
 * Reemplaza estados manuales de useEffect y proporciona invalidación automática.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";
import { toast } from "sonner";

export const orderKeys = {
  all: ["customer-orders"],
  list: (filters = {}, page = 1) => [...orderKeys.all, "list", filters, page],
  detail: (id) => [...orderKeys.all, "detail", String(id)],
};

/**
 * Hook para consultar el listado de pedidos del cliente autenticado.
 */
export function useCustomerOrders(filters = {}, page = 1, options = {}) {
  const query = useQuery({
    queryKey: orderKeys.list(filters, page),
    queryFn: async () => {
      const response = await marketplaceService.getCustomerOrders(filters, page);
      const items = Array.isArray(response) ? response : (response?.results || []);
      const total = response?.count || items.length;
      return { items, total, raw: response };
    },
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

  return {
    orders: query.data?.items || [],
    total: query.data?.total || 0,
    raw: query.data?.raw,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Hook para consultar el detalle de un pedido específico.
 */
export function useCustomerOrderDetail(orderId, options = {}) {
  const query = useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => (orderId ? marketplaceService.getCustomerOrderById(orderId) : null),
    enabled: Boolean(orderId),
    staleTime: 1000 * 30,
    ...options,
  });

  return {
    order: query.data || null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Hook para cancelar un pedido no confirmado.
 */
export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId) => marketplaceService.cancelOrder(orderId),
    onSuccess: (data, orderId) => {
      toast.success("Pedido cancelado correctamente.");
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
    onError: (err) => {
      const detail = err?.data?.detail || err?.message || "Error al cancelar el pedido.";
      toast.error(detail);
    },
  });
}

/**
 * Hook para actualizar cantidades, líneas, dirección o notas de un pedido.
 */
export function useUpdateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, payload }) => marketplaceService.updateOrder(orderId, payload),
    onSuccess: (data, variables) => {
      toast.success("Pedido actualizado correctamente.");
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      if (variables.orderId) {
        queryClient.invalidateQueries({ queryKey: orderKeys.detail(variables.orderId) });
      }
    },
    onError: (err) => {
      const detail = err?.data?.detail || err?.message || "Error al actualizar el pedido.";
      toast.error(detail);
    },
  });
}
