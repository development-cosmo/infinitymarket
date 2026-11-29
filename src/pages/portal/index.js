import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { useCart } from "@/hooks/useCart";
import { useCustomerOrders } from "@/hooks/useOrders";
import { useCustomerInvoices } from "@/hooks/useInvoices";
import { useCustomerReceivables } from "@/hooks/useReceivables";
import { MarketplaceAuthModal } from "@/components/Auth/MarketplaceAuthModal";
import { PortalSupportWhatsApp } from "@/components/Portal/PortalSupportWhatsApp";
import { QuickReorderButton } from "@/components/Portal/QuickReorderButton";
import {
  Card,
  CardBody,
  CardTitle,
  Button,
  Row,
  Col,
} from "reactstrap";
import {
  BsBoxSeam,
  BsReceipt,
  BsCreditCard,
  BsTags,
  BsPerson,
  BsWhatsapp,
  BsHeartFill,
} from "react-icons/bs";
import { UVA_CONFIG } from "@/config/uvaConfig";

export default function PortalDashboard() {
  const { isAuthenticated, user, favorites } = useCart();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const router = useRouter();

  const { total: ordersTotal, orders } = useCustomerOrders({}, 1, {
    enabled: Boolean(isAuthenticated),
  });
  const { total: invoicesTotal, invoices } = useCustomerInvoices({}, 1, {
    enabled: Boolean(isAuthenticated),
  });
  const { total: receivablesTotal, receivables } = useCustomerReceivables({}, 1, {
    enabled: Boolean(isAuthenticated),
  });

  const hasOrders = ordersTotal > 0 || orders.length > 0;
  const hasInvoices = invoicesTotal > 0 || invoices.length > 0;
  const hasReceivables = receivablesTotal > 0 || receivables.length > 0;
  const hasFavorites = Array.isArray(favorites) && favorites.length > 0;

  const clientName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : "Cliente";
  const docNumber = user?.id_number || "";

  const menuItems = [
    ...(hasOrders
      ? [
          {
            title: "Mis Pedidos",
            desc: "Historial y estado de tus compras",
            icon: <BsBoxSeam size={28} color="#4f46e5" />,
            link: "/portal/pedidos",
          },
        ]
      : []),
    ...(hasInvoices
      ? [
          {
            title: "Mis Facturas",
            desc: "Consulta tus facturas electrónicas",
            icon: <BsReceipt size={28} color="#059669" />,
            link: "/portal/facturas",
          },
        ]
      : []),
    ...(hasReceivables
      ? [
          {
            title: "Mi Cartera",
            desc: "Estado de cuenta y saldos pendientes",
            icon: <BsCreditCard size={28} color="#d97706" />,
            link: "/portal/cartera",
          },
        ]
      : []),
    ...(user?.can_access_price_list
      ? [
          {
            title: "Listado de Precios",
            desc: "Catálogo de precios mayoristas",
            icon: <BsTags size={28} color="#7c3aed" />,
            link: "/portal/precios",
          },
        ]
      : []),
    ...(hasFavorites
      ? [
          {
            title: `Mis Favoritos (${favorites.length})`,
            desc: "Productos guardados con precio y stock en vivo",
            icon: <BsHeartFill size={26} color="#e11d48" />,
            link: "/portal/favoritos",
          },
        ]
      : []),
    {
      title: "Mi Perfil",
      desc: "Datos de contacto y entrega",
      icon: <BsPerson size={28} color="#0284c7" />,
      link: "/portal/perfil",
    },
  ];

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "800px", margin: "1rem auto", padding: "0 1rem" }}>
        {/* Cabecera del Portal */}
        <div
          style={{
            padding: "0.75rem 0.25rem 1rem",
            marginBottom: "1.25rem",
            borderBottom: "1px solid rgba(100, 116, 139, 0.25)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            textAlign: "left",
          }}
        >
          <div>
            <span style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "1px", color: "#64748b", fontWeight: 600 }}>
              Portal de Clientes
            </span>
            <h3 style={{ margin: "0.2rem 0", color: "#1e293b", fontWeight: 700 }}>
              {isAuthenticated ? `Hola, ${clientName}` : "Bienvenido al Portal"}
            </h3>
            {docNumber && (
              <p style={{ margin: 0, fontSize: "0.88rem", color: "#475569" }}>
                Doc / NIT: {docNumber}
              </p>
            )}
          </div>

          <div>
            {!isAuthenticated ? (
              <Button
                color="primary"
                size="sm"
                onClick={() => setIsAuthOpen(true)}
              >
                Iniciar Sesión / Registro
              </Button>
            ) : orders.length > 0 ? (
              <QuickReorderButton
                order={orders[0]}
                label="Repetir último pedido"
              />
            ) : null}
          </div>
        </div>

        {/* Tarjetas del menú */}
        {isAuthenticated ? (
          <Row>
            {menuItems.map((item) => (
              <Col xs="12" sm="6" key={item.link} style={{ marginBottom: "1rem" }}>
                <Link href={item.link} style={{ textDecoration: "none", color: "inherit" }}>
                  <Card
                    style={{
                      height: "100%",
                      borderRadius: "0.75rem",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
                      transition: "transform 0.2s, box-shadow 0.2s",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 6px 12px rgba(0,0,0,0.08)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "none";
                      e.currentTarget.style.boxShadow = "0 2px 4px rgba(0,0,0,0.04)";
                    }}
                  >
                    <CardBody style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div
                        style={{
                          background: "#f1f5f9",
                          borderRadius: "0.75rem",
                          padding: "0.75rem",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {item.icon}
                      </div>
                      <div>
                        <CardTitle tag="h6" style={{ margin: "0 0 0.2rem 0", fontWeight: "bold" }}>
                          {item.title}
                        </CardTitle>
                        <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                          {item.desc}
                        </p>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              </Col>
            ))}
          </Row>
        ) : (
          <div
            style={{
              textAlign: "center",
              padding: "2.5rem 1rem",
              background: "#fff",
              borderRadius: "0.75rem",
              border: "1px dashed #cbd5e1",
            }}
          >
            <p style={{ color: "#64748b", marginBottom: "1rem" }}>
              Inicia sesión con tu cédula o NIT para acceder a tus pedidos, facturas, cartera y listas de precios mayoristas.
            </p>
            <Button color="primary" onClick={() => setIsAuthOpen(true)}>
              Iniciar Sesión
            </Button>
          </div>
        )}

        {/* Soporte WhatsApp */}
        <PortalSupportWhatsApp />
      </div>

      <MarketplaceAuthModal
        isOpen={isAuthOpen}
        toggle={() => setIsAuthOpen((prev) => !prev)}
      />

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
