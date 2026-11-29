import { marketplaceService } from "./marketplaceService.js";
import { FALLBACK_IMAGE_DATA_URI } from "../utils/formatters.js";

/**
 * Determina el destino inteligente respetando el estándar del Marketplace:
 * 1. Si es Línea:
 *    - Si tiene > 1 grupos -> Muestra grupos (/categorias/linea-${id})
 *    - Si tiene 1 grupo:
 *        - Si ese grupo tiene > 1 subgrupos -> Pasa a subgrupos (/categorias/grupo-${grp.id})
 *        - Si ese grupo tiene 1 subgrupo -> Muestra productos (/products/subgrupo-${sub.id})
 *        - Si ese grupo tiene 0 subgrupos -> Muestra productos (/products/grupo-${grp.id})
 *    - Si tiene 0 grupos -> Muestra productos (/products/linea-${id})
 *
 * 2. Si es Grupo:
 *    - Si tiene > 1 subgrupos -> Muestra subgrupos (/categorias/grupo-${id})
 *    - Si tiene 1 subgrupo -> Muestra productos (/products/subgrupo-${sub.id})
 *    - Si tiene 0 subgrupos -> Muestra productos (/products/grupo-${id})
 *
 * 3. Si es Subgrupo:
 *    - Siempre muestra productos (/products/subgrupo-${id})
 */
export function getSmartTarget(item) {
  if (!item) return { href: "/", label: "Ver productos" };

  // 1. Subgrupo
  if (item.type === "subgroup" || item.filterType === "subgroup" || item.slug?.startsWith("subgrupo-")) {
    return {
      href: `/products/${item.slug || `subgrupo-${item.id}`}`,
      label: "Ver productos",
    };
  }

  // 2. Grupo
  if (item.type === "group" || item.filterType === "group" || item.slug?.startsWith("grupo-")) {
    const subs = item.subgroups || item.categories || [];
    if (subs.length > 1) {
      return {
        href: `/categorias/${item.slug || `grupo-${item.id}`}`,
        label: "Ver subgrupos",
      };
    }
    if (subs.length === 1) {
      const singleSub = subs[0];
      return {
        href: `/products/${singleSub.slug || `subgrupo-${singleSub.id}`}`,
        label: "Ver productos",
      };
    }
    return {
      href: `/products/${item.slug || `grupo-${item.id}`}`,
      label: "Ver productos",
    };
  }

  // 3. Línea (o Supercategoría)
  const groups = item.groups || item.categories || [];
  if (groups.length === 0) {
    return {
      href: `/products/${item.slug || `linea-${item.id}`}`,
      label: "Ver productos",
    };
  }
  if (groups.length > 1) {
    return {
      href: `/categorias/${item.slug || `linea-${item.id}`}`,
      label: "Ver grupos",
    };
  }

  // Línea con exactamente 1 grupo:
  const singleGroup = groups[0];
  const subs = singleGroup.subgroups || singleGroup.categories || [];
  if (subs.length > 1) {
    return {
      href: `/categorias/${singleGroup.slug || `grupo-${singleGroup.id}`}`,
      label: "Ver subgrupos",
    };
  }
  if (subs.length === 1) {
    const singleSub = subs[0];
    return {
      href: `/products/${singleSub.slug || `subgrupo-${singleSub.id}`}`,
      label: "Ver productos",
    };
  }
  return {
    href: `/products/${singleGroup.slug || `grupo-${singleGroup.id}`}`,
    label: "Ver productos",
  };
}

/**
 * Resuelve sincrónicamente { id, name, filterType, slug } a partir del árbol en caché (useCategories).
 */
