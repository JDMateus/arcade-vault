// Compartido cliente/servidor: sin secretos.
export const CONTACT_LIMITS = {
  name: 80,
  email: 254,
  msg: 2000,
} as const;

export interface ContactFields {
  name: string;
  email: string;
  msg: string;
}

export type ContactErrorCode =
  | "VALIDATION" // falta un campo, email inválido o longitud excedida
  | "RATE_LIMIT" // superó 3 envíos / 10 min
  | "SEND_FAILED" // Resend devolvió error o lanzó excepción
  | "CONFIG"; // falta alguna variable de entorno

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | { status: "error"; code: ContactErrorCode; fields: ContactFields };

export const CONTACT_ERROR_LINES: Record<ContactErrorCode, string> = {
  VALIDATION: "DATOS INVÁLIDOS. REVISA NOMBRE, CORREO Y MENSAJE.",
  RATE_LIMIT: "DEMASIADOS MENSAJES. INTÉNTALO EN UNOS MINUTOS.",
  SEND_FAILED: "NO SE PUDO TRANSMITIR EL MENSAJE. INTÉNTALO DE NUEVO.",
  CONFIG: "SERVIDOR DE CORREO NO CONFIGURADO. INTÉNTALO MÁS TARDE.",
};
