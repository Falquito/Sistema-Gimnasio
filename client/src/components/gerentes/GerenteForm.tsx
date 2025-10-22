import { useEffect, useState } from "react";
import type { CreateGerenteDto, Gerente } from "@/types/gerente";

type Props = {
  initial?: Gerente | null;        // null = alta
  onCancel: () => void;
  onSubmit: (data: CreateGerenteDto) => Promise<void> | void;
};

export default function GerenteForm({ initial, onCancel, onSubmit }: Props) {
  const [form, setForm] = useState<CreateGerenteDto>({
    nombre: "",
    apellido: "",
    email: "",
    telefono: "",
    dni: "",
    activo: true,
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (initial) {
      setForm({
        nombre: initial.nombre ?? "",
        apellido: initial.apellido ?? "",
        email: initial.email ?? "",
        telefono: initial.telefono ?? "",
        dni: initial.dni ?? "",
        activo: initial.activo ?? true,
      });
    }
  }, [initial]);

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as any;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await onSubmit(form);
    } catch (error: any) {
      setErr(error?.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1">Nombre</label>
          <input
            name="nombre"
            value={form.nombre}
            onChange={handle}
            required
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Apellido</label>
          <input
            name="apellido"
            value={form.apellido}
            onChange={handle}
            required
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Email</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handle}
            required
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Teléfono</label>
          <input
            name="telefono"
            value={form.telefono ?? ""}
            onChange={handle}
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">DNI</label>
          <input
            name="dni"
            value={form.dni ?? ""}
            onChange={handle}
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>
        <div className="flex items-center gap-2 pt-6">
          <input
            id="activo"
            type="checkbox"
            name="activo"
            checked={!!form.activo}
            onChange={handle}
            className="h-4 w-4"
          />
          <label htmlFor="activo">Activo</label>
        </div>
      </div>

      {err && <p className="text-sm text-red-600">{err}</p>}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-emerald-600 text-white disabled:opacity-60"
        >
          {loading ? "Guardando..." : initial ? "Guardar cambios" : "Crear"}
        </button>
      </div>
    </form>
  );
}
