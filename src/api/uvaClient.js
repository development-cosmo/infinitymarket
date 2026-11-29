/**
 * uvaClient.js
 * Cliente HTTP universal para peticiones al backend de UVA ERP / COSMO API.
 * Implementa las reglas de arquitectura UVA de alto rendimiento:
 *  - Caché en memoria del cliente (Client Cache con TTL oficial de 3 Horas).
 *  - Deduplicación en vuelo de peticiones GET concurrentes.
 *  - Inyección estricta de X-Tenant-ID y tokens de sesión.
 *  - Soporte de purga instantánea en cliente.
 */

import { UVA_CONFIG } from "../config/uvaConfig.js";

// Mapa de peticiones en vuelo para deduplicación GET
const inFlightRequests = new Map();

// Caché en memoria para respuestas GET rápidas en el navegador (TTL: 3 Horas)
const clientResponseCache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 60 * 3; // 3 Horas

export function purgeClientResponseCache() {
  clientResponseCache.clear();
}

export async function uvaFetch(endpoint, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    skipAuth = false,
    skipCache = false,
    silent = false,
    ...customConfig
  } = options;

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const baseUrl = UVA_CONFIG.BASE_API.endsWith("/")
    ? UVA_CONFIG.BASE_API
    : `${UVA_CONFIG.BASE_API}/`;

  const url = `${baseUrl}${cleanEndpoint}`;
  const isGet = method.toUpperCase() === "GET";

  // 1. Verificación en Caché de Memoria del Navegador (Solo catálogo público sin sesión)
  // Las consultas transaccionales o de usuario autenticado nunca se cachean estáticamente.
  const hasAuthToken =
    typeof window !== "undefined" &&
    window.localStorage &&
    Boolean(window.localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN));
  const isCacheable = isGet && !skipCache && !hasAuthToken;
  const cacheKey = isCacheable ? url : null;
  if (cacheKey && clientResponseCache.has(cacheKey)) {
    const cached = clientResponseCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    } else {
      clientResponseCache.delete(cacheKey);
    }
  }

  // 2. Deduplicación de peticiones GET en vuelo
  if (isGet && inFlightRequests.has(url)) {
    return inFlightRequests.get(url);
  }

  const requestHeaders = {
    "Accept": "application/json",
    "X-Tenant-ID": UVA_CONFIG.TENANT_ID,
    ...headers,
  };

  if (!(body instanceof FormData) && !requestHeaders["Content-Type"]) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (!skipAuth && typeof window !== "undefined" && window.localStorage) {
    const token = window.localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    if (token) {
      requestHeaders["X-Market-Token"] = token;
      // Solo inyectar Authorization Bearer si el token es un JWT válido (tres partes separadas por punto).
      // Los tokens de Marketplace son tokens opacos y viajan exclusivamente en X-Market-Token.
      if (typeof token === "string" && token.includes(".") && token.split(".").length === 3) {
        requestHeaders["Authorization"] = `Bearer ${token}`;
      }
    }
  }

  const config = {
    method,
    headers: requestHeaders,
    ...customConfig,
  };

  if (body) {
    config.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  const fetchPromise = (async () => {
    try {
      const response = await fetch(url, config);

      if (response.status === 204) return null;

      const contentType = response.headers.get("content-type") || "";
      let result;
      if (contentType.includes("application/json")) {
        result = await response.json();
      } else {
        result = await response.text();
      }

      if (!response.ok) {
        // Si el backend rechaza con 401 (token no autorizado o vencido), purgar credenciales obsoletas de localStorage
        if (response.status === 401 && typeof window !== "undefined" && window.localStorage) {
          window.localStorage.removeItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN);
          window.localStorage.removeItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER);
        }

        if (silent) {
          return null;
        }

        const error = new Error(
          (result && (result.detail || result.error || result.message)) ||
          `Error HTTP ${response.status}: ${response.statusText}`
        );
        error.status = response.status;
        error.data = result;
        throw error;
      }

      // Si es una mutación (POST, PUT, PATCH, DELETE), purgar automáticamente el caché de lecturas
      if (!isGet) {
        purgeClientResponseCache();
      }

      // Guardar en caché de memoria del cliente (3 horas)
      if (isGet && cacheKey) {
        clientResponseCache.set(cacheKey, {
          data: result,
          timestamp: Date.now(),
        });
      }

      return result;
    } catch (error) {
      if (silent) {
        return null;
      }
      console.warn(`[uvaClient] Error en petición a ${endpoint}:`, error?.message || error);
      throw error;
    } finally {
      if (isGet) {
        inFlightRequests.delete(url);
      }
    }
  })();

  if (isGet) {
    inFlightRequests.set(url, fetchPromise);
  }

  return fetchPromise;
}
