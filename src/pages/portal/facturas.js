import React, { useState } from "react";
import Link from "next/link";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { useCart, useCustomerInvoices } from "@/hooks";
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
} from "reactstrap";
import { BiArrowBack } from "react-icons/bi";
import { BsReceipt, BsEye } from "react-icons/bs";

export default function FacturasPage() {
  const { isAuthenticated } = useCart();
  const { invoices, isLoading: loading } = useCustomerInvoices({}, 1, {
    enabled: Boolean(isAuthenticated),
  });
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const openDetail = (inv) => {
    setSelectedInvoice(inv);
    setIsDetailOpen(true);
  };

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "800px", margin: "1rem auto", padding: "0 1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
          <Link href="/portal" style={{ textDecoration: "none", color: "grey" }}>
            <BiArrowBack size={28} />
          </Link>
          <h4 style={{ margin: 0, fontWeight: "bold" }}>Mis Facturas</h4>
        </div>

        {!isAuthenticated ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "#fff", borderRadius: "0.75rem" }}>
            <p>Debes iniciar sesión para consultar tus facturas.</p>
            <Link href="/portal">
              <Button color="primary">Ir al Portal</Button>
            </Link>
          </div>
        ) : loading ? (
          <div style={{ textAlign: "center", padding: "3rem" }}>
            <Spinner color="primary" />
            <p style={{ marginTop: "0.5rem", color: "#64748b" }}>Cargando facturas...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "#fff", borderRadius: "0.75rem", border: "1px dashed #cbd5e1" }}>
            <BsReceipt size={40} color="#94a3b8" />
            <h6 style={{ marginTop: "1rem" }}>No se encontraron facturas emitidas</h6>
            <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
              Tus facturas legales electrónicas aparecerán aquí una vez aprobadas y facturadas por la empresa.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {invoices.map((inv) => {
              const invNum = `${inv.type}-${inv.number}`;
              const isCancelled = inv.status === "CANCELLED";

              return (
                <Card key={inv.id} style={{ borderRadius: "0.75rem", border: "1px solid #e2e8f0" }}>
                  <CardBody style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{ fontWeight: "bold", fontSize: "1rem" }}>{invNum}</span>
                        <Badge color={isCancelled ? "danger" : "success"}>
                          {inv.status_display || inv.status}
                        </Badge>
                      </div>
                      <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                        Fecha: {inv.date}
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: "bold", fontSize: "1.1rem", color: "#059669" }}>
                          {formatCurrency(inv.total)}
                        </div>
                      </div>
                      <Button color="secondary" outline size="sm" onClick={() => openDetail(inv)}>
                        <BsEye size={16} /> Ver
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Detalle de Factura */}
      <Modal centered isOpen={isDetailOpen} toggle={() => setIsDetailOpen(false)} size="lg">
        <ModalHeader toggle={() => setIsDetailOpen(false)}>
          Factura: {selectedInvoice ? `${selectedInvoice.type}-${selectedInvoice.number}` : ""}
        </ModalHeader>
        <ModalBody>
          <div style={{ marginBottom: "1rem" }}>
            <p style={{ margin: 0, fontSize: "0.9rem" }}><strong>Fecha:</strong> {selectedInvoice?.date}</p>
            <p style={{ margin: 0, fontSize: "0.9rem" }}><strong>Vencimiento:</strong> {selectedInvoice?.due_date || "N/A"}</p>
            <p style={{ margin: 0, fontSize: "0.9rem" }}><strong>Estado:</strong> {selectedInvoice?.status_display || selectedInvoice?.status}</p>
          </div>

          <Table responsive bordered size="sm">
            <thead style={{ background: "#f8fafc" }}>
              <tr>
                <th>Ítem / Concepto</th>
                <th style={{ textAlign: "center" }}>Cant.</th>
                <th style={{ textAlign: "right" }}>Precio</th>
                <th style={{ textAlign: "right" }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(selectedInvoice?.lines || []).map((item) => (
                <tr key={item.id}>
                  <td>{item.product_name}</td>
                  <td style={{ textAlign: "center" }}>{Number(item.quantity)}</td>
                  <td style={{ textAlign: "right" }}>{formatCurrency(item.unit_price)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{formatCurrency(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          <div style={{ textAlign: "right", marginTop: "1rem" }}>
            <h5>Total: <span style={{ color: "#059669" }}>{formatCurrency(selectedInvoice?.total)}</span></h5>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" size="sm" onClick={() => setIsDetailOpen(false)}>
            Cerrar
          </Button>
        </ModalFooter>
      </Modal>

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