export function resolveCategoryFromSuperCategories(superCategories = [], slug = "") {
  const cleanSlug = String(slug || "").toLowerCase().trim();
  if (!cleanSlug) return null;
  if (cleanSlug === "all") {
    return { id: "all", name: "Catálogo de Productos", filterType: "all", slug: "all" };
  }

  if (cleanSlug.startsWith("linea-")) {
    const lineId = cleanSlug.replace("linea-", "");
    const match = superCategories.find((l) => String(l.id) === lineId);
    return { id: lineId, name: match?.name || "Catálogo de Productos", filterType: "line", slug: cleanSlug };
  }

  if (cleanSlug.startsWith("grupo-")) {
    const grpId = cleanSlug.replace("grupo-", "");
    let grpName = "Catálogo de Productos";
    for (const l of superCategories) {
      const g = (l.categories || []).find((grp) => String(grp.id) === grpId);
      if (g) { grpName = g.name; break; }
    }
    return { id: grpId, name: grpName, filterType: "group", slug: cleanSlug };
  }

  if (cleanSlug.startsWith("subgrupo-")) {
    const subId = cleanSlug.replace("subgrupo-", "");
    let subName = "Catálogo de Productos";
    for (const l of superCategories) {
      for (const g of l.categories || []) {
        const s = (g.subgroups || []).find((sub) => String(sub.id) === subId);
        if (s) { subName = s.name; break; }
      }
    }
    return { id: subId, name: subName, filterType: "subgroup", slug: cleanSlug };
  }

  for (const l of superCategories) {
    if (String(l.id) === cleanSlug || (l.code && l.code.toLowerCase() === cleanSlug)) {
      return { id: l.id, name: l.name, filterType: "line", slug: l.slug };
    }
    for (const g of l.categories || []) {
      if (String(g.id) === cleanSlug || (g.code && g.code.toLowerCase() === cleanSlug)) {
        return { id: g.id, name: g.name, filterType: "group", slug: g.slug };
      }
      for (const sub of g.subgroups || []) {
        if (String(sub.id) === cleanSlug || (sub.code && sub.code.toLowerCase() === cleanSlug)) {
          return { id: sub.id, name: sub.name, filterType: "subgroup", slug: sub.slug };
        }
      }
    }
  }

  return { id: cleanSlug, name: cleanSlug, filterType: "line", slug: cleanSlug };
}

export class Categories {
  /**
   * Obtiene todas las líneas del ERP y organiza su árbol jerárquico
   */
  async getAllSuperCategory() {
    try {
      const filters = await marketplaceService.getFilters();
      const lines = filters?.lines || [];

      // Si las líneas del ERP no tienen imagen de portada, tomar foto de muestra del catálogo
      let sampleProductImg = null;
      const needsImage = lines.some((l) => !l.image);
      if (needsImage) {
        try {
          const sampleCatalog = await marketplaceService.getCatalog();
          const items = Array.isArray(sampleCatalog) ? sampleCatalog : (sampleCatalog?.results || []);
          const firstWithImg = items.find((p) => p.image || (p.images && p.images[0]));
          if (firstWithImg) {
            sampleProductImg = firstWithImg.image || (firstWithImg.images && firstWithImg.images[0]);
          }
        } catch (_) {}
      }

      return lines.map((line) => {
        const lineImg = line.image || sampleProductImg || FALLBACK_IMAGE_DATA_URI;
        const lineSlug = `linea-${line.id}`;

        const groups = (line.groups || []).map((grp) => {
          const grpImg = grp.image || lineImg;
          const grpSlug = `grupo-${grp.id}`;

          const subgroups = (grp.subgroups || []).map((sub) => ({
            id: sub.id,
            code: sub.code,
            name: sub.name,
            slug: `subgrupo-${sub.id}`,
            image: sub.image || grpImg,
            group_id: grp.id,
            line_id: line.id,
            type: "subgroup",
          }));

          return {
            id: grp.id,
            code: grp.code,
            name: grp.name,
            slug: grpSlug,
            image: grpImg,
            subgroups: subgroups,
            categories: subgroups,
            groups: subgroups,
            line_id: line.id,
            line_name: line.name,
            type: "group",
          };
        });

        return {
          id: line.id,
          code: line.code,
          name: line.name,
          slug: lineSlug,
          image: lineImg,
          categories: groups,
          groups: groups,
          type: "line",
        };
      });
    } catch (error) {
      console.error("[Categories] Error al obtener líneas de UVA:", error);
      return [];
    }
  }

