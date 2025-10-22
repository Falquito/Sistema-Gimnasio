import { apiFetch } from "../lib/api";

export type RecepcionistaItem = {
  idRecepcionista: number;
  nombreRecepcionista: string;
  apellidoRecepcionista: string;
  dni: string;
  telefonoRecepcionista?: string | null;
  fechaAlta?: string | null;
  fechaUltUpd?: string | null;
  estado?: boolean;
  idUsuario?: {
    idUsuario?: number;
    email?: string;
  } | null;
};

export type CrearRecepcionistaBody = {
  nombre: string;
  apellido: string;
  dni: string;          // sin puntos/guiones
  telefono: string;     // puede incluir +
  email: string;        // va a Usuario
  password: string;     // va a Usuario (se hashea en el back)
  fecha_alta?: string | null;     // ISO YYYY-MM-DD
  fecha_ult_upd?: string | null;  // ISO YYYY-MM-DD
};

export async function listarRecepcionistas(): Promise<RecepcionistaItem[]> {
  return apiFetch("/recepcionista");
}

export async function getRecepcionistaById(id: number): Promise<RecepcionistaItem> {
  return apiFetch(`/recepcionista/${id}`);
}

export async function crearRecepcionista(body: CrearRecepcionistaBody) {
  // completar fechas si no vienen
  const hoy = new Date().toISOString().split("T")[0]; // "YYYY-MM-DD"

  // normalizaciones mínimas
  const dniSoloDigitos = (body.dni ?? "").replace(/\D/g, "");
  const telNormalizado = (() => {
    const keepPlus = (body.telefono ?? "").trim().startsWith("+");
    const digits = (body.telefono ?? "").replace(/[^\d]/g, "");
    return (keepPlus ? "+" : "") + digits;
  })();

  const payload = {
    ...body,
    dni: dniSoloDigitos,
    telefono: telNormalizado,
    fecha_alta: body.fecha_alta ?? hoy,
    fecha_ult_upd: body.fecha_ult_upd ?? hoy,
  };

  const rec = await apiFetch("/recepcionista", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  // Aseguramos que el email esté disponible para la UI, aunque el back no lo serialice
  const conEmail: RecepcionistaItem = {
    ...rec,
    idUsuario: { ...(rec?.idUsuario ?? {}), email: body.email },
  };

  return conEmail;
}
