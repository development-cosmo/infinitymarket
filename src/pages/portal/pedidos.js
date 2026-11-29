import React, { useState } from "react";
import Link from "next/link";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { QuickReorderButton } from "@/components/Portal/QuickReorderButton";
import { useCart, useCustomerOrders, useCancelOrder, useUpdateOrder } from "@/hooks";
import { marketplaceService } from "@/api/marketplaceService";
import { formatCurrency } from "@/utils/formatters";
import {
  Card,
  CardBody,
  Badge,
  Button,
  Spinner,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Table,
  FormGroup,
  Label,
  Input,
} from "reactstrap";
import { BiArrowBack } from "react-icons/bi";
import { BsBoxSeam, BsEye, BsTrash, BsXCircle } from "react-icons/bs";
import { toast } from "sonner";

export default function PedidosPage() {
  const { isAuthenticated, user } = useCart();
  const { orders, isLoading: loading } = useCustomerOrders({}, 1, {
    enabled: Boolean(isAuthenticated),
  });
  const cancelOrderMutation = useCancelOrder();
  const updateOrderMutation = useUpdateOrder();
  const canceling = cancelOrderMutation.isPending;

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [lineFilter, setLineFilter] = useState("");

  const format = (num) => formatCurrency(num);

  const getStatusBadge = (orderOrStatus) => {
    const statusText = typeof orderOrStatus === "object"
      ? (orderOrStatus?.tracking_status_display || orderOrStatus?.order_status_display || "")
      : String(orderOrStatus || "");
    const s = statusText.toUpperCase();
    if (s.includes("FACTURADO") || s.includes("COMPLET") || s.includes("ENTREGADO") || s.includes("FULFILLED")) {
      return <Badge color="success">{statusText || "Facturado"}</Badge>;
    }
    if (s.includes("ENVIADO") || s.includes("REPARTO") || s.includes("SHIPPED") || s.includes("DELIVER")) {
      return <Badge color="info">{statusText || "En Camino"}</Badge>;
    }
    if (s.includes("APROBADO") || s.includes("CONFIRM") || s.includes("POSTED") || s.includes("PREPARAD")) {
      return <Badge color="primary">{statusText || "Confirmado"}</Badge>;
    }
    if (s.includes("CANCEL") || s.includes("ANULAD")) {
      return <Badge color="danger">{statusText || "Cancelado"}</Badge>;
    }
    return <Badge color="warning">{statusText || "Pendiente"}</Badge>;
  };

  const isOrderEditable = (order) => Boolean(order?.can_edit);

  const handleCancelOrder = async (order) => {
    if (!order?.id) return;
    const orderNum = order.display_number || order.consecutive || String(order.id);
    const confirmCancel = window.confirm(
      `¿Está seguro de que desea cancelar el pedido ${orderNum}? Esta acción liberará la reserva de inventario y no se puede deshacer.`
    );
    if (!confirmCancel) return;

    try {
      await cancelOrderMutation.mutateAsync(order.id);
      if (selectedOrder && selectedOrder.id === order.id) {
        setIsDetailOpen(false);
      }
    } catch (err) {
      // Notificado automáticamente por el hook
    }
  };

  // Estado y lógica para edición directa en el modal del pedido
  const [editLines, setEditLines] = useState([]);
  const [editAddress, setEditAddress] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const handleLineQtyChange = (idx, delta) => {
    setEditLines((prev) => {
      const next = [...prev];
      const newQty = (next[idx].quantity || 1) + delta;
      if (newQty <= 0) {
        return next.filter((_, i) => i !== idx);
      }
      next[idx] = { ...next[idx], quantity: newQty };
      return next;
    });
  };

  const handleRemoveLine = (idx) => {
    setEditLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const normalizeOrderLines = (order) => {
    const rawLines = order?.lines || [];
    return rawLines.map((line) => ({
      id: line.id,
      variant: line.variant_id,
      variant_name: line.variant_name || "Producto",
      variant_sku: line.variant_sku || "",
      unit_price: Number(line.unit_price || 0),
      quantity: Number(line.quantity || 1),
    }));
  };

  const populateEditState = (order) => {
    setEditLines(normalizeOrderLines(order));
    setEditAddress(order?.delivery_address || "");
    setEditNotes(order?.notes || "");
  };

  const handleSaveEdit = async () => {
    if (!selectedOrder?.id) return;
    if (editLines.length === 0) {
      toast.error("El pedido no puede quedar vacío. Debe contener al menos un producto.");
      return;
    }

    setSavingEdit(true);
    try {
      const payload = {
        delivery_address: editAddress.trim(),
        notes: editNotes.trim(),
        lines: editLines.map((l) => ({
          variant: l.variant,
          quantity: l.quantity,
          unit_price: l.unit_price,
        })),
      };

      const updated = await updateOrderMutation.mutateAsync({ orderId: selectedOrder.id, payload });
      const authoritativeOrder = updated?.order || updated || selectedOrder;
      setSelectedOrder(authoritativeOrder);
      setIsDetailOpen(false);
    } catch (err) {
      // Error notificado automáticamente por useUpdateOrder
    } finally {
      setSavingEdit(false);
    }
  };

  const openDetail = async (order) => {
    setSelectedOrder(order);
    populateEditState(order);
    setLineFilter("");
    setIsDetailOpen(true);

    if (order?.id) {
      setLoadingDetail(true);
      try {
        const full = await marketplaceService.getCustomerOrderById(order.id);
        if (full) {
          setSelectedOrder(full);
          populateEditState(full);
        }
      } catch (err) {
        console.error("Error al cargar detalle del pedido:", err);
      } finally {
        setLoadingDetail(false);
      }
    }
  };

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "800px", margin: "1rem auto", padding: "0 1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
          <Link href="/portal" style={{ textDecoration: "none", color: "grey" }}>
            <BiArrowBack size={28} />
          </Link>
          <h4 style={{ margin: 0, fontWeight: "bold" }}>Mis Pedidos</h4>
        </div>

        {!isAuthenticated ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "#fff", borderRadius: "0.75rem" }}>
            <p>Debes iniciar sesión para consultar tus pedidos.</p>
            <Link href="/portal">
              <Button color="primary">Ir al Portal</Button>
            </Link>
          </div>
        ) : loading ? (
          <div style={{ textAlign: "center", padding: "3rem" }}>
            <Spinner color="primary" />
            <p style={{ marginTop: "0.5rem", color: "#64748b" }}>Cargando tus pedidos...</p>
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "#fff", borderRadius: "0.75rem", border: "1px dashed #cbd5e1" }}>
            <BsBoxSeam size={40} color="#94a3b8" />
            <h6 style={{ marginTop: "1rem" }}>Aún no tienes pedidos registrados</h6>
            <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
              Explora nuestro catálogo y realiza tu primer pedido.
            </p>
            <Link href="/">
              <Button color="primary" size="sm">Ver Catálogo</Button>
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {orders.map((order) => {
              const orderNum = order.display_number || order.consecutive;
              const orderDate = order.date || "";
              const totalAmount = order.total || 0;

              return (
                <Card key={order.id} style={{ borderRadius: "0.75rem", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
                  <CardBody style={{ padding: "0.9rem 1.1rem" }}>
                    {/* Fila 1: tipo-numero a la izquierda frente a la fecha a la derecha */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{ fontWeight: "bold", fontSize: "1.05rem", color: "#1e293b" }}>{orderNum}</span>
                        {getStatusBadge(order)}
                      </div>
                      <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                        {orderDate ? (orderDate.includes("T") ? orderDate.split("T")[0] : orderDate) : ""}
                      </span>
                    </div>

                    {/* Fila 2: debajo valor a la izquierda y botón ver a la derecha */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <span style={{ fontWeight: "bold", fontSize: "1.15rem", color: "#4f46e5" }}>
                        {format(totalAmount)}
                      </span>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <QuickReorderButton order={order} />
                        <Button color="secondary" outline size="sm" onClick={() => openDetail(order)} style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                          <BsEye size={15} /> Ver
                        </Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Detalle de Pedido (Mobile-First Ultra Compacto para Cientos de Ítems) */}
      <Modal
        centered
        fullscreen="sm"
        scrollable
        isOpen={isDetailOpen}
        toggle={() => !savingEdit && setIsDetailOpen(false)}
        style={{ maxWidth: "650px", margin: "auto" }}
      >
        <ModalHeader
          toggle={() => !savingEdit && setIsDetailOpen(false)}
          style={{ padding: "0.6rem 0.85rem", borderBottom: "1px solid #e2e8f0" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontWeight: "bold", fontSize: "1rem" }}>
              Pedido {selectedOrder?.display_number || selectedOrder?.consecutive}
            </span>
            {getStatusBadge(selectedOrder)}
          </div>
        </ModalHeader>

        <ModalBody style={{ padding: "0.65rem 0.75rem", fontSize: "0.85rem" }}>
          {/* Tarjeta de Metadatos y Entrega Compacta */}
          <div style={{ background: "#f8fafc", padding: "0.5rem 0.65rem", borderRadius: "0.5rem", marginBottom: "0.6rem", border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#334155" }}>
                <strong>Fecha:</strong> {selectedOrder?.date || ""}
              </span>
              {selectedOrder?.seller_name && (
                <span style={{ color: "#64748b", fontSize: "0.8rem" }}>
                  Asesor: {selectedOrder.seller_name}
                </span>
              )}
            </div>

            {isOrderEditable(selectedOrder) ? (
              <div style={{ marginTop: "0.4rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <Input
                  bsSize="sm"
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Dirección de entrega..."
                  style={{ fontSize: "0.8rem", padding: "0.25rem 0.5rem", height: "30px" }}
                />
                <Input
                  bsSize="sm"
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Notas adicionales (opcional)..."
                  style={{ fontSize: "0.8rem", padding: "0.25rem 0.5rem", height: "30px" }}
                />
              </div>
            ) : (
              (selectedOrder?.delivery_address || selectedOrder?.notes) && (
                <div style={{ marginTop: "0.3rem", fontSize: "0.8rem", color: "#475569", borderTop: "1px dashed #e2e8f0", paddingTop: "0.3rem" }}>
                  {selectedOrder?.delivery_address && (
                    <div>📍 <strong>Entrega:</strong> {selectedOrder.delivery_address} {selectedOrder.city_name ? `(${selectedOrder.city_name})` : ""}</div>
                  )}
                  {selectedOrder?.notes && <div>💬 <strong>Nota:</strong> {selectedOrder.notes}</div>}
                </div>
              )
            )}
          </div>

          {loadingDetail ? (
            <div style={{ textAlign: "center", padding: "2rem" }}>
              <Spinner color="primary" size="sm" />
              <p style={{ marginTop: "0.5rem", color: "#64748b", fontSize: "0.85rem" }}>Cargando productos del pedido...</p>
            </div>
          ) : isOrderEditable(selectedOrder) ? (
            /* ==========================================
               VISTA EDITABLE: FILAS ULTRA COMPACTAS
               ========================================== */
            (() => {
              const query = lineFilter.trim().toLowerCase();
              const indexedLines = editLines.map((line, idx) => ({ ...line, originalIdx: idx }));
              const visibleLines = query
                ? indexedLines.filter(
                    (l) =>
                      (l.variant_name || "").toLowerCase().includes(query) ||
                      (l.variant_sku || "").toLowerCase().includes(query)
                  )
                : indexedLines;

              const totalUnits = editLines.reduce((sum, l) => sum + Number(l.quantity || 0), 0);

              return (
                <div>
                  {/* Encabezado de Productos y Buscador Rápido para cientos de ítems */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#1e293b" }}>
                      Productos ({editLines.length} ítems · {totalUnits} unds)
                    </span>
                    {editLines.length > 4 && (
                      <Input
                        bsSize="sm"
                        type="search"
                        placeholder="Buscar producto..."
                        value={lineFilter}
                        onChange={(e) => setLineFilter(e.target.value)}
                        style={{ maxWidth: "160px", fontSize: "0.78rem", height: "28px", padding: "0.2rem 0.5rem" }}
                      />
                    )}
                  </div>

                  {visibleLines.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "1.5rem", color: "#64748b", fontSize: "0.85rem" }}>
                      {editLines.length === 0 ? "No hay productos en el pedido." : "No se encontraron productos con ese filtro."}
                    </div>
                  ) : (
                    <div style={{ borderTop: "1px solid #f1f5f9" }}>
                      {visibleLines.map((line) => {
                        const lineTotal = Number(line.quantity || 0) * Number(line.unit_price || 0);
                        return (
                          <div
                            key={line.id || line.originalIdx}
                            style={{
                              padding: "0.4rem 0.2rem",
                              borderBottom: "1px solid #f1f5f9",
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.15rem",
                            }}
                          >
                            {/* Renglón 1: Consecutivo + Nombre + SKU */}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
                              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#1e293b", lineHeight: "1.25" }}>
                                <span style={{ color: "#94a3b8", fontSize: "0.75rem", marginRight: "4px" }}>
                                  {line.originalIdx + 1}.
                                </span>
                                {line.variant_name}
                              </span>
                              {line.variant_sku && (
                                <span style={{ fontSize: "0.72rem", color: "#64748b", whiteSpace: "nowrap" }}>
                                  {line.variant_sku}
                                </span>
                              )}
                            </div>

                            {/* Renglón 2: Selector Cantidad Compacto | Precio Unitario | Subtotal | Quitar */}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "2px" }}>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                                <button
                                  type="button"
                                  aria-label="Disminuir cantidad"
                                  onClick={() => handleLineQtyChange(line.originalIdx, -1)}
                                  style={{
                                    width: "26px",
                                    height: "26px",
                                    borderRadius: "4px",
                                    border: "1px solid #cbd5e1",
                                    background: "#f8fafc",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    fontSize: "1rem",
                                    fontWeight: "bold",
                                    color: "#334155",
                                    padding: 0,
                                  }}
                                >
                                  -
                                </button>
                                <span style={{ fontWeight: 700, fontSize: "0.85rem", minWidth: "26px", textAlign: "center" }}>
                                  {line.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Aumentar cantidad"
                                  onClick={() => handleLineQtyChange(line.originalIdx, 1)}
                                  style={{
                                    width: "26px",
                                    height: "26px",
                                    borderRadius: "4px",
                                    border: "1px solid #cbd5e1",
                                    background: "#f8fafc",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    fontSize: "1rem",
                                    fontWeight: "bold",
                                    color: "#334155",
                                    padding: 0,
                                  }}
                                >
                                  +
                                </button>
                                <span style={{ fontSize: "0.75rem", color: "#64748b", marginLeft: "4px" }}>
                                  x {format(line.unit_price)}
                                </span>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#1e293b" }}>
                                  {format(lineTotal)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLine(line.originalIdx)}
                                  title="Quitar ítem"
                                  style={{
                                    background: "none",
                                    border: "none",
                                    color: "#ef4444",
                                    cursor: "pointer",
                                    padding: "2px 4px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                  }}
                                >
                                  <BsTrash size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            /* ==========================================
               VISTA SOLO LECTURA: FILAS ULTRA COMPACTAS
               ========================================== */
            (() => {
              const rawLines = normalizeOrderLines(selectedOrder);
              const query = lineFilter.trim().toLowerCase();
              const visibleLines = query
                ? rawLines.filter(
                    (l) =>
                      (l.variant_name || "").toLowerCase().includes(query) ||
                      (l.variant_sku || "").toLowerCase().includes(query)
                  )
                : rawLines;

              const totalUnits = rawLines.reduce((sum, l) => sum + Number(l.quantity || 0), 0);

              return (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#1e293b" }}>
                      Productos ({rawLines.length} ítems · {totalUnits} unds)
                    </span>
                    {rawLines.length > 4 && (
                      <Input
                        bsSize="sm"
                        type="search"
                        placeholder="Buscar producto..."
                        value={lineFilter}
                        onChange={(e) => setLineFilter(e.target.value)}
                        style={{ maxWidth: "160px", fontSize: "0.78rem", height: "28px", padding: "0.2rem 0.5rem" }}
                      />
                    )}
                  </div>

                  {visibleLines.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "1.5rem", color: "#64748b", fontSize: "0.85rem" }}>
                      {rawLines.length === 0 ? "No hay productos en el pedido." : "No se encontraron productos con ese filtro."}
                    </div>
                  ) : (
                    <div style={{ borderTop: "1px solid #f1f5f9" }}>
                      {visibleLines.map((line, idx) => {
                        const lineTotal = Number(line.quantity || 0) * Number(line.unit_price || 0);
                        return (
                          <div
                            key={line.id || `${line.variant_sku || line.product_name}-${line.unit_price}`}
                            style={{
                              padding: "0.4rem 0.2rem",
                              borderBottom: "1px solid #f1f5f9",
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.15rem",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
                              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#1e293b", lineHeight: "1.25" }}>
                                <span style={{ color: "#94a3b8", fontSize: "0.75rem", marginRight: "4px" }}>
                                  {idx + 1}.
                                </span>
                                {line.variant_name}
                              </span>
                              {line.variant_sku && (
                                <span style={{ fontSize: "0.72rem", color: "#64748b", whiteSpace: "nowrap" }}>
                                  {line.variant_sku}
                                </span>
                              )}
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "2px" }}>
                              <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                                <strong>{line.quantity}</strong> unds x {format(line.unit_price)}
                              </span>
                              <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "#1e293b" }}>
                                {format(lineTotal)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </ModalBody>

        {/* ModalFooter Fijo/Sticky para móvil con Total siempre visible y acciones táctiles */}
        <ModalFooter
          style={{
            padding: "0.55rem 0.85rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #e2e8f0",
            background: "#ffffff",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "0.68rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Total</span>
            <span style={{ fontWeight: 800, fontSize: "1.15rem", color: "#4f46e5", lineHeight: "1.1" }}>
              {format(
                isOrderEditable(selectedOrder)
                  ? editLines.reduce((sum, l) => sum + Number(l.quantity || 0) * Number(l.unit_price || 0), 0)
                  : selectedOrder?.total || selectedOrder?.subtotal || 0
              )}
            </span>
          </div>

          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {selectedOrder && (
              <QuickReorderButton
                order={selectedOrder}
                onReordered={() => setIsDetailOpen(false)}
              />
            )}
            {isOrderEditable(selectedOrder) && (
              <Button
                color="primary"
                size="sm"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                style={{ fontWeight: 600, fontSize: "0.85rem", padding: "0.35rem 0.85rem" }}
              >
                {savingEdit ? "Guardando..." : "Guardar"}
              </Button>
            )}
            <Button
              color="secondary"
              outline
              size="sm"
              onClick={() => setIsDetailOpen(false)}
              disabled={savingEdit}
              style={{ fontSize: "0.85rem", padding: "0.35rem 0.75rem" }}
            >
              Cerrar
            </Button>
          </div>
        </ModalFooter>
      </Modal>

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
