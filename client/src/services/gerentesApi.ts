import type { CreateGerenteDto, Gerente, UpdateGerenteDto } from "@/types/gerente";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
const BASE = `${API_URL}/gerentes`;

function authHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      msg = data?.message || msg;
    } catch {}
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

/** ------------ Adaptadores ------------ **/

// Lo que devuelve hoy el backend (según entity/servicio)
type RawGerente = {
  idGerente?: number;
  nombreGerente?: string | null;
  apellidoGerente?: string | null;
  telefonoGerente?: string | null;
  dni?: string | null;
  fechaAlta?: string | null;    // ej "25-10-21" o "2025-10-21"
  fechaUltUpd?: string | null;
  // a veces podrías tener variantes adicionales:
  id_gerente?: number;
  nombre_gerente?: string | null;
  apellido_gerente?: string | null;
  telefono_gerente?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  // email no está en la entidad de gerente: quedará vacío en la UI.
  email?: string | null;
  activo?: boolean | null;
  // 👇 **AGREGAR ESTO**: email anidado cuando viene por relación
  usuario?: {
    idUsuario?: number;
    email?: string | null;
  } | null;
};

function normalizeDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const s = String(value);

  // Si ya es ISO o una fecha parseable:
  const d1 = new Date(s);
  if (!Number.isNaN(d1.getTime())) return d1.toISOString();

  // Formatos dd-mm-yy o dd-mm-yyyy
  const m = s.match(/^(\d{2})[/-](\d{2})[/-](\d{2,4})$/);
  if (m) {
    const [, dd, mm, yy] = m;
    const yyyy = yy.length === 2 ? (Number(yy) > 70 ? `19${yy}` : `20${yy}`) : yy;
    const iso = `${yyyy}-${mm}-${dd}T00:00:00Z`;
    const d2 = new Date(iso);
    if (!Number.isNaN(d2.getTime())) return d2.toISOString();
  }
  return undefined;
}

function fromServer(raw: RawGerente): Gerente {
  return {
    id: raw.idGerente ?? raw.id_gerente ?? 0,
    nombre: raw.nombreGerente ?? raw.nombre_gerente ?? "",
    apellido: raw.apellidoGerente ?? raw.apellido_gerente ?? "",
    telefono: raw.telefonoGerente ?? raw.telefono_gerente ?? "",
    dni: raw.dni ?? "",
    email: raw.email ?? raw.usuario?.email ?? "",       // la entidad no lo trae; quedará vacío
    activo: raw.activo ?? true,           // la entidad no tiene “activo”; default false
    createdAt: normalizeDate(raw.createdAt ?? raw.fechaAlta),
    updatedAt: normalizeDate(raw.updatedAt ?? raw.fechaUltUpd),
  };
}

// Lo que espera tu CreateGerenteDto/UpdateGerenteDto en el backend
function toServer(dto: CreateGerenteDto | UpdateGerenteDto) {
  return {
    nombre: dto.nombre,
    apellido: dto.apellido,
    telefono: dto.telefono,
    dni: dto.dni,
    email: (dto as any).email,       // opcional en tu UI; DTO lo pide
    contraseña: (dto as any).contraseña, // SOLO en create (si no lo pasás, ignóralo)
  };
}

/** ------------ Endpoints ------------ **/

export async function listGerentes(): Promise<Gerente[]> {
  const res = await fetch(BASE, { headers: authHeaders() });
  const data = await handle<RawGerente[]>(res);
  return data.map(fromServer);
}

export async function getGerente(id: number): Promise<Gerente> {
  const res = await fetch(`${BASE}/${id}`, { headers: authHeaders() });
  const data = await handle<RawGerente>(res);
  return fromServer(data);
}

export async function createGerente(dto: CreateGerenteDto): Promise<Gerente> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(toServer(dto)),
  });
  const data = await handle<RawGerente>(res);
  return fromServer(data);
}

// ⚠️ En tu controller UPDATE/DELETE están comentados.
// Si no existen, estas funciones arrojarán error 404.
export async function updateGerente(id: number, dto: UpdateGerenteDto): Promise<Gerente> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(toServer(dto)),
  });
  const data = await handle<RawGerente>(res);
  return fromServer(data);
}

export async function removeGerente(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      msg = data?.message || msg;
    } catch {}
    throw new Error(msg);
  }
}
