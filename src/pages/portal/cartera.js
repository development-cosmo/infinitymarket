import React from "react";
import Link from "next/link";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { useCart, useCustomerReceivables, useCustomerReceivablesSummary } from "@/hooks";
import { formatCurrency } from "@/utils/formatters";
import {
  Card,
  CardBody,
  Badge,
  Button,
  Spinner,
  Row,
  Col,
  Table,
} from "reactstrap";
import { BiArrowBack } from "react-icons/bi";
import { BsCreditCard, BsCheckCircle } from "react-icons/bs";

export default function CarteraPage() {
  const { isAuthenticated } = useCart();
  const { summary, isLoading: loadingSummary } = useCustomerReceivablesSummary({
    enabled: Boolean(isAuthenticated),
  });
  const { receivables, isLoading: loadingReceivables } = useCustomerReceivables({}, 1, {
    enabled: Boolean(isAuthenticated),
  });
  const loading = loadingSummary || loadingReceivables;

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "800px", margin: "1rem auto", padding: "0 1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
          <Link href="/portal" style={{ textDecoration: "none", color: "grey" }}>
            <BiArrowBack size={28} />
          </Link>
          <h4 style={{ margin: 0, fontWeight: "bold" }}>Mi Cartera / Estado de Cuenta</h4>
        </div>

        {!isAuthenticated ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "#fff", borderRadius: "0.75rem" }}>
            <p>Debes iniciar sesión para consultar tu estado de cartera.</p>
            <Link href="/portal">
              <Button color="primary">Ir al Portal</Button>
            </Link>
          </div>
        ) : loading ? (
          <div style={{ textAlign: "center", padding: "3rem" }}>
            <Spinner color="primary" />
            <p style={{ marginTop: "0.5rem", color: "#64748b" }}>Cargando estado de cuenta...</p>
          </div>
        ) : (
          <div>
            {/* Tarjetas de Resumen (Contrato canónico de MarketplaceReceivablesViewSet.summary) */}
            <Row style={{ marginBottom: "1.5rem" }}>
              <Col xs="6" sm="3" style={{ marginBottom: "0.5rem" }}>
                <Card style={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", textAlign: "center", padding: "0.75rem 0.25rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase" }}>Saldo Total</span>
                  <h6 style={{ margin: "4px 0 0 0", color: "#d97706", fontWeight: "bold" }}>
                    {formatCurrency(summary?.total_debt || 0)}
                  </h6>
                </Card>
              </Col>
              <Col xs="6" sm="3" style={{ marginBottom: "0.5rem" }}>
                <Card style={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", textAlign: "center", padding: "0.75rem 0.25rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase" }}>Por Vencer</span>
                  <h6 style={{ margin: "4px 0 0 0", color: "#059669", fontWeight: "bold" }}>
                    {formatCurrency(summary?.current_debt || 0)}
                  </h6>
                </Card>
              </Col>
              <Col xs="6" sm="3" style={{ marginBottom: "0.5rem" }}>
                <Card style={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", textAlign: "center", padding: "0.75rem 0.25rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase" }}>Vencido</span>
                  <h6 style={{ margin: "4px 0 0 0", color: "#dc2626", fontWeight: "bold" }}>
                    {formatCurrency(summary?.overdue_debt || 0)}
                  </h6>
                </Card>
              </Col>
              <Col xs="6" sm="3" style={{ marginBottom: "0.5rem" }}>
                <Card style={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", textAlign: "center", padding: "0.75rem 0.25rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase" }}>Cupo Libre</span>
                  <h6 style={{ margin: "4px 0 0 0", color: "#2563eb", fontWeight: "bold" }}>
                    {formatCurrency(summary?.available_credit ?? summary?.credit_limit ?? 0)}
                  </h6>
                </Card>
              </Col>
            </Row>

            {/* Listado de Facturas por Pagar */}
            <h6 style={{ fontWeight: "bold", marginBottom: "0.75rem" }}>Documentos Pendientes</h6>
            {receivables.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2.5rem 1rem", background: "#fff", borderRadius: "0.75rem", border: "1px dashed #cbd5e1" }}>
                <BsCheckCircle size={36} color="#10b981" />
                <h6 style={{ marginTop: "0.5rem", color: "#059669" }}>¡Estás al día!</h6>
                <p style={{ color: "#64748b", fontSize: "0.85rem", margin: 0 }}>
                  No tienes saldos pendientes de pago en tu cartera.
                </p>
              </div>
            ) : (
              <Table responsive bordered size="sm" style={{ background: "#fff", borderRadius: "0.5rem" }}>
                <thead style={{ background: "#f8fafc" }}>
                  <tr>
                    <th>Doc. / Factura</th>
                    <th>Emisión</th>
                    <th>Vencimiento</th>
                    <th style={{ textAlign: "right" }}>Saldo</th>
                    <th style={{ textAlign: "center" }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {receivables.map((rec) => {
                    const isOverdue = Boolean(rec.is_overdue);
                    const overdueDays = Math.abs(Number(rec.dias_vencimiento || 0));
                    return (
                      <tr key={rec.id}>
                        <td style={{ fontWeight: "bold" }}>{rec.display_number || rec.document_number}</td>
                        <td>{rec.date}</td>
                        <td>{rec.due_date || "Inmediato"}</td>
                        <td style={{ textAlign: "right", fontWeight: "bold", color: "#d97706" }}>
                          {formatCurrency(rec.balance)}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          {isOverdue ? (
                            <Badge color="danger">Vencido ({overdueDays}d)</Badge>
                          ) : (
                            <Badge color="success">Al día</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            )}
          </div>
        )}
      </div>

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
