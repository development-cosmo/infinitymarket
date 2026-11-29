import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { useCart } from "@/hooks/useCart";
import { marketplaceService } from "@/api/marketplaceService";
import { formatCurrency } from "@/utils/formatters";
import {
  Input,
  Button,
  Spinner,
  Badge,
} from "reactstrap";
import { BiArrowBack } from "react-icons/bi";
import { BsSearch, BsCartPlus, BsTags, BsShieldExclamation } from "react-icons/bs";

export default function PreciosB2BPage() {
  const { isAuthenticated, user, addCart } = useCart();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const observerRef = useRef(null);

  // Expulsión defensiva idéntica al marketplace si se desactiva el permiso
  useEffect(() => {
    if (isAuthenticated && user && !user.can_access_price_list) {
      router.replace("/portal");
    }
  }, [isAuthenticated, user?.can_access_price_list, router]);

  useEffect(() => {
    const handleRevoked = () => {
      router.replace("/portal");
    };
    window.addEventListener("b2b_access_revoked", handleRevoked);
    return () => window.removeEventListener("b2b_access_revoked", handleRevoked);
  }, [router]);

  const {
    data,
    isLoading: loading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["marketplace", "b2b-price-list", submittedSearch],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await marketplaceService.getB2BPriceList({}, submittedSearch, pageParam, 50);
      return response;
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage) return undefined;
      const currentPage = lastPage.current_page || allPages.length;
      const totalPages = lastPage.total_pages || 1;
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
    initialPageParam: 1,
    enabled: Boolean(isAuthenticated && user?.can_access_price_list),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  // Aplanar todos los productos cargados a través de las páginas
  const items = data?.pages?.flatMap((page) => {
    if (Array.isArray(page)) return page;
    return page?.results || [];
  }) || [];

  const totalCount = data?.pages?.[0]?.count ?? items.length;

  // Intersección para scroll infinito reactivo
  const lastElementRef = useCallback(
    (node) => {
      if (loading || isFetchingNextPage) return;
      if (observerRef.current) observerRef.current.disconnect();

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      });

      if (node) observerRef.current.observe(node);
    },
    [loading, isFetchingNextPage, hasNextPage, fetchNextPage]
  );

  const handleSearch = (e) => {
    e.preventDefault();
    setSubmittedSearch(searchTerm.trim());
  };

  const handleAdd = (item) => {
    addCart(
      {
        id: item.variant_id,
        productId: item.id,
        code: item.sku,
        name: item.name,
        price: Number(item.net_price || 0),
        image: item.image_url,
      },
      1
    );
  };

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "600px", margin: "0.5rem auto 2rem", padding: "0 0.75rem" }}>
        {/* Barra superior de navegación */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
          <Link href="/portal" style={{ textDecoration: "none", color: "#64748b", display: "flex", alignItems: "center" }}>
            <BiArrowBack size={26} />
          </Link>
          <h4 style={{ margin: 0, fontWeight: 800, fontSize: "1.25rem", color: "#1e293b" }}>Listado de Precios</h4>
        </div>

        {!isAuthenticated ? (
          <div style={{ textAlign: "center", padding: "2.5rem 1rem", background: "#fff", borderRadius: "0.85rem", border: "1px solid #e2e8f0" }}>
            <BsTags size={40} color="#94a3b8" />
            <h6 style={{ marginTop: "0.75rem", color: "#1e293b", fontWeight: 700 }}>Consulta de Precios</h6>
            <p style={{ color: "#64748b", fontSize: "0.85rem", marginBottom: "1rem" }}>
              Inicia sesión con tu cuenta de cliente para consultar tu lista de precios especiales y mayoristas.
            </p>
            <Link href="/portal">
              <Button color="primary" style={{ padding: "0.45rem 1.4rem", fontWeight: 600 }}>Ir al Portal</Button>
            </Link>
          </div>
        ) : !user?.can_access_price_list ? (
          <div style={{ textAlign: "center", padding: "2.5rem 1rem", background: "#fff", borderRadius: "0.85rem", border: "1px solid #e2e8f0" }}>
            <BsShieldExclamation size={40} color="#d97706" />
            <h6 style={{ marginTop: "0.75rem", color: "#1e293b", fontWeight: 700 }}>Lista de Precios No Habilitada</h6>
            <p style={{ color: "#64748b", fontSize: "0.85rem", maxWidth: "420px", margin: "0.5rem auto 1.25rem" }}>
              Tu cuenta de cliente aún no tiene permisos para acceder al catálogo mayorista. Por favor contacta a tu asesor comercial para activarla.
            </p>
            <Link href="/portal">
              <Button color="secondary" outline size="sm">Volver al Portal</Button>
            </Link>
          </div>
        ) : (
          <div>
            {/* Buscador Rápido Mobile */}
            <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.4rem", marginBottom: "0.75rem" }}>
              <Input
                placeholder="Buscar por código, referencia o nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ fontSize: "0.88rem", height: "38px" }}
              />
              <Button color="primary" type="submit" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "42px", height: "38px", flexShrink: 0 }}>
                <BsSearch size={16} />
              </Button>
            </form>

            {loading ? (
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <Spinner color="primary" />
                <p style={{ marginTop: "0.5rem", color: "#64748b", fontSize: "0.85rem" }}>Cargando catálogo de precios...</p>
              </div>
            ) : isError ? (
              <div style={{ textAlign: "center", padding: "2rem 1rem", background: "#fff", borderRadius: "0.85rem", border: "1px solid #e2e8f0" }}>
                <BsShieldExclamation size={38} color="#d97706" />
                <h6 style={{ marginTop: "0.75rem", color: "#1e293b", fontWeight: 700 }}>Información de Lista</h6>
                <p style={{ color: "#64748b", fontSize: "0.85rem", maxWidth: "420px", margin: "0 auto 1rem" }}>
                  {error?.data?.detail || error?.message || "Tu cuenta no cuenta con autorización activa para acceder a la lista de precios mayorista. Por favor contacta a tu asesor comercial."}
                </p>
                <Link href="/portal">
                  <Button color="secondary" outline size="sm">Volver al Portal</Button>
                </Link>
              </div>
            ) : items.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2.5rem 1rem", background: "#fff", borderRadius: "0.85rem", border: "1px dashed #cbd5e1" }}>
                <BsTags size={36} color="#94a3b8" />
                <h6 style={{ marginTop: "0.5rem", color: "#334155", fontWeight: 600 }}>No se encontraron productos</h6>
                <p style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}>
                  Intenta buscar con otra palabra clave o referencia.
                </p>
              </div>
            ) : (
              /* Lista Compacta para Celular con Scroll Infinito */
              <div style={{ background: "#ffffff", borderRadius: "0.85rem", border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
                <div style={{ padding: "0.6rem 0.85rem", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "#334155" }}>
                    Catálogo ({items.length}{totalCount > items.length ? ` de ${totalCount}` : ""} productos)
                  </span>
                  <Badge color="info" pill style={{ fontSize: "0.65rem", padding: "0.2rem 0.5rem" }}>
                    Precios Especiales
                  </Badge>
                </div>

                <div style={{ display: "flex", flexDirection: "column" }}>
                  {items.map((item, idx) => {
                    const isLastItem = idx === items.length - 1;
                    const code = item.sku;
                    const name = item.name;
                    const basePrice = Number(item.base_price || 0);
                    const netPrice = Number(item.net_price || 0);

                    return (
                      <div
                        key={`b2b-${item.variant_id || item.sku}`}
                        ref={isLastItem ? lastElementRef : null}
                        style={{
                          padding: "0.5rem 0.75rem",
                          borderBottom: isLastItem ? "none" : "1px solid #f1f5f9",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.2rem",
                        }}
                      >
                        {/* Renglón 1: Código y Nombre */}
                        <div style={{ display: "flex", alignItems: "baseline", gap: "0.4rem" }}>
                          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b", background: "#f1f5f9", padding: "1px 5px", borderRadius: "3px" }}>
                            {code}
                          </span>
                          <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#1e293b", lineHeight: "1.25" }}>
                            {name}
                          </span>
                        </div>

                        {/* Renglón 2: Precio Base, Precio Neto y Botón Agregar */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "2px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                            {basePrice > netPrice && (
                              <span style={{ fontSize: "0.75rem", color: "#94a3b8", textDecoration: "line-through" }}>
                                {formatCurrency(basePrice)}
                              </span>
                            )}
                            <span style={{ fontSize: "0.95rem", fontWeight: 800, color: "#4f46e5" }}>
                              {formatCurrency(netPrice)}
                            </span>
                          </div>

                          <Button
                            color="primary"
                            size="sm"
                            outline
                            onClick={() => handleAdd(item)}
                            title="Agregar al carrito"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              padding: "0.25rem 0.65rem",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              borderRadius: "0.4rem",
                            }}
                          >
                            <BsCartPlus size={14} /> Pedir
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Indicador de carga de siguientes páginas */}
                {isFetchingNextPage && (
                  <div style={{ textAlign: "center", padding: "0.85rem", borderTop: "1px solid #f1f5f9", background: "#fafafa" }}>
                    <Spinner size="sm" color="primary" />
                    <span style={{ marginLeft: "0.5rem", fontSize: "0.8rem", color: "#64748b", fontWeight: 600 }}>
                      Cargando más productos...
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
