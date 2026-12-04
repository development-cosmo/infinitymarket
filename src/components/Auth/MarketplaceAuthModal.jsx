/**
 * src/components/Auth/MarketplaceAuthModal.jsx
 * Modal de registro de datos de envío y contacto con React Hook Form + Zod.
 * Consume DIVIPOLA oficial desde UVA ERP Backend (geo/?country=CO y geo/?department=XX).
 */

import React, { useState } from "react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  FormGroup,
  Label,
  Button,
  Nav,
  NavItem,
  NavLink,
} from "reactstrap";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { customerGuestSchema, customerLoginSchema } from "@/utils/validationSchemas";
import { marketplaceService } from "@/api/marketplaceService";
import { useCart } from "@/hooks/useCart";

export function MarketplaceAuthModal({ isOpen, toggle, onSuccess }) {
  const { login, register } = useCart();
  const [activeTab, setActiveTab] = useState("guest"); // 'guest' | 'login'
  const [loading, setLoading] = useState(false);
  const [requireExplicitPassword, setRequireExplicitPassword] = useState(false);
  const [explicitPasswordError, setExplicitPasswordError] = useState("");

  // Formulario Invitado / Registro con React Hook Form + Zod
  const {
    register: formRegister,
    handleSubmit: handleGuestSubmit,
    watch: watchGuest,
    setValue: setGuestValue,
    formState: { errors: guestErrors },
    reset: resetGuestForm,
  } = useForm({
    resolver: zodResolver(customerGuestSchema),
    mode: "onTouched",
    defaultValues: {
      document: "",
      full_name: "",
      phone: "",
      department: "",
      city: "",
      address: "",
      email: "",
      notes: "",
    },
  });

  const selectedDepartment = watchGuest("department");

  // Consultas Geográficas DIVIPOLA (País fijo: Colombia "CO")
  const { data: departments = [], isLoading: loadingDepartments } = useQuery({
    queryKey: ["geo", "departments", "CO"],
    queryFn: () => marketplaceService.getDepartments("CO"),
    enabled: Boolean(isOpen),
    staleTime: 1000 * 60 * 60,
  });

  const { data: cities = [], isLoading: loadingCities } = useQuery({
    queryKey: ["geo", "cities", selectedDepartment],
    queryFn: () => marketplaceService.getCities(selectedDepartment),
    enabled: Boolean(isOpen && selectedDepartment),
    staleTime: 1000 * 60 * 60,
  });

  // Formulario Login con React Hook Form + Zod
  const {
    register: formLoginRegister,
    handleSubmit: handleLoginSubmitForm,
    formState: { errors: loginErrors },
    reset: resetLoginForm,
  } = useForm({
    resolver: zodResolver(customerLoginSchema),
    mode: "onTouched",
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Enviar Invitado / Registro
  const onGuestValid = async (data) => {
    setLoading(true);
    try {
      const deptCode = data.department.trim();
      const cityCode = data.city.trim();
      const selectedCityObj = cities.find((c) => String(c.code) === String(cityCode));
      const cityName = selectedCityObj?.name || "";

      const normalizedCity = cityName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      const fullAddress =
        cityName && !data.address.toLowerCase().includes(normalizedCity)
          ? `${data.address.trim()}, ${cityName}`
          : data.address.trim();

      // Descomponer Nombre y Apellido para el backend ERP
      const cleanFullName = (data.full_name || "").trim();
      const nameParts = cleanFullName.split(/\s+/);
      const firstName = nameParts[0] || "Cliente";
      const lastName = nameParts.slice(1).join(" ") || firstName;

      const cleanDoc = data.document.trim();
      const cleanEmail = (data.email || "").trim() || `${cleanDoc}@cliente.store`;

      const payload = {
        id_number: cleanDoc,
        first_name: firstName,
        last_name: lastName,
        email: cleanEmail,
        phone: data.phone.trim(),
        address: fullAddress,
        city: cityCode,
        department: deptCode,
        country: "CO",
        password: cleanDoc,
        notes: `${cityName ? `Municipio: ${cityName}` : ""}${
          data.notes ? `${cityName ? " - " : ""}${data.notes.trim()}` : ""
        }`,
      };

      let result;
      try {
        result = await register(payload);
      } catch (regErr) {
        // Fallback transparente: si el cliente ya está registrado en el ERP con este documento, intentar inicio de sesión
        const errMsg = JSON.stringify(regErr?.data || regErr?.message || "");
        if (errMsg.includes("registrad") || errMsg.includes("registered") || errMsg.includes("id_number")) {
          const loginResult = await login(cleanDoc, cleanDoc);
          if (loginResult?.success) {
            result = loginResult;
          } else {
            throw regErr;
          }
        } else {
          throw regErr;
        }
      }

      resetGuestForm();
      if (toggle) toggle();
      if (onSuccess) onSuccess(result?.user || result);
    } catch (error) {
      console.error("[MarketplaceAuthModal] Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Enviar Login (primero intenta cédula=contraseña; si falla solicita contraseña explícita)
  const onLoginValid = async (data) => {
    const cleanCedula = data.username.trim();
    if (requireExplicitPassword && !(data.password || "").trim()) {
      setExplicitPasswordError("Ingrese su contraseña");
      return;
    }

    setExplicitPasswordError("");
    setLoading(true);
    try {
      const passwordToUse = requireExplicitPassword ? data.password : cleanCedula;
      const result = await login(cleanCedula, passwordToUse);
      if (result?.success) {
        setRequireExplicitPassword(false);
        setExplicitPasswordError("");
        resetLoginForm();
        if (toggle) toggle();
        if (onSuccess) onSuccess(result.user);
      } else if (!requireExplicitPassword) {
        setRequireExplicitPassword(true);
      }
    } catch (error) {
      if (!requireExplicitPassword) {
        setRequireExplicitPassword(true);
      }
      console.error("[MarketplaceAuthModal] Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  const departmentField = formRegister("department");

  return (
    <Modal isOpen={isOpen} toggle={toggle} centered className="auth-modal-90">
      <style>{`.auth-modal-90 .form-control::placeholder { color: #94a3b8 !important; opacity: 0.45 !important; font-style: italic; }`}</style>
      <ModalHeader toggle={toggle} style={{ borderBottom: "1px solid #dee2e6", padding: "0.65rem 1rem" }}>
        <h5 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem", color: "rgb(72, 0, 78)" }}>
          {activeTab === "guest" ? "Datos de Envío y Contacto" : "Iniciar Sesión"}
        </h5>
      </ModalHeader>

      <div style={{ padding: "0.35rem 1rem 0" }}>
        <Nav tabs>
          <NavItem>
            <NavLink
              style={{
                cursor: "pointer",
                padding: "0.4rem 0.85rem",
                fontSize: "0.9rem",
                fontWeight: activeTab === "guest" ? 700 : 400,
                color: activeTab === "guest" ? "#36404b" : "#6c757d",
                borderBottom: activeTab === "guest" ? "3px solid #ffd814" : "none",
              }}
              active={activeTab === "guest"}
              onClick={() => setActiveTab("guest")}
            >
              Registrarse
            </NavLink>
          </NavItem>
          <NavItem>
            <NavLink
              style={{
                cursor: "pointer",
                padding: "0.4rem 0.85rem",
                fontSize: "0.9rem",
                fontWeight: activeTab === "login" ? 700 : 400,
                color: activeTab === "login" ? "#36404b" : "#6c757d",
                borderBottom: activeTab === "login" ? "3px solid #ffd814" : "none",
              }}
              active={activeTab === "login"}
              onClick={() => setActiveTab("login")}
            >
              Ya tengo cuenta
            </NavLink>
          </NavItem>
        </Nav>
      </div>

      <ModalBody style={{ padding: "0.75rem 1rem", overflowY: "auto" }}>
        {activeTab === "guest" ? (
          <form onSubmit={handleGuestSubmit(onGuestValid)} noValidate>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              <FormGroup style={{ marginBottom: "0.55rem" }}>
                <Label htmlFor="guest_document" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                  Cédula / NIT <span style={{ color: "red" }}>*</span>
                </Label>
                <input
                  id="guest_document"
                  type="text"
                  className={`form-control form-control-sm ${guestErrors.document ? "is-invalid" : ""}`}
                  placeholder="Ej. 1098765432"
                  {...formRegister("document")}
                />
                {guestErrors.document && (
                  <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                    {guestErrors.document.message}
                  </div>
                )}
              </FormGroup>

              <FormGroup style={{ marginBottom: "0.55rem" }}>
                <Label htmlFor="guest_phone" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                  WhatsApp / Celular <span style={{ color: "red" }}>*</span>
                </Label>
                <input
                  id="guest_phone"
                  type="tel"
                  className={`form-control form-control-sm ${guestErrors.phone ? "is-invalid" : ""}`}
                  placeholder="Ej. 3101234567"
                  {...formRegister("phone")}
                />
                {guestErrors.phone && (
                  <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                    {guestErrors.phone.message}
                  </div>
                )}
              </FormGroup>
            </div>

            <FormGroup style={{ marginBottom: "0.55rem" }}>
              <Label htmlFor="guest_full_name" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                Nombre y Apellido <span style={{ color: "red" }}>*</span>
              </Label>
              <input
                id="guest_full_name"
                type="text"
                className={`form-control form-control-sm ${guestErrors.full_name ? "is-invalid" : ""}`}
                placeholder="Ej. Carlos Pérez"
                {...formRegister("full_name")}
              />
              {guestErrors.full_name && (
                <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                  {guestErrors.full_name.message}
                </div>
              )}
            </FormGroup>

            {/* Selectores DIVIPOLA (País fijo: Colombia) */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              <FormGroup style={{ marginBottom: "0.55rem" }}>
                <Label htmlFor="guest_department" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                  Departamento <span style={{ color: "red" }}>*</span>
                </Label>
                <select
                  id="guest_department"
                  className={`form-select form-select-sm form-control form-control-sm ${guestErrors.department ? "is-invalid" : ""}`}
                  disabled={loadingDepartments}
                  {...departmentField}
                  onChange={(e) => {
                    departmentField.onChange(e);
                    setGuestValue("city", "", { shouldValidate: false });
                  }}
                >
                  <option value="">
                    {loadingDepartments ? "Cargando..." : "Seleccione departamento"}
                  </option>
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {guestErrors.department && (
                  <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                    {guestErrors.department.message}
                  </div>
                )}
              </FormGroup>

              <FormGroup style={{ marginBottom: "0.55rem" }}>
                <Label htmlFor="guest_city" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                  Municipio <span style={{ color: "red" }}>*</span>
                </Label>
                <select
                  id="guest_city"
                  className={`form-select form-select-sm form-control form-control-sm ${guestErrors.city ? "is-invalid" : ""}`}
                  disabled={!selectedDepartment || loadingCities}
                  {...formRegister("city")}
                >
                  <option value="">
                    {!selectedDepartment
                      ? "Seleccione departamento primero"
                      : loadingCities
                      ? "Cargando municipios..."
                      : "Seleccione municipio"}
                  </option>
                  {cities.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {guestErrors.city && (
                  <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                    {guestErrors.city.message}
                  </div>
                )}
              </FormGroup>
            </div>

            <FormGroup style={{ marginBottom: "0.55rem" }}>
              <Label htmlFor="guest_address" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                Dirección de Entrega <span style={{ color: "red" }}>*</span>
              </Label>
              <input
                id="guest_address"
                type="text"
                className={`form-control form-control-sm ${guestErrors.address ? "is-invalid" : ""}`}
                placeholder="Calle 35 # 12-40"
                {...formRegister("address")}
              />
              {guestErrors.address && (
                <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                  {guestErrors.address.message}
                </div>
              )}
            </FormGroup>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              <FormGroup style={{ marginBottom: "0.55rem" }}>
                <Label htmlFor="guest_email" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                  Correo (Opcional)
                </Label>
                <input
                  id="guest_email"
                  type="email"
                  className={`form-control form-control-sm ${guestErrors.email ? "is-invalid" : ""}`}
                  placeholder="ejemplo@correo.com"
                  {...formRegister("email")}
                />
                {guestErrors.email && (
                  <div style={{ color: "red", fontSize: "0.72rem", marginTop: 2 }}>
                    {guestErrors.email.message}
                  </div>
                )}
              </FormGroup>

              <FormGroup style={{ marginBottom: "0.55rem" }}>
                <Label htmlFor="guest_notes" style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: "0.15rem" }}>
                  Notas (Opcional)
                </Label>
                <input
                  id="guest_notes"
                  type="text"
                  className={`form-control form-control-sm ${guestErrors.notes ? "is-invalid" : ""}`}
                  placeholder="Portería, torre, apto"
                  {...formRegister("notes")}
                />
              </FormGroup>
            </div>

            <Button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                backgroundColor: "#ffd814",
                borderColor: "#ffd814",
                color: "#36404b",
                fontWeight: 700,
                padding: "0.55rem 1rem",
                marginTop: "0.35rem",
              }}
            >
              {loading ? "Procesando..." : "Confirmar"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmitForm(onLoginValid)} noValidate>
            <FormGroup>
              <Label htmlFor="login_username" style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                Cédula <span style={{ color: "red" }}>*</span>
              </Label>
              <input
                id="login_username"
                type="text"
                className={`form-control ${loginErrors.username ? "is-invalid" : ""}`}
                placeholder="Ej. 1098765432"
                readOnly={requireExplicitPassword}
                {...formLoginRegister("username")}
              />
              {loginErrors.username && (
                <div style={{ color: "red", fontSize: "0.8rem", marginTop: 4 }}>
                  {loginErrors.username.message}
                </div>
              )}
            </FormGroup>

            {requireExplicitPassword && (
              <FormGroup>
                <div
                  style={{
                    fontSize: "0.82rem",
                    color: "#475569",
                    backgroundColor: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "0.5rem",
                    padding: "0.55rem 0.75rem",
                    marginBottom: "0.65rem",
                  }}
                >
                  Si cambiaste tu contraseña, ingrésala a continuación para continuar.
                </div>
                <Label htmlFor="login_password" style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                  Contraseña <span style={{ color: "red" }}>*</span>
                </Label>
                <input
                  id="login_password"
                  type="password"
                  autoFocus
                  className={`form-control ${explicitPasswordError ? "is-invalid" : ""}`}
                  placeholder="Tu contraseña"
                  {...formLoginRegister("password")}
                />
                {explicitPasswordError && (
                  <div style={{ color: "red", fontSize: "0.8rem", marginTop: 4 }}>
                    {explicitPasswordError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRequireExplicitPassword(false);
                    setExplicitPasswordError("");
                    resetLoginForm();
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    marginTop: "0.45rem",
                    fontSize: "0.8rem",
                    color: "#4f46e5",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cambiar cédula
                </button>
              </FormGroup>
            )}

            <Button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                backgroundColor: "#ffd814",
                borderColor: "#ffd814",
                color: "#36404b",
                fontWeight: 700,
                padding: "0.6rem 1rem",
                marginTop: "0.5rem",
              }}
            >
              {loading ? "Iniciando sesión..." : "Entrar a mi Cuenta"}
            </Button>
          </form>
        )}
      </ModalBody>
    </Modal>
  );
}
