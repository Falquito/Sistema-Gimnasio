// components/recepcionista/VerRecepcionistaModal.tsx
import React from "react";
import type { RecepcionistaItem } from "@/services/recepcionistas.services";
import { Label } from "@/components/ui/label";

type Props = {
  id?: string; // default: "verRecepcionista"
  recepcionista?: RecepcionistaItem | null;
};

export const VerRecepcionistaModal: React.FC<Props> = ({
  id = "verRecepcionista",
  recepcionista,
}) => {
  return (
    <dialog id={id} className="modal">
      <div className="modal-box bg-white text-gray-700">
        <h3 className="font-bold text-lg mb-4">Detalle del recepcionista</h3>
        {!recepcionista ? (
          <p className="text-gray-500">Sin datos</p>
        ) : (
          <div className="space-y-3">
            <div>
              <Label className="text-gray-500">Nombre</Label>
              <div className="font-medium">
                {recepcionista.apellidoRecepcionista}, {recepcionista.nombreRecepcionista}
              </div>
            </div>
            <div>
              <Label className="text-gray-500">DNI</Label>
              <div className="font-medium">{recepcionista.dni || "—"}</div>
            </div>
            <div>
              <Label className="text-gray-500">Teléfono</Label>
              <div className="font-medium">{recepcionista.telefonoRecepcionista || "—"}</div>
            </div>
            <div>
              <Label className="text-gray-500">Email</Label>
              <div className="font-medium">{recepcionista.idUsuario?.email || "—"}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-500">Fecha alta</Label>
                <div className="font-medium">{recepcionista.fechaAlta || "—"}</div>
              </div>
              <div>
                <Label className="text-gray-500">Última actualización</Label>
                <div className="font-medium">{recepcionista.fechaUltUpd || "—"}</div>
              </div>
            </div>
          </div>
        )}
        <div className="modal-action">
          <form method="dialog">
            <button className="btn">Cerrar</button>
          </form>
        </div>
      </div>
    </dialog>
  );
};
