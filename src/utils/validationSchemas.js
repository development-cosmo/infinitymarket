/**
 * src/utils/validationSchemas.js
 * Esquemas de validación Zod conforme a las reglas de arquitectura UVA Front.
 */

import { z } from "zod";

export const customerGuestSchema = z.object({
  document: z
    .string({ required_error: "Ingrese su documento de identidad o NIT" })
    .trim()
    .min(5, "El documento o NIT debe tener al menos 5 caracteres")
    .max(20, "El documento no puede superar 20 caracteres"),
  full_name: z
    .string({ required_error: "Ingrese su nombre y apellido" })
    .trim()
    .min(3, "Por favor ingrese su nombre y apellido completo (mínimo 3 caracteres)")
    .max(100, "El nombre es demasiado largo"),
  phone: z
    .string({ required_error: "Ingrese su número de WhatsApp o celular" })
    .trim()
    .min(7, "Ingrese un número de teléfono o celular válido (mínimo 7 dígitos)")
    .max(20, "Número de teléfono demasiado largo"),
  department: z
    .string({ required_error: "Seleccione su departamento" })
    .trim()
    .min(1, "Seleccione su departamento"),
  city: z
    .string({ required_error: "Seleccione su municipio" })
    .trim()
    .min(1, "Seleccione su municipio"),
  address: z
    .string({ required_error: "Ingrese su dirección de entrega" })
    .trim()
    .min(5, "Por favor ingrese la dirección de entrega completa (mínimo 5 caracteres)"),
  email: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "Ingrese un correo electrónico válido",
    }),
  notes: z
    .string()
    .trim()
    .max(250, "Las notas no pueden superar 250 caracteres")
    .optional()
    .or(z.literal("")),
});

export const customerLoginSchema = z.object({
  username: z
    .string({ required_error: "Ingrese su cédula" })
    .trim()
    .min(3, "Ingrese una cédula válida"),
  password: z
    .string()
    .optional()
    .or(z.literal("")),
});
