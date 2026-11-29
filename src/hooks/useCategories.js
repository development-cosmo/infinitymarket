/**
 * src/hooks/useCategories.js
 * Hook oficial basado en TanStack React Query para la jerarquía de categorías.
 * Proporciona Líneas, Grupos, Subgrupos, Marcas y estado del Descubrimiento Continuo (ERP).
 * Si el backend no responde o el tenant aún no existe, retorna isOffline: true sin romper la vista.
 */

import { useQuery } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";
import { Categories } from "@/api/category";

const categoriesAdapter = new Categories();

export function useCategories() {
  const query = useQuery({
    queryKey: ["categories-hierarchy"],
    queryFn: async () => {
      try {
        // 1. Obtener filtros jerárquicos y configuraciones públicas del ERP
        const filters = await marketplaceService.getFilters();
        if (!filters) {
          return {
            lines: [],
            groups: [],
            subgroups: [],
            brands: [],
            superCategories: [],
            discoveryStream: false,
            isOffline: true,
          };
        }
        const lines = filters?.lines || [];

        // 2. Obtener categorías con imágenes y conteos adaptados
        const superCategories = await categoriesAdapter.getAllSuperCategory();

        return {
          lines,
          groups: filters?.groups || [],
          subgroups: filters?.subgroups || [],
          brands: filters?.brands || [],
          superCategories: superCategories || [],
          discoveryStream: filters?.discovery_stream?.enabled ?? true,
          isOffline: false,
        };
      } catch (_) {
        return {
          lines: [],
          groups: [],
          subgroups: [],
          brands: [],
          superCategories: [],
          discoveryStream: false,
          isOffline: true,
        };
      }
    },
    staleTime: 1000 * 60 * 60 * 3, // 3 horas de cache
    gcTime: 1000 * 60 * 60 * 4,    // 4 horas en memoria
    refetchOnMount: false,
    retry: false,
  });

  return {
    lines: query.data?.lines || [],
    groups: query.data?.groups || [],
    subgroups: query.data?.subgroups || [],
    brands: query.data?.brands || [],
    superCategories: query.data?.superCategories || [],
    discoveryStream: query.data?.discoveryStream ?? true,
    isOffline: Boolean(query.isError || query.data?.isOffline),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
