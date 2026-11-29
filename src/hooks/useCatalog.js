/**
 * src/hooks/useCatalog.js
 * Hook oficial basado en TanStack React Query para el catálogo de productos.
 * Conexión directa a variables canónicas del servidor Django.
 * Soporta paginación estándar, scroll infinito automático (lotes de 30) y
 * Descubrimiento Continuo (Recomendados del catálogo general al terminar la categoría).
 */

import { useMemo } from "react";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";
import { useCart } from "@/hooks/useCart";

/**
 * Consulta estándar paginada simple
 */
export function useCatalog({ filters = {}, search = "", page = 1, pageSize = 30 } = {}) {
  const { user } = useCart();
  const priceLevelId = user?.price_level_id || null;

  const query = useQuery({
    queryKey: ["catalog", filters, search, page, pageSize, priceLevelId],
    queryFn: async () => {
      const response = await marketplaceService.getCatalog(filters, search, page, priceLevelId, pageSize);
      const items = Array.isArray(response) ? response : (response?.results || []);
      const total = response?.count || items.length;
      return { items, total, raw: response };
    },
    staleTime: 1000 * 60 * 60 * 3, // 3 horas de cache
    gcTime: 1000 * 60 * 60 * 4,    // 4 horas en memoria
    refetchOnMount: false,
  });

  return {
    products: query.data?.items || [],
    total: query.data?.total || 0,
    raw: query.data?.raw,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Consulta reactiva para Scroll Automático Infinito (30 por lote)
 */
export function useInfiniteCatalog({ filters = {}, search = "", pageSize = 30, initialProducts = [], enabled = true } = {}) {
  const { user } = useCart();
  const priceLevelId = user?.price_level_id || null;

  const query = useInfiniteQuery({
    queryKey: ["infinite-catalog", filters, search, pageSize, priceLevelId],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await marketplaceService.getCatalog(filters, search, pageParam, priceLevelId, pageSize);
      const results = Array.isArray(response) ? response : (response?.results || []);
      return {
        results,
        count: response?.count || results.length,
        next: response?.next || null,
        previous: response?.previous || null,
        page: pageParam,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage?.next) {
        return allPages.length + 1;
      }
      return undefined;
    },
    enabled,
    staleTime: 1000 * 60 * 60 * 3, // 3 horas de cache
    gcTime: 1000 * 60 * 60 * 4,    // 4 horas en memoria
    refetchOnMount: false,
  });

  const flattenedProducts = query.data?.pages
    ? query.data.pages.flatMap((page) => page.results || [])
    : (initialProducts.length > 0 ? initialProducts : []);

  const total = query.data?.pages?.[0]?.count ?? (initialProducts.length || flattenedProducts.length);

  return {
    products: flattenedProducts,
    total,
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    fetchNextPage: query.fetchNextPage,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Cascada de Descubrimiento Continuo (Infinite Discovery Stream)
 * Al terminar la categoría actual, transmite automáticamente productos recomendados del catálogo general
 * sin repetir los ya mostrados.
 */
export function useContinuousCatalog({
  filters = {},
  pageSize = 30,
  initialProducts = [],
  enabledDiscovery = true,
  enabled = true,
} = {}) {
  // 1. Consulta de la categoría específica
  const categoryQuery = useInfiniteCatalog({
    filters,
    pageSize,
    initialProducts,
    enabled,
  });

  const isCategoryComplete = !categoryQuery.hasNextPage && categoryQuery.products.length > 0;
  const shouldFetchDiscovery = enabledDiscovery && isCategoryComplete;

  // 2. Consulta del catálogo general (recomendados globales)
  const globalQuery = useInfiniteQuery({
    queryKey: ["infinite-discovery-global", pageSize],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await marketplaceService.getCatalog({}, "", pageParam, null, pageSize);
      const results = Array.isArray(response) ? response : (response?.results || []);
      return {
        results,
        count: response?.count || results.length,
        next: response?.next || null,
        page: pageParam,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage?.next) {
        return allPages.length + 1;
      }
      return undefined;
    },
    enabled: shouldFetchDiscovery,
    staleTime: 1000 * 60 * 5,
  });

  // Conjunto de IDs ya vistos en la categoría
  const seenIds = useMemo(() => {
    const set = new Set();
    categoryQuery.products.forEach((p) => {
      if (p?.id) set.add(String(p.id));
      if (p?.code) set.add(String(p.code));
    });
    return set;
  }, [categoryQuery.products]);

  // Filtrar productos recomendados para que nunca repitan ninguno de la categoría
  const recommendedProducts = useMemo(() => {
    if (!shouldFetchDiscovery || !globalQuery.data?.pages) return [];
    const all = globalQuery.data.pages.flatMap((page) => page.results || []);
    return all.filter((p) => {
      const id = String(p?.id || p?.code);
      return !seenIds.has(id);
    });
  }, [shouldFetchDiscovery, globalQuery.data, seenIds]);

  const hasNextPage = categoryQuery.hasNextPage || (shouldFetchDiscovery && Boolean(globalQuery.hasNextPage));
  const isFetchingNextPage = categoryQuery.isFetchingNextPage || globalQuery.isFetchingNextPage;

  const fetchNextPage = () => {
    if (categoryQuery.hasNextPage) {
      return categoryQuery.fetchNextPage();
    }
    if (shouldFetchDiscovery && globalQuery.hasNextPage) {
      return globalQuery.fetchNextPage();
    }
  };

  return {
    categoryProducts: categoryQuery.products,
    recommendedProducts,
    totalCategory: categoryQuery.total,
    totalGlobal: globalQuery.data?.pages?.[0]?.count || 0,
    isDiscoveryActive: shouldFetchDiscovery && recommendedProducts.length > 0,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    isLoading: categoryQuery.isLoading,
  };
}
