import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { useCart } from "@/hooks/useCart";
import { useCheckout } from "@/hooks/useCheckout";
import { marketplaceService } from "@/api/marketplaceService";
import {
  Card,
  CardBody,
  FormGroup,
  Label,
  Input,
  Button,
  Badge,
} from "reactstrap";
import { BiArrowBack } from "react-icons/bi";
import {
  BsPerson,
  BsGeoAlt,
  BsPlusCircle,
  BsTelephone,
  BsEnvelope,
  BsShieldLock,
  BsBuilding,
  BsCheckCircle,
} from "react-icons/bs";
import { toast } from "sonner";

export default function PerfilPage() {
  const { isAuthenticated, user, updateUser } = useCart();
  const { addresses, addAddress, isAddingAddress, isLoadingAddresses } = useCheckout();
  const [loading, setLoading] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);

  // Ubicación del perfil principal según contrato canónico del backend
  const [profileDepartment, setProfileDepartment] = useState(user?.department_code || "");
  const [profileCity, setProfileCity] = useState(user?.city_code || "");

  // Ubicación de nueva sede
  const [branchDepartment, setBranchDepartment] = useState("");
  const [branchCity, setBranchCity] = useState("");

  const [newBranchData, setNewBranchData] = useState({
    name: "",
    address: "",
    phone: "",
  });

  const [formData, setFormData] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    id_number: user?.id_number || "",
    phone: user?.phone || "",
    email: user?.email || "",
    address: user?.address || "",
  });

  // Sincronización estricta con el objeto canónico user
  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        id_number: user.id_number || "",
        phone: user.phone || "",
        email: user.email || "",
        address: user.address || "",
      });
      setProfileDepartment(user.department_code || "");
      setProfileCity(user.city_code || "");
    }
  }, [user]);

  // Consultas Geográficas (Idéntico al Marketplace de erp_webapp_cosmo_front)
  const { data: departments = [] } = useQuery({
    queryKey: ["geo", "departments", "CO"],
    queryFn: () => marketplaceService.getDepartments("CO"),
    staleTime: 1000 * 60 * 60,
  });

  const { data: profileCities = [] } = useQuery({
    queryKey: ["geo", "cities", profileDepartment],
    queryFn: () => marketplaceService.getCities(profileDepartment),
    enabled: Boolean(profileDepartment),
    staleTime: 1000 * 60 * 60,
  });

  const { data: branchCities = [] } = useQuery({
    queryKey: ["geo", "cities", branchDepartment],
    queryFn: () => marketplaceService.getCities(branchDepartment),
    enabled: Boolean(branchDepartment),
    staleTime: 1000 * 60 * 60,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await marketplaceService.updateProfile({
        ...formData,
        country: "CO",
        department: profileDepartment,
        city: profileCity,
      });
      if (res?.user) {
        const primaryBranch = res.user.branches?.[0];
        updateUser({
          ...res.user,
          address: primaryBranch ? primaryBranch.address : formData.address,
          phone: primaryBranch ? primaryBranch.phone : formData.phone,
          department_code: primaryBranch ? primaryBranch.department_code : profileDepartment,
          city_code: primaryBranch ? primaryBranch.city_code : profileCity,
          city_name: primaryBranch ? primaryBranch.city_name : "",
        });
      }
      toast.success("¡Datos actualizados correctamente!");
    } catch (err) {
      toast.error(err?.data?.detail || err?.message || "Error al actualizar datos de perfil");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    if (!newBranchData.address.trim()) {
      toast.warning("Por favor ingrese la dirección");
      return;
    }
    if (!branchCity) {
      toast.warning("Por favor seleccione el departamento y municipio");
      return;
    }
    try {
      await addAddress({
        branch_name: newBranchData.name.trim() || "Sucursal / Despacho",
        address: newBranchData.address.trim(),
        country: "CO",
        department: branchDepartment,
        city: branchCity,
        phone: newBranchData.phone.trim() || formData.phone || "",
      });
      setNewBranchData({ name: "", address: "", phone: "" });
      setBranchDepartment("");
      setBranchCity("");
      setShowAddAddress(false);
      toast.success("Dirección agregada exitosamente");
    } catch {
      // Error ya notificado por useCheckout.addAddressMutation.onError
    }
  };

  // Iniciales para el avatar circular móvil
  const userInitials = (
    (formData.first_name?.[0] || "") + (formData.last_name?.[0] || formData.first_name?.[1] || "")
  ).toUpperCase() || "CL";

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "560px", margin: "0.5rem auto 2rem", padding: "0 0.75rem" }}>
        {/* Barra superior de navegación móvil */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
          <Link href="/portal" style={{ textDecoration: "none", color: "#64748b", display: "flex", alignItems: "center" }}>
            <BiArrowBack size={26} />
          </Link>
          <h4 style={{ margin: 0, fontWeight: 800, fontSize: "1.25rem", color: "#1e293b" }}>Mi Perfil</h4>
        </div>

        {!isAuthenticated ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "#fff", borderRadius: "0.75rem", border: "1px solid #e2e8f0" }}>
            <BsPerson size={48} color="#94a3b8" />
            <h6 style={{ marginTop: "1rem", color: "#334155" }}>Inicia sesión para gestionar tu cuenta</h6>
            <p style={{ color: "#64748b", fontSize: "0.85rem", marginBottom: "1.25rem" }}>
              Consulta tus datos de facturación, pedidos y direcciones de despacho.
            </p>
            <Link href="/portal">
              <Button color="primary" style={{ padding: "0.5rem 1.5rem", fontWeight: 600 }}>Ir al Portal</Button>
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {/* Tarjeta de Encabezado / Avatar Móvil */}
            <div
              style={{
                background: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
                borderRadius: "0.85rem",
                padding: "1rem 1.1rem",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                gap: "0.85rem",
                boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "1.25rem",
                  color: "#ffffff",
                  flexShrink: 0,
                  boxShadow: "0 2px 6px rgba(0, 0, 0, 0.2)",
                }}
              >
                {userInitials}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <h5 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem", color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {formData.first_name || "Cliente"} {formData.last_name || ""}
                  </h5>
                  <Badge color="success" pill style={{ fontSize: "0.65rem", padding: "0.25rem 0.5rem" }}>
                    Activo
                  </Badge>
                </div>
                <div style={{ fontSize: "0.8rem", color: "#94a3b8", marginTop: "2px" }}>
                  NIT/Doc: {formData.id_number || "No registrado"}
                </div>
              </div>
            </div>

            {/* Sección 1: Datos Personales y de Contacto */}
            <Card style={{ borderRadius: "0.85rem", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
              <CardBody style={{ padding: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.75rem", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.4rem" }}>
                  <BsPerson color="#4f46e5" size={18} />
                  <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "#1e293b" }}>Datos de Cuenta</span>
                </div>

                <form onSubmit={handleSubmit}>
                  {/* Documento (Solo Lectura con candado) */}
                  <FormGroup style={{ marginBottom: "0.65rem" }}>
                    <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px", display: "flex", alignItems: "center", gap: "4px" }}>
                      <BsShieldLock size={12} /> Documento / NIT (Registrado en ERP)
                    </Label>
                    <Input
                      value={formData.id_number}
                      disabled
                      style={{ background: "#f8fafc", color: "#64748b", fontSize: "0.88rem", height: "38px", border: "1px solid #e2e8f0" }}
                    />
                  </FormGroup>

                  {/* Nombre y Apellido en 2 columnas compactas */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.65rem" }}>
                    <FormGroup style={{ margin: 0 }}>
                      <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px" }}>Nombre *</Label>
                      <Input
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleChange}
                        required
                        style={{ fontSize: "0.88rem", height: "38px" }}
                      />
                    </FormGroup>
                    <FormGroup style={{ margin: 0 }}>
                      <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px" }}>Apellido</Label>
                      <Input
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleChange}
                        style={{ fontSize: "0.88rem", height: "38px" }}
                      />
                    </FormGroup>
                  </div>

                  {/* Teléfono y Correo */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.65rem" }}>
                    <FormGroup style={{ margin: 0 }}>
                      <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px", display: "flex", alignItems: "center", gap: "4px" }}>
                        <BsTelephone size={11} /> Teléfono *
                      </Label>
                      <Input
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                        placeholder="Ej. 310..."
                        style={{ fontSize: "0.88rem", height: "38px" }}
                      />
                    </FormGroup>
                    <FormGroup style={{ margin: 0 }}>
                      <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px", display: "flex", alignItems: "center", gap: "4px" }}>
                        <BsEnvelope size={11} /> Correo
                      </Label>
                      <Input
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="correo@ejemplo.com"
                        style={{ fontSize: "0.88rem", height: "38px" }}
                      />
                    </FormGroup>
                  </div>

                  {/* Dirección Principal */}
                  <FormGroup style={{ marginBottom: "0.65rem" }}>
                    <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px", display: "flex", alignItems: "center", gap: "4px" }}>
                      <BsGeoAlt size={11} /> Dirección Principal *
                    </Label>
                    <Input
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      placeholder="Calle / Carrera / Número / Barrio"
                      style={{ fontSize: "0.88rem", height: "38px" }}
                    />
                  </FormGroup>

                  {/* Departamento y Municipio como Selectores estilo Marketplace */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.9rem" }}>
                    <FormGroup style={{ margin: 0 }}>
                      <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px" }}>
                        Departamento *
                      </Label>
                      <Input
                        type="select"
                        value={profileDepartment}
                        onChange={(e) => {
                          setProfileDepartment(e.target.value);
                          setProfileCity("");
                        }}
                        style={{ fontSize: "0.85rem", height: "38px" }}
                      >
                        <option value="">Seleccionar</option>
                        {departments.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.name}
                          </option>
                        ))}
                      </Input>
                    </FormGroup>

                    <FormGroup style={{ margin: 0 }}>
                      <Label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginBottom: "3px" }}>
                        Municipio / Ciudad *
                      </Label>
                      <Input
                        type="select"
                        value={profileCity}
                        disabled={!profileDepartment}
                        onChange={(e) => setProfileCity(e.target.value)}
                        style={{ fontSize: "0.85rem", height: "38px" }}
                      >
                        <option value="">{profileDepartment ? "Seleccionar Ciudad" : "Elige Depto primero"}</option>
                        {profileCities.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </Input>
                    </FormGroup>
                  </div>

                  <Button
                    color="primary"
                    block
                    type="submit"
                    disabled={loading}
                    style={{
                      height: "42px",
                      fontWeight: 700,
                      fontSize: "0.9rem",
                      borderRadius: "0.5rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                    }}
                  >
                    <BsCheckCircle size={15} /> {loading ? "Guardando..." : "Guardar Cambios"}
                  </Button>
                </form>
              </CardBody>
            </Card>

            {/* Sección 2: Sedes y Direcciones de Entrega */}
            <Card style={{ borderRadius: "0.85rem", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
              <CardBody style={{ padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.4rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <BsBuilding color="#2563eb" size={17} />
                    <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "#1e293b" }}>Sedes de Entrega</span>
                  </div>
                  <Button
                    color="primary"
                    outline
                    size="sm"
                    onClick={() => setShowAddAddress((prev) => !prev)}
                    style={{ fontSize: "0.78rem", padding: "0.25rem 0.6rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", borderRadius: "0.35rem" }}
                  >
                    <BsPlusCircle size={13} /> {showAddAddress ? "Cancelar" : "Nueva Sede"}
                  </Button>
                </div>

                {/* Formulario desplegable para nueva sede con selectores de geografía estilo Marketplace */}
                {showAddAddress && (
                  <div
                    style={{
                      background: "#f8fafc",
                      padding: "0.75rem",
                      borderRadius: "0.5rem",
                      marginBottom: "0.85rem",
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "#1e293b", display: "block", marginBottom: "0.5rem" }}>
                      Agregar Punto de Despacho
                    </span>
                    <form onSubmit={handleCreateAddress}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", marginBottom: "0.4rem" }}>
                        <Input
                          bsSize="sm"
                          placeholder="Nombre (ej. Bodega Norte) *"
                          value={newBranchData.name}
                          onChange={(e) => setNewBranchData((prev) => ({ ...prev, name: e.target.value }))}
                          required
                          style={{ fontSize: "0.8rem", height: "34px" }}
                        />
                        <Input
                          bsSize="sm"
                          placeholder="Teléfono"
                          value={newBranchData.phone}
                          onChange={(e) => setNewBranchData((prev) => ({ ...prev, phone: e.target.value }))}
                          style={{ fontSize: "0.8rem", height: "34px" }}
                        />
                      </div>

                      <Input
                        bsSize="sm"
                        placeholder="Dirección completa *"
                        value={newBranchData.address}
                        onChange={(e) => setNewBranchData((prev) => ({ ...prev, address: e.target.value }))}
                        required
                        style={{ fontSize: "0.8rem", height: "34px", marginBottom: "0.4rem" }}
                      />

                      {/* Selectores Geográficos de Departamento y Municipio */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", marginBottom: "0.5rem" }}>
                        <Input
                          bsSize="sm"
                          type="select"
                          value={branchDepartment}
                          onChange={(e) => {
                            setBranchDepartment(e.target.value);
                            setBranchCity("");
                          }}
                          style={{ fontSize: "0.8rem", height: "34px" }}
                        >
                          <option value="">Depto *</option>
                          {departments.map((d) => (
                            <option key={d.code} value={d.code}>
                              {d.name}
                            </option>
                          ))}
                        </Input>

                        <Input
                          bsSize="sm"
                          type="select"
                          value={branchCity}
                          disabled={!branchDepartment}
                          onChange={(e) => setBranchCity(e.target.value)}
                          style={{ fontSize: "0.8rem", height: "34px" }}
                        >
                          <option value="">{branchDepartment ? "Municipio *" : "Elige Depto"}</option>
                          {branchCities.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.name}
                            </option>
                          ))}
                        </Input>
                      </div>

                      <Button
                        color="success"
                        size="sm"
                        block
                        type="submit"
                        disabled={isAddingAddress}
                        style={{ fontWeight: 600, fontSize: "0.8rem", height: "34px" }}
                      >
                        {isAddingAddress ? "Guardando en ERP..." : "Guardar Dirección"}
                      </Button>
                    </form>
                  </div>
                )}

                {/* Lista de Sedes registradas */}
                {isLoadingAddresses ? (
                  <p style={{ color: "#64748b", fontSize: "0.82rem", margin: "0.5rem 0", textAlign: "center" }}>
                    Cargando direcciones registradas...
                  </p>
                ) : addresses.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "1rem 0.5rem", color: "#94a3b8" }}>
                    <BsGeoAlt size={26} color="#cbd5e1" />
                    <p style={{ fontSize: "0.8rem", margin: "0.35rem 0 0 0" }}>
                      No tienes sedes adicionales. Se despachará a tu dirección principal.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                    {addresses.map((item, idx) => (
                      <div
                        key={item.id || item.address || item.branch_name}
                        style={{
                          padding: "0.5rem 0.65rem",
                          background: "#f8fafc",
                          borderRadius: "0.45rem",
                          border: "1px solid #e2e8f0",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <BsGeoAlt size={13} style={{ color: "#2563eb", flexShrink: 0 }} />
                            <strong style={{ fontSize: "0.85rem", color: "#1e293b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {item.branch_name || item.name || `Sede #${idx + 1}`}
                            </strong>
                            {(item.is_default || idx === 0) && (
                              <Badge color="info" pill style={{ fontSize: "0.62rem", padding: "0.15rem 0.4rem" }}>
                                Principal
                              </Badge>
                            )}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px", paddingLeft: "1.2rem" }}>
                            {item.address} {item.city_name || item.city ? `(${item.city_name || item.city})` : ""}
                            {item.phone && ` · Tel: ${item.phone}`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        )}
      </div>

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
