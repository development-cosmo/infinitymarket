import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UVA_CONFIG } from "@/config/uvaConfig";
import { purgeClientResponseCache } from "@/api/uvaClient";
import { orderKeys } from "./useOrders";
import { receivableKeys } from "./useReceivables";
import { invoiceKeys } from "./useInvoices";

/**
 * useNotificationSocket
 * Hook global del catálogo para escuchar eventos Push vía WebSockets (Django Channels).
 * Mantiene sincronizados pedidos, facturas, cartera y variaciones de inventario en tiempo real sin recargar página.
 */
export function useNotificationSocket() {
  const queryClient = useQueryClient();
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const activeTenant = UVA_CONFIG.TENANT_ID;
    if (!activeTenant) return;

    let isUnmounted = false;
    let reconnectTimer = null;
    let heartbeatTimer = null;
    let ws = null;

    // Limpieza de timers previos
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);

    // Construcción dinámica de la URL WebSocket apuntando al tenant
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    let host = window.location.host;

    // Si estamos consumiendo una API central o externa
    if (UVA_CONFIG.BASE_API) {
      try {
        const parsed = new URL(UVA_CONFIG.BASE_API);
        host = parsed.host;
      } catch (_) { }
    }

    const wsUrl = `${protocol}//${host}/ws/notifications/?tenant=${encodeURIComponent(activeTenant)}`;

    try {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isUnmounted) {
          ws.close();
          return;
        }
        // Enviar heartbeat ping cada 20s para mantener vivo el canal
        heartbeatTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: "ping" }));
            } catch (_) { }
          }
        }, 20000);
        heartbeatIntervalRef.current = heartbeatTimer;
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // Filtro Zero-Trust por Tenant
          if (data.tenant_id && activeTenant && data.tenant_id.toLowerCase() !== activeTenant.toLowerCase()) {
            return;
          }

          const getStoredUser = () => {
            try {
              const rawUser = window.localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER);
              return rawUser ? JSON.parse(rawUser) : null;
            } catch {
              return null;
            }
          };

          // 1. 📦 Sincronización en Tiempo Real de Estados de Pedidos
          if (data.action_type === "ORDER_STATUS_UPDATE") {
            // Invalidar queries de pedidos para refrescar al instante
            queryClient.invalidateQueries({ queryKey: orderKeys.all });
            queryClient.refetchQueries({ queryKey: orderKeys.all, type: "active" });

            // Verificar si corresponde al usuario autenticado actual
            const storedUser = getStoredUser();
            const currentUserId = storedUser?.id ?? null;
            const currentIdNumber = storedUser?.id_number ?? null;

            const matchesUser =
              (currentUserId && String(currentUserId) === String(data.customer_id)) ||
              (currentIdNumber && data.id_number && String(currentIdNumber) === String(data.id_number));

            if (matchesUser) {
              window.dispatchEvent(
                new CustomEvent("marketplace_order_status_update", { detail: data })
              );
            }
            return;
          }

          // 2. 💳 Actualización de Cartera y Facturas
          if (data.action_type === "PORTFOLIO_UPDATE") {
            purgeClientResponseCache();
            queryClient.invalidateQueries({ queryKey: receivableKeys.all });
            queryClient.invalidateQueries({ queryKey: invoiceKeys.all });
            queryClient.refetchQueries({ queryKey: receivableKeys.all, type: "active" });
            queryClient.refetchQueries({ queryKey: invoiceKeys.all, type: "active" });
            return;
          }

          // 3. ⚡ Deltas de Stock en Lote
          if (data.action_type === "STOCK_BATCH_DELTA") {
            queryClient.invalidateQueries({ queryKey: ["catalog"] });
            queryClient.invalidateQueries({ queryKey: ["infinite-catalog"] });
            queryClient.invalidateQueries({ queryKey: ["product"] });
            queryClient.invalidateQueries({ queryKey: ["portal-favorites-live"] });
            window.dispatchEvent(new CustomEvent("marketplace_catalog_update", { detail: data }));
            return;
          }

          // 4. 🏷️ Actualización de Condiciones Comerciales B2B (Lista de Precios, Nivel Comercial)
          if (data.action_type === "CUSTOMER_CONFIG_UPDATE") {
            const storedUser = getStoredUser();
            const currentUserId = storedUser?.id ?? null;
            const currentIdNumber = storedUser?.id_number ?? null;
            const wasAccessAllowed = Boolean(storedUser?.can_access_price_list);

            const matchesUser =
              (currentUserId &&
                (String(currentUserId) === String(data.customer_id) ||
                  String(currentUserId) === String(data.instance_id))) ||
              (currentIdNumber &&
                data.id_number &&
                String(currentIdNumber) === String(data.id_number));

            if (matchesUser) {
              const isNowAllowed = Boolean(data.can_access_price_list);

              // 0. Purgar caché en memoria de peticiones cliente
              purgeClientResponseCache();

              // 📢 Notificar a CartContext para actualizar estado global y localStorage reactivamente
              window.dispatchEvent(
                new CustomEvent("marketplace_customer_update", { detail: data })
              );

              // Feedback visual instantáneo para el usuario (deduplicado con id fija)
              if (data.can_access_price_list !== undefined) {
                if (!wasAccessAllowed && isNowAllowed) {
                  toast.success("¡Lista de precios mayorista activada!", {
                    id: "b2b_access_toast",
                    description: "Tu cuenta ha sido habilitada para consultar el listado de precios mayoristas.",
                    duration: 6000,
                  });
                } else if (wasAccessAllowed && !isNowAllowed) {
                  toast.warning("Acceso a lista de precios suspendido", {
                    id: "b2b_access_toast",
                    description: "Tu cuenta ya no cuenta con autorización activa para el listado de precios.",
                    duration: 6000,
                  });
                  // Disparar evento para expulsión defensiva inmediata de vistas restringidas
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("b2b_access_revoked", { detail: data }));
                  }
                } else if (data.price_level_name) {
                  toast.info("Condiciones comerciales actualizadas", {
                    id: "b2b_access_toast",
                    description: `Tu nivel de precios ha sido actualizado en tiempo real (${data.price_level_name}).`,
                    duration: 5000,
                  });
                }
              }

              // Invalidar y refrescar consultas clave para reflejar nuevos precios al instante
              queryClient.invalidateQueries({ queryKey: ["marketplace", "b2b-price-list"] });
              queryClient.invalidateQueries({ queryKey: ["catalog"] });
              queryClient.invalidateQueries({ queryKey: ["infinite-catalog"] });
              queryClient.invalidateQueries({ queryKey: ["product"] });
              queryClient.invalidateQueries({ queryKey: ["portal-favorites-live"] });

              queryClient.refetchQueries({ queryKey: ["marketplace", "b2b-price-list"], type: "active" });
              queryClient.refetchQueries({ queryKey: ["catalog"], type: "active" });
              queryClient.refetchQueries({ queryKey: ["infinite-catalog"], type: "active" });
              queryClient.refetchQueries({ queryKey: ["portal-favorites-live"], type: "active" });
            }
            return;
          }

          // 5. 🔄 Actualización General del Catálogo Maestro (incluye Vendedores / Líneas WhatsApp)
          if (data.action_type === "CATALOG_UPDATE") {
            purgeClientResponseCache();
            queryClient.invalidateQueries({ queryKey: ["catalog"] });
            queryClient.invalidateQueries({ queryKey: ["infinite-catalog"] });
            queryClient.invalidateQueries({ queryKey: ["product"] });
            queryClient.invalidateQueries({ queryKey: ["categories"] });
            queryClient.invalidateQueries({ queryKey: ["portal-favorites-live"] });
            queryClient.invalidateQueries({ queryKey: ["sellers"] });
            queryClient.refetchQueries({ queryKey: ["sellers"], type: "active" });
            window.dispatchEvent(new CustomEvent("marketplace_catalog_update", { detail: data }));
          }
        } catch (err) {
          console.warn("[WS] Error parseando mensaje de notificación:", err);
        }
      };

      ws.onerror = () => {
        if (ws) ws.close();
      };

      ws.onclose = () => {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        if (isUnmounted) return;
        // Reconexión exponencial controlada (máx 15s)
        const delay = Math.min(1000 * Math.pow(1.5, retryCount), 15000);
        reconnectTimer = setTimeout(() => {
          setRetryCount((prev) => prev + 1);
        }, delay);
        reconnectTimeoutRef.current = reconnectTimer;
      };
    } catch (e) {
      console.warn("[WS] Error iniciando conexión WebSocket:", e);
    }

    // Reconectar inmediatamente al recuperar visibilidad de la pestaña
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED || wsRef.current.readyState === WebSocket.CLOSING) {
          setRetryCount((prev) => prev + 1);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);

    return () => {
      isUnmounted = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
      }
    };
  }, [queryClient, retryCount]);
}
