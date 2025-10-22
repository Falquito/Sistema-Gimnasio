// src/pages/Recepcionista.tsx
import { useEffect, useState } from "react";
import { Smile } from "lucide-react";

import { RecepcionistasTable } from "@/components/recepcionista/RecepcionistasTable";
import { RecepcionistasHeader } from "@/components/recepcionista/RecepcionistasHeader";
import { NuevoRecepcionistaModal } from "@/components/recepcionista/NuevoRecepcionistaModal";
import { VerRecepcionistaModal } from "@/components/recepcionista/VerRecepcionistaModal";
import { EditarRecepcionistaModal } from "@/components/recepcionista/EditarRecepcionistaModal";

import {
  listarRecepcionistas,
  type RecepcionistaItem,
} from "@/services/recepcionistas.services";

import { FullScreenLoader } from "@/components/ui/loader";

export default function Recepcionista() {
  const [data, setData] = useState<RecepcionistaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exitoso, setExitoso] = useState(false);
  const [error, setError] = useState<string>("");
  const [seleccionado, setSeleccionado] = useState<RecepcionistaItem | null>(null);

  const getData = async () => {
    try {
      setLoading(true);
      const list = await listarRecepcionistas();
      setData(list);
    } catch (e: any) {
      setError(e?.message || "Error al cargar recepcionistas");
      setTimeout(() => setError(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  // Handlers para abrir modales
  const openNuevo = () =>
    (document.getElementById("nuevoRecepcionista") as HTMLDialogElement)?.showModal();

  const openVer = (rec: RecepcionistaItem) => {
    setSeleccionado(rec);
    setTimeout(() => {
      (document.getElementById("verRecepcionista") as HTMLDialogElement)?.showModal();
    }, 0);
  };

  const openEditar = (rec: RecepcionistaItem) => {
    setSeleccionado(rec);
    setTimeout(() => {
      (document.getElementById("editarRecepcionista") as HTMLDialogElement)?.showModal();
    }, 0);
  };

  return (
    <div className="mx-auto px-2 h-full relative overflow-y-auto rounded-2xl bg-white">
      {/* Toast éxito */}
      {exitoso && (
        <div role="alert" className="alert alert-success fixed top-5 right-5 z-50">
          <Smile />
          <span>Acción realizada correctamente</span>
        </div>
      )}

      {/* Toast error */}
      {error && (
        <div role="alert" className="alert alert-error fixed top-20 right-5 z-50">
          <span>{error}</span>
        </div>
      )}

      {/* ===== Modales montados en el DOM ===== */}
      <NuevoRecepcionistaModal
        existentes={data}
        onCreated={(nuevo) => {
          setData((prev) => [nuevo, ...prev]); // usamos el creado (trae email “anotado”)
          setExitoso(true);
          setTimeout(() => setExitoso(false), 3000);
        }}
      />

      <VerRecepcionistaModal
        recepcionista={seleccionado}
        // id por defecto: "verRecepcionista"
      />

      <EditarRecepcionistaModal
        recepcionista={seleccionado}
        existentes={data}
        // id por defecto: "editarRecepcionista"
        onSave={async (_payload) => {
          // Cuando haya endpoint de update, conéctalo acá.
          // Por ahora simulamos OK de UX:
          setExitoso(true);
          setTimeout(() => setExitoso(false), 2000);
          // Si luego actualizás realmente, refrescá:
          // await getData();
        }}
      />
      {/* ======================================= */}

      {loading && <FullScreenLoader />}

      <div className="flex flex-col gap-10">
        <RecepcionistasHeader total={data.length} onNuevo={openNuevo} />
        <div className="px-10">
          <RecepcionistasTable
            data={data}
            loading={loading}
            onVer={openVer}
            onEditar={openEditar}
            // onDesactivar={(id) => { /* cuando exista endpoint */ }}
          />
        </div>
      </div>
    </div>
  );
}
