/**
 * src/components/Portal/QuickReorderButton.jsx
 * Botón reutilizable y liviano para repetir un pedido anterior en un clic.
 */

import React from "react";
import { Button, Spinner } from "reactstrap";
import { BsArrowRepeat } from "react-icons/bs";
import { useQuickReorder } from "@/hooks/useQuickReorder";

export function QuickReorderButton({
  order,
  label = "Volver a pedir",
  size = "sm",
  onReordered,
  style,
}) {
  const { reorderFromOrder, reorderingOrderId } = useQuickReorder();
  const isThisLoading = Boolean(order?.id && reorderingOrderId === order.id);

  if (!order?.id) return null;

  return (
    <Button
      type="button"
      size={size}
      disabled={Boolean(reorderingOrderId)}
      onClick={(e) => {
        e.stopPropagation();
        reorderFromOrder(order, { onComplete: onReordered });
      }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.35rem",
        backgroundColor: "#ffd814",
        borderColor: "#ffd814",
        color: "#1e293b",
        fontWeight: 700,
        borderRadius: "0.45rem",
        boxShadow: "0 2px 5px rgba(0, 0, 0, 0.12)",
        ...style,
      }}
    >
      {isThisLoading ? <Spinner size="sm" /> : <BsArrowRepeat size={16} />}
      <span>{isThisLoading ? "Cargando..." : label}</span>
    </Button>
  );
}
