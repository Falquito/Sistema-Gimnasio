// components/recepcionista/RecepcionistasTable.tsx
import React from "react";
import { Phone, Mail, Edit3, Trash2, Users, Eye } from "lucide-react";
import type { RecepcionistaItem } from "@/services/recepcionistas.services";

interface Props {
  data: RecepcionistaItem[];
  onEditar?: (rec: RecepcionistaItem) => void;
  onDesactivar?: (id: number) => void;
  onVer?: (rec: RecepcionistaItem) => void; // 👈 nuevo
  loading?: boolean;
}

export const RecepcionistasTable: React.FC<Props> = ({
  data,
  onEditar,
  onDesactivar,
  onVer,
  loading,
}) => {
  if (loading) return <div className="py-16 text-center text-gray-500">Cargando recepcionistas…</div>;
  if (!data?.length) {
    return (
      <div className="text-center py-16">
        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-900 text-lg font-medium mb-2">No se encontraron recepcionistas</p>
        <p className="text-gray-500 text-sm max-w-md mx-auto">No hay recepcionistas cargados o no hay coincidencias.</p>
      </div>
    );
  }

  const sorted = [...data].sort((a, b) => {
    const A = `${a.apellidoRecepcionista ?? ""} ${a.nombreRecepcionista ?? ""}`.toLowerCase();
    const B = `${b.apellidoRecepcionista ?? ""} ${b.nombreRecepcionista ?? ""}`.toLowerCase();
    return A.localeCompare(B);
  });

  return (
    <div className="overflow-x-auto bg-white rounded-xl border border-gray-200 shadow-sm">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Recepcionista</th>
            <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Documento</th>
            <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Contacto</th>
            <th className="text-left py-4 px-6 text-gray-700 font-semibold text-sm">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const iniciales = `${r.nombreRecepcionista?.[0] ?? ""}${r.apellidoRecepcionista?.[0] ?? ""}`.toUpperCase() || "•";
            const email = r.idUsuario?.email ?? "—";
            return (
              <tr key={r.idRecepcionista} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {iniciales}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {r.apellidoRecepcionista}, {r.nombreRecepcionista}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <p className="text-gray-700 text-sm">DNI: {r.dni ?? "—"}</p>
                </td>
                <td className="py-4 px-6">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-700">{r.telefonoRecepcionista || "—"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 truncate max-w-44">{email}</span>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6">
                  {onVer && (
                    <button
                      onClick={() => onVer(r)}
                      className="p-2 hover:bg-blue-100 rounded-lg transition-colors mr-1"
                      title="Ver"
                    >
                      <Eye className="w-4 h-4 text-gray-600" />
                    </button>
                  )}
                  {onEditar && (
                    <button
                      onClick={() => onEditar(r)}
                      className="p-2 hover:bg-emerald-100 rounded-lg transition-colors mr-1"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4 text-gray-600" />
                    </button>
                  )}
                  {onDesactivar && (
                    <button
                      onClick={() => onDesactivar(r.idRecepcionista)}
                      className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                      title="Desactivar"
                    >
                      <Trash2 className="w-4 h-4 text-gray-600" />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
        Mostrando {data.length} recepcionistas
      </div>
    </div>
  );
};
