/**
 * src/utils/serverCache.js
 * Singleton de NodeCache compartido en el servidor Node.js.
 * TTL oficial: 3 Horas (10,800 segundos).
 * Permite purga e invalidación instantánea desde el endpoint /api/revalidate.
 */

import NodeCache from "node-cache";

const THREE_HOURS_SECONDS = 3 * 60 * 60; // 10,800 segundos

// Garantizar singleton en Node.js entre hot reloads y rutas API
const globalKey = Symbol.for("uva.catalog.serverCache");
if (!global[globalKey]) {
  global[globalKey] = new NodeCache({
    stdTTL: THREE_HOURS_SECONDS,
    checkperiod: 300,
    useClones: false,
  });
}

export const serverCache = global[globalKey];

export function purgeAllServerCache() {
  serverCache.flushAll();
  return { success: true, timestamp: Date.now() };
}

export function purgeCategoryCache(categorySlugOrId) {
  const keys = serverCache.keys();
  const matching = keys.filter((k) => k.includes(String(categorySlugOrId)));
  matching.forEach((k) => serverCache.del(k));
  return { success: true, deletedKeys: matching };
}

export function purgeProductCache(productSlugOrId) {
  const keys = serverCache.keys();
  const matching = keys.filter((k) => k.includes(String(productSlugOrId)));
  matching.forEach((k) => serverCache.del(k));
  return { success: true, deletedKeys: matching };
}