  /**
   * Obtiene la Línea o Grupo por su slug/ID
   */
  async getCategoryBySlug(slug) {
    try {
      const allSuper = await this.getAllSuperCategory();
      const cleanSlug = String(slug || "").toLowerCase().trim();

      // 1. Buscar en Líneas
      const foundLine = allSuper.find(
        (l) =>
          l.slug.toLowerCase() === cleanSlug ||
          String(l.id) === cleanSlug ||
          `linea-${l.id}` === cleanSlug ||
          (l.code && l.code.toLowerCase() === cleanSlug)
      );
      if (foundLine) return { ...foundLine, filterType: "line", type: "line" };

      // 2. Buscar en Grupos
      for (const line of allSuper) {
        const matchGroup = (line.categories || []).find(
          (g) =>
            g.slug.toLowerCase() === cleanSlug ||
            String(g.id) === cleanSlug ||
            `grupo-${g.id}` === cleanSlug ||
            (g.code && g.code.toLowerCase() === cleanSlug)
        );
        if (matchGroup) {
          return {
            id: matchGroup.id,
            code: matchGroup.code,
            name: matchGroup.name,
            slug: matchGroup.slug,
            image: matchGroup.image,
            filterType: "group",
            type: "group",
            line_id: matchGroup.line_id,
            line_name: matchGroup.line_name,
            categories: matchGroup.subgroups || [],
            groups: matchGroup.subgroups || [],
            subgroups: matchGroup.subgroups || [],
          };
        }
      }

      // 3. Buscar en Subgrupos
      for (const line of allSuper) {
        for (const grp of line.categories || []) {
          const matchSub = (grp.subgroups || []).find(
            (s) =>
              s.slug.toLowerCase() === cleanSlug ||
              String(s.id) === cleanSlug ||
              `subgrupo-${s.id}` === cleanSlug ||
              (s.code && s.code.toLowerCase() === cleanSlug)
          );
          if (matchSub) {
            return {
              ...matchSub,
              filterType: "subgroup",
              type: "subgroup",
              categories: [],
              groups: [],
            };
          }
        }
      }

      return allSuper[0] || null;
    } catch (error) {
      console.error("[Categories] Error en getCategoryBySlug:", error);
      return null;
    }
  }

  async getAll() {
    try {
      const allSuper = await this.getAllSuperCategory();
      const allCategories = [];
      for (const s of allSuper) {
        allCategories.push(...(s.categories || []));
      }
      return allCategories;
    } catch (error) {
      console.error("[Categories] Error en getAll:", error);
      return [];
    }
  }

  /**
   * Determina ID, nombre y filterType para la página de productos /products/[category]
   */
  async getBySlug(slug) {
    try {
      const allSuper = await this.getAllSuperCategory();
      const cleanSlug = String(slug || "").toLowerCase().trim();

      // Si viene con prefijo directo:
      if (cleanSlug.startsWith("linea-")) {
        const lineId = cleanSlug.replace("linea-", "");
        const match = allSuper.find((l) => String(l.id) === lineId);
        return { id: lineId, name: match?.name || "Línea", filterType: "line", slug: cleanSlug };
      }

      if (cleanSlug.startsWith("grupo-")) {
        const grpId = cleanSlug.replace("grupo-", "");
        let grpName = "Grupo";
        for (const l of allSuper) {
          const g = (l.categories || []).find((grp) => String(grp.id) === grpId);
          if (g) { grpName = g.name; break; }
        }
        return { id: grpId, name: grpName, filterType: "group", slug: cleanSlug };
      }

      if (cleanSlug.startsWith("subgrupo-")) {
        const subId = cleanSlug.replace("subgrupo-", "");
        let subName = "Subgrupo";
        for (const l of allSuper) {
          for (const g of l.categories || []) {
            const s = (g.subgroups || []).find((sub) => String(sub.id) === subId);
            if (s) { subName = s.name; break; }
          }
        }
        return { id: subId, name: subName, filterType: "subgroup", slug: cleanSlug };
      }

      // Búsqueda genérica:
      for (const l of allSuper) {
        if (String(l.id) === cleanSlug || (l.code && l.code.toLowerCase() === cleanSlug)) {
          return { id: l.id, name: l.name, filterType: "line", slug: l.slug };
        }
        for (const g of l.categories || []) {
          if (String(g.id) === cleanSlug || (g.code && g.code.toLowerCase() === cleanSlug)) {
            return { id: g.id, name: g.name, filterType: "group", slug: g.slug };
          }
          for (const sub of g.subgroups || []) {
            if (String(sub.id) === cleanSlug || (sub.code && sub.code.toLowerCase() === cleanSlug)) {
              return { id: sub.id, name: sub.name, filterType: "subgroup", slug: sub.slug };
            }
          }
        }
      }

      return { id: cleanSlug, name: cleanSlug, filterType: "line", slug: cleanSlug };
    } catch (error) {
      console.error("[Categories] Error en getBySlug:", error);
      return { id: slug, name: slug, filterType: "line", slug };
    }
  }
}
