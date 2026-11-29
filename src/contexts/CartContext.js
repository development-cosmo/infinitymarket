import { FALLBACK_IMAGE_DATA_URI } from "@/utils/formatters";
/**
 * src/contexts/CartContext.js
 * Gestión de estado global reactiva para el Carrito y la Sesión del Cliente en UVA ERP.
 * Cumple con React Doctor:
 *  - Funciones actualizadoras de estado 100% puras (sin efectos secundarios en setCart).
 *  - Persistencia reactiva a LocalStorage mediante useEffect.
 *  - Manejador de notificaciones Sonner fuera de ciclos de render.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { UVA_CONFIG } from "../config/uvaConfig";
import { marketplaceService } from "../api/marketplaceService";
import { toast } from "sonner";

export const CartContext = createContext({});

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const cartRef = useRef(cart);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  // 1. Hidratación segura en el cliente (SSR Safe)
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const storedCart = localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.CART) || localStorage.getItem("cart");
      if (storedCart) {
        setCart(JSON.parse(storedCart));
      }
      // Limpiar clave duplicada antigua si existe
      localStorage.removeItem("cart");

      const storedFavs = localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.FAVORITES);
      if (storedFavs) {
        setFavorites(JSON.parse(storedFavs));
      }

      const storedToken = localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN);
      const storedUser = localStorage.getItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER);
      if (storedToken) {
        setToken(storedToken);
        if (storedUser) setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.warn("[CartContext] Error al hidratar desde localStorage:", e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // 2. Persistencia reactiva en efecto puro (Single Source of Truth)
  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    try {
      localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.CART, JSON.stringify(cart));
    } catch (e) {
      console.error("[CartContext] Error guardando carrito:", e);
    }
  }, [cart, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    try {
      localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.FAVORITES, JSON.stringify(favorites));
    } catch (e) {
      console.error("[CartContext] Error guardando favoritos:", e);
    }
  }, [favorites, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    try {
      if (user) {
        localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
      } else {
        localStorage.removeItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER);
      }
    } catch (e) {
      console.error("[CartContext] Error guardando usuario:", e);
    }
  }, [user, isHydrated]);

  const updateUser = useCallback((partialUser) => {
    if (!partialUser || typeof partialUser !== "object") return;
    setUser((prevUser) => (prevUser ? { ...prevUser, ...partialUser } : partialUser));
  }, []);

  // 2b. Sincronización en vivo de precios, actividad y stock de ítems en el carrito
  const syncCartPrices = useCallback(async (targetPriceLevelId = null, { notify = false } = {}) => {
    const snapshot = cartRef.current;
    if (!snapshot || snapshot.length === 0) return;

    try {
      const priceUpdates = new Map();
      const removedIds = new Set();
      const removedNames = [];

      await Promise.all(
        snapshot.map(async (item) => {
          const prodId = item.productId || item.id;
          if (!prodId) return;
          try {
            let product = null;
            try {
              product = await marketplaceService.getProductById(prodId, targetPriceLevelId, { skipCache: true });
            } catch (err) {
              if (err?.status === 404) {
                removedIds.add(String(item.id));
                removedNames.push(item.name || "Producto");
                return;
              }
              throw err;
            }

            if (!product) {
              removedIds.add(String(item.id));
              removedNames.push(item.name || "Producto");
              return;
            }

            const variants = Array.isArray(product.variants) ? product.variants : [];
            const match = variants.length > 0
              ? variants.find((v) => String(v.id) === String(item.id) || (item.code && v.sku === item.code))
              : null;

            if (variants.length > 0 && !match) {
              removedIds.add(String(item.id));
              removedNames.push(item.name || "Producto");
              return;
            }

            const isSoldout = Boolean(match?.validate_stock && Number(match.actual_stock || 0) <= 0);
            if (isSoldout) {
              removedIds.add(String(item.id));
              removedNames.push(item.name || "Producto");
              return;
            }

            let newPrice = null;
            if (match && (match.price !== undefined && match.price !== null)) {
              newPrice = Number(match.price);
            } else if (match && (match.retail_catalog_price !== undefined && match.retail_catalog_price !== null)) {
              newPrice = Number(match.retail_catalog_price);
            } else if (product.price !== undefined && product.price !== null) {
              newPrice = Number(product.price);
            }

            if (newPrice !== null && !isNaN(newPrice) && newPrice !== item.price) {
              priceUpdates.set(String(item.id), newPrice);
            }
          } catch (e) {
            console.warn(`[CartContext] Error actualizando ítem ${item.name}:`, e);
          }
        })
      );

      if (removedIds.size > 0 || priceUpdates.size > 0) {
        setCart((prevCart) =>
          prevCart
            .filter((item) => !removedIds.has(String(item.id)))
            .map((item) => {
              const updatedPrice = priceUpdates.get(String(item.id));
              if (updatedPrice === undefined) return item;
              const prevPrice = item.previousPrice ?? item.price;
              return {
                ...item,
                price: updatedPrice,
                previousPrice: prevPrice !== updatedPrice ? prevPrice : undefined,
              };
            })
        );
      }

      if (removedNames.length > 0) {
        toast.warning(
          removedNames.length === 1
            ? `Se retiró "${removedNames[0]}" del carrito porque ya no está disponible.`
            : `Se retiraron ${removedNames.length} productos del carrito porque ya no están disponibles.`
        );
      } else if (priceUpdates.size > 0 && notify) {
        toast.info("Los precios de tu carrito se actualizaron al valor vigente.");
      }
    } catch (err) {
      console.warn("[CartContext] Error sincronizando carrito:", err);
    }
  }, []);

  // 2c. Sincronización en tiempo real de condiciones comerciales del cliente vía WebSockets
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleCustomerUpdate = (event) => {
      const data = event?.detail;
      if (!data) return;

      setUser((prevUser) => {
        if (!prevUser) return prevUser;

        const currentCustomerId = prevUser.id;
        const currentIdNumber = prevUser.id_number;

        const matches =
          (data.customer_id && String(currentCustomerId) === String(data.customer_id)) ||
          (data.instance_id && String(currentCustomerId) === String(data.instance_id)) ||
          (data.id_number && currentIdNumber && String(currentIdNumber) === String(data.id_number));

        if (!matches) return prevUser;

        return {
          ...prevUser,
          ...(data.price_level_id !== undefined ? { price_level_id: data.price_level_id } : {}),
          ...(data.price_level_name !== undefined ? { price_level_name: data.price_level_name } : {}),
          ...(data.discount_rate !== undefined ? { discount_rate: data.discount_rate } : {}),
          ...(data.can_access_price_list !== undefined
            ? { can_access_price_list: Boolean(data.can_access_price_list) }
            : {}),
        };
      });
    };

    window.addEventListener("marketplace_customer_update", handleCustomerUpdate);
    return () => {
      window.removeEventListener("marketplace_customer_update", handleCustomerUpdate);
    };
  }, []);

  const userPriceLevel = user?.price_level_id || null;
  const isInitialPriceLevelMount = useRef(true);
  const cartLengthRef = useRef(cart.length);

  useEffect(() => {
    cartLengthRef.current = cart.length;
  }, [cart.length]);

  useEffect(() => {
    if (isInitialPriceLevelMount.current) {
      isInitialPriceLevelMount.current = false;
      return;
    }
    if (cartLengthRef.current > 0) {
      syncCartPrices(userPriceLevel);
    }
  }, [userPriceLevel, syncCartPrices]);

  // 2d. Sincronización en tiempo real del carrito cuando cambia el catálogo o stock vía WebSocket
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleCatalogUpdate = () => {
      if (cartLengthRef.current > 0) {
        syncCartPrices(userPriceLevel, { notify: true });
      }
    };
    window.addEventListener("marketplace_catalog_update", handleCatalogUpdate);
    return () => window.removeEventListener("marketplace_catalog_update", handleCatalogUpdate);
  }, [userPriceLevel, syncCartPrices]);

  // 3. Operaciones puras del Carrito (Mismo estándar de precisión que el Marketplace del ERP)
  const addCart = useCallback((product, quantity = 1) => {
    if (!product) return;
    let cartItem = { ...product };

    // [INTEGRIDAD DE DATOS - SISTEMA DE PRECISIÓN IDÉNTICO AL MARKETPLACE]
    // Si se pasa un producto base (ItemTemplate) en lugar de una variante:
    if (product.variants && Array.isArray(product.variants) && product.variants.length > 0) {
      const hasMatchingVariantId = product.variants.some((v) => v.id === product.id);
      if (!hasMatchingVariantId) {
        if (product.variants.length > 1) {
          toast.error("Este producto requiere configuración", {
            description: "Por favor selecciónalo desde el catálogo para elegir talla o color.",
          });
          return;
        }
        // Si tiene exactamente una variante, se resuelve automáticamente la variante 1-a-1
        const singleVariant = product.variants[0];
        cartItem = {
          ...product,
          id: singleVariant.id,
          productId: product.id,
          code: singleVariant.sku || product.code,
          price:
            singleVariant.price !== undefined && singleVariant.price !== null
              ? Number(singleVariant.price)
              : Number(singleVariant.retail_catalog_price || product.price || 0),
          image: singleVariant.images?.[0]?.image || product.image || null,
        };
      }
    }

    const qty = Number(quantity) > 0 ? Number(quantity) : 1;
    const itemId = String(cartItem.id || cartItem.code);
    const itemName = cartItem.name || "Producto";

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) => String(item.id) === itemId || String(item.code) === itemId
      );

      if (existingIndex >= 0) {
        const updated = [...prevCart];
        const currentItem = updated[existingIndex];
        const newQty = (Number(currentItem.quantity) || 1) + qty;
        updated[existingIndex] = {
          ...currentItem,
          quantity: newQty,
        };
        return updated;
      }

      const newItem = {
        id: cartItem.id,
        productId: cartItem.productId || cartItem.id,
        code: cartItem.code || String(cartItem.id),
        name: itemName,
        price: Number(cartItem.price || 0),
        image: cartItem.image || FALLBACK_IMAGE_DATA_URI,
        selectedAttributes: cartItem.selectedAttributes || {},
        quantity: qty,
      };
      return [...prevCart, newItem];
    });

    toast.success(`Se agregó "${itemName}" al carrito`);
  }, []);

  const deleteCart = useCallback((productId) => {
    setCart((prevCart) =>
      prevCart.filter(
        (item) => String(item.id) !== String(productId) && String(item.code) !== String(productId)
      )
    );
    toast.info("Producto eliminado del carrito");
  }, []);

  const deleteAllCart = useCallback(() => {
    setCart([]);
  }, []);

  const increaseQuantity = useCallback((productId) => {
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (String(item.id) === String(productId) || String(item.code) === String(productId)) {
          return { ...item, quantity: (Number(item.quantity) || 1) + 1 };
        }
        return item;
      })
    );
  }, []);

  const decreaseQuantity = useCallback((productId) => {
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (String(item.id) === String(productId) || String(item.code) === String(productId)) {
            const nextQty = (Number(item.quantity) || 1) - 1;
            if (nextQty <= 0) return null;
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter(Boolean)
    );
  }, []);

  // 4. Totales calculados matemáticamente
  const totalProducts = useMemo(() => {
    return cart.reduce((total, item) => total + (Number(item.quantity) || 1), 0);
  }, [cart]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const p = Number(item.price || 0);
      const q = Number(item.quantity || 1);
      return sum + p * q;
    }, 0);
  }, [cart]);

  const grandTotal = subtotal;

  // 5. Autenticación y Registro de Clientes
  const login = useCallback(async (username, password) => {
    try {
      const res = await marketplaceService.login(username, password);
      const authToken = res?.access || res?.token || res?.marketplace_token;
      const authUser = res?.user || { username };

      if (authToken) {
        setToken(authToken);
        setUser(authUser);
        if (typeof window !== "undefined") {
          localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN, authToken);
          localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER, JSON.stringify(authUser));
        }
        toast.success(`Bienvenido(a), ${authUser.first_name || authUser.username || "Cliente"}`);
        return { success: true, user: authUser };
      }
      return { success: false, error: "Credenciales inválidas" };
    } catch (err) {
      toast.error(err?.message || "Error al iniciar sesión");
      throw err;
    }
  }, []);

  const register = useCallback(async (customerData) => {
    try {
      const res = await marketplaceService.register(customerData);
      const authToken = res?.token || res?.access || res?.marketplace_token;
      const createdUser = res?.user || res?.customer || res;

      if (authToken) {
        setToken(authToken);
        setUser(createdUser);
        if (typeof window !== "undefined") {
          localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN, authToken);
          localStorage.setItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER, JSON.stringify(createdUser));
        }
      }
      toast.success("Datos registrados exitosamente");
      return { success: true, user: createdUser, token: authToken };
    } catch (err) {
      const msg = err?.data ? JSON.stringify(err.data) : (err?.message || "Error al registrar datos");
      toast.error(`Error de registro: ${msg}`);
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(UVA_CONFIG.STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(UVA_CONFIG.STORAGE_KEYS.AUTH_USER);
    }
    toast.info("Sesión cerrada");
  }, []);

  const favoritesRef = useRef(favorites);

  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);

  const toggleFavorite = useCallback((product) => {
    if (!product) return;
    const prodId = String(product.id || product.code);
    const prodName = product.name || "Producto";
    const alreadyFav = favoritesRef.current.some(
      (item) => String(item.id || item.code) === prodId
    );

    if (alreadyFav) {
      setFavorites((prev) =>
        prev.filter((item) => String(item.id || item.code) !== prodId)
      );
      toast.info(`"${prodName}" eliminado de tus favoritos`);
    } else {
      setFavorites((prev) => [
        ...prev,
        {
          id: product.id,
          code: product.code,
          name: prodName,
          price: product.price,
          image: product.image,
        },
      ]);
      toast.success(`"${prodName}" guardado en tus favoritos ❤️`);
    }
  }, []);

  const isFavorite = useCallback(
    (productId) => {
      if (!productId) return false;
      const target = String(productId);
      return favorites.some((item) => String(item.id) === target || String(item.code) === target);
    },
    [favorites]
  );

  const value = useMemo(
    () => ({
      cart,
      favorites,
      toggleFavorite,
      isFavorite,
      totalProducts,
      subtotal,
      grandTotal,
      taxTotal: 0,
      isHydrated,
      isAuthenticated: Boolean(token),
      token,
      user,
      updateUser,
      addCart,
      deleteCart,
      deleteAllCart,
      increaseQuantity,
      decreaseQuantity,
      login,
      register,
      logout,
      total: totalProducts,
      cartCount: totalProducts,
      items: cart,
      incrementCart: increaseQuantity,
      decreaseCart: decreaseQuantity,
      countCart: () => totalProducts,
      syncCartPrices,
    }),
    [
      cart,
      favorites,
      toggleFavorite,
      isFavorite,
      totalProducts,
      subtotal,
      grandTotal,
      isHydrated,
      token,
      user,
      updateUser,
      addCart,
      deleteCart,
      deleteAllCart,
      increaseQuantity,
      decreaseQuantity,
      login,
      register,
      logout,
      syncCartPrices,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
