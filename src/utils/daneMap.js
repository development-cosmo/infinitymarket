/**
 * src/utils/daneMap.js
 * Mapeo canónico de nombres de ciudades y municipios a códigos DANE oficiales (<= 10 caracteres).
 * Garantiza cumplimiento estricto con PublicCustomerRegisterSerializer en UVA ERP Backend.
 */

export const CITY_DANE_MAP = {
  "bucaramanga": { city: "68001", department: "68" },
  "floridablanca": { city: "68276", department: "68" },
  "giron": { city: "68307", department: "68" },
  "piedecuesta": { city: "68547", department: "68" },
  "bogota": { city: "11001", department: "11" },
  "bogota d.c.": { city: "11001", department: "11" },
  "medellin": { city: "05001", department: "05" },
  "cali": { city: "76001", department: "76" },
  "barranquilla": { city: "08001", department: "08" },
  "cucuta": { city: "54001", department: "54" },
  "cartagena": { city: "13001", department: "13" },
  "pereira": { city: "66001", department: "66" },
  "manizales": { city: "17001", department: "17" },
  "ibague": { city: "73001", department: "73" },
  "santa marta": { city: "47001", department: "47" },
  "villavicencio": { city: "50001", department: "50" },
  "pasto": { city: "52001", department: "52" },
  "monteria": { city: "23001", department: "23" },
  "valledupar": { city: "20001", department: "20" },
  "armenia": { city: "63001", department: "63" },
  "popayan": { city: "19001", department: "19" },
  "neiva": { city: "41001", department: "41" },
  "sincelejo": { city: "70001", department: "70" },
  "tunja": { city: "15001", department: "15" },
  "riohacha": { city: "44001", department: "44" },
  "barrancabermeja": { city: "68081", department: "68" },
  "san gil": { city: "68679", department: "68" },
  "socorro": { city: "68755", department: "68" },
};

export function resolveDaneCode(cityInput) {
  const rawCity = (cityInput || "Bucaramanga").trim();
  const normalized = rawCity
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const match = CITY_DANE_MAP[normalized] || { city: "68001", department: "68" };
  const cityCode = /^\d{1,10}$/.test(rawCity) ? rawCity : match.city;
  const deptCode = match.department || "68";

  return {
    rawCity,
    normalized,
    cityCode,
    deptCode,
  };
}
