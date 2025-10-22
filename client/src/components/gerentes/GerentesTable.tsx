import { useMemo, useState } from "react";
import { Mail, Phone, Edit3, Trash2, User, Users, Search, IdCard } from "lucide-react";
import type { Gerente } from "@/types/gerente";

type Props = {
  gerentes: Gerente[];
  onEditar: (g: Gerente) => void;
  onEliminar: (id: number) => void;
};

export default function GerentesTable({ gerentes, onEditar, onEliminar }: Props) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return gerentes.filter((g) =>
      !term ||
      g.nombre.toLowerCase().includes(term) ||
      g.apellido.toLowerCase().includes(term) ||
      (g.email ?? "").toLowerCase().includes(term) ||
      (g.dni ?? "").toLowerCase().includes(term)
    );
  }, [search, gerentes]);

  const initials = (n?: string, a?: string) =>
    ((n?.[0] ?? "") + (a?.[0] ?? "")).toUpperCase() || "G";

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <User className="w-6 h-6 text-emerald-600" />
            Registro de Gerentes
          </h2>
          <p className="text-gray-600 text-sm mt-1">
            {filtered.length} {filtered.length === 1 ? "gerente encontrado" : "gerentes encontrados"}
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por nombre, apellido, email o DNI"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm text-gray-700"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-900 text-lg font-medium mb-2">No se encontraron gerentes</p>
          <p className="text-gray-500 text-sm max-w-md mx-auto">
            No hay gerentes que coincidan con tu búsqueda.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Gerente</th>
                <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Información Personal</th>
                <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Contacto</th>
                <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Estado</th>
                <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g) => (
                <tr key={g.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  {/* Col 1: Identidad */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                        {initials(g.nombre, g.apellido)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {g.apellido}, {g.nombre}
                        </p>
                        <p className="text-gray-500 text-xs flex items-center gap-1">
                          <IdCard className="w-3.5 h-3.5" />
                          DNI: {g.dni ?? "—"}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Col 2: Info personal */}
                  <td className="py-4 px-6">
                    <div className="space-y-1 text-sm text-gray-700">
                      <span className="text-gray-600">Creado: {g.createdAt ? new Date(g.createdAt).toLocaleDateString() : "—"}</span>
                      <div>
                        <span className="text-gray-600">Actualizado: {g.updatedAt ? new Date(g.updatedAt).toLocaleDateString() : "—"}</span>
                      </div>
                    </div>
                  </td>

                  {/* Col 3: Contacto */}
                  <td className="py-4 px-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">{g.telefono || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600 truncate max-w-40">{g.email}</span>
                      </div>
                    </div>
                  </td>

                  {/* Col 4: Estado */}
                  <td className="py-4 px-6 text-sm">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                        g.activo ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {g.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>

                  {/* Col 5: Acciones */}
                  <td className="py-4 px-6 flex gap-2">
                    <button
                      onClick={() => onEditar(g)}
                      className="p-2 hover:bg-emerald-100 rounded-lg transition-colors group"
                      title="Editar gerente"
                    >
                      <Edit3 className="w-4 h-4 text-gray-500 group-hover:text-emerald-600" />
                    </button>

                    <button
                      onClick={() => onEliminar(g.id)}
                      className="p-2 hover:bg-red-100 rounded-lg transition-colors group"
                      title="Eliminar gerente"
                    >
                      <Trash2 className="w-4 h-4 text-gray-500 group-hover:text-red-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
          Mostrando {filtered.length} gerentes
        </div>
      )}
    </div>
  );
}
