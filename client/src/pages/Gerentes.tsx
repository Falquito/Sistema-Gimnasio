import { useEffect, useRef, useState } from "react";
import type { Gerente } from "@/types/gerente";
import GerenteHeader from "@/components/gerentes/GerenteHeader";
import GerentesTable from "@/components/gerentes/GerentesTable";
import { LabelInputContainer } from "@/components/signup-form-demo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { FullScreenLoader } from "@/components/ui/loader";
import {
  listGerentes,
  updateGerente,
  removeGerente,
} from "@/services/gerentesApi";

export default function GerentesPage() {
  const [gerentes, setGerentes] = useState<Gerente[]>([]);
  const [selected, setSelected] = useState<Gerente | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exitoso, setExitoso] = useState(false);

  // refs edición
  const nombreRef = useRef<HTMLInputElement>(null);
  const apellidoRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const telefonoRef = useRef<HTMLInputElement>(null);
  const dniRef = useRef<HTMLInputElement>(null);

  const getGerentes = async () => {
    setLoading(true);
    try {
      const data = await listGerentes();
      setGerentes(data);
    } catch (e: any) {
      setError(e?.message || "Error cargando gerentes");
      setTimeout(() => setError(""), 4000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getGerentes();
  }, []);

  const onEditar = (g: Gerente) => {
    setSelected(g);
    (document.getElementById("editarGerente") as HTMLDialogElement)?.showModal();
    // placeholders ya muestran valores actuales
  };

  const onEliminar = async (id: number) => {
    try {
      setLoading(true);
      await removeGerente(id);
      await getGerentes();
      setExitoso(true);
      setTimeout(() => setExitoso(false), 3000);
    } catch (e: any) {
      setError(e?.message || "Error al eliminar");
      setTimeout(() => setError(""), 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!selected) return;
    const dto = {
      nombre: nombreRef.current?.value?.trim() || selected.nombre,
      apellido: apellidoRef.current?.value?.trim() || selected.apellido,
      email: emailRef.current?.value?.trim() || selected.email,
      telefono: telefonoRef.current?.value?.trim() || selected.telefono,
      dni: dniRef.current?.value?.trim() || selected.dni,
      activo: selected.activo,
    };

    try {
      setLoading(true);
      await updateGerente(selected.id, dto);
      (document.getElementById("editarGerente") as HTMLDialogElement)?.close();
      await getGerentes();
      setExitoso(true);
      setTimeout(() => setExitoso(false), 3000);
    } catch (e: any) {
      setError(e?.message || "Error al actualizar");
      setTimeout(() => setError(""), 4000);
    } finally {
      setLoading(false);
    }

    if (nombreRef.current) nombreRef.current.value = "";
    if (apellidoRef.current) apellidoRef.current.value = "";
    if (emailRef.current) emailRef.current.value = "";
    if (telefonoRef.current) telefonoRef.current.value = "";
    if (dniRef.current) dniRef.current.value = "";
  };

  return (
    <div className="mx-auto px-2 h-full relative overflow-y-auto rounded-2xl text-xl bg-white">
      {exitoso && (
        <div role="alert" className="alert alert-success fixed top-5 right-0 z-50">
          <span>Acción realizada correctamente</span>
        </div>
      )}
      {loading && <FullScreenLoader />}

      {/* Header con botón “Nuevo Gerente” y modal de creación */}
      <GerenteHeader totalGerentes={gerentes.length} getGerentes={getGerentes} />

      <div className="px-10">
        <GerentesTable gerentes={gerentes} onEditar={onEditar} onEliminar={onEliminar} />
      </div>

      {/* Modal Editar */}
      <dialog id="editarGerente" className="modal">
        <div className="modal-box bg-white text-gray-600">
          <div className="flex flex-col gap-5">
            <h3 className="font-bold text-lg">Editar Gerente</h3>
            <hr />

            <LabelInputContainer className="flex-row items-center gap-2">
              <Label>Nombre</Label>
              <Input ref={nombreRef} type="text" placeholder={selected?.nombre} />
              <Label>Apellido</Label>
              <Input ref={apellidoRef} type="text" placeholder={selected?.apellido} />
            </LabelInputContainer>

            <LabelInputContainer className="flex-row items-center gap-2">
              <Label>DNI</Label>
              <Input ref={dniRef} type="text" placeholder={selected?.dni || "Sin puntos"} />
              <Label>Correo electrónico</Label>
              <Input ref={emailRef} type="email" placeholder={selected?.email} />
            </LabelInputContainer>

            <LabelInputContainer className="flex-row items-center gap-2">
              <Label>Teléfono</Label>
              <Input ref={telefonoRef} type="text" placeholder={selected?.telefono || "—"} />
            </LabelInputContainer>
          </div>

          <div className="modal-action flex justify-center items-center flex-wrap">
            <form method="dialog" className="flex justify-center items-center">
              <button className="btn btn-error text-white">Cancelar</button>
            </form>
            <button className="btn border-none bg-emerald-500 text-white" onClick={handleUpdate} disabled={loading}>
              {loading ? <FullScreenLoader /> : "Guardar cambios"}
            </button>
            {error && (
              <div role="alert" className="alert alert-error z-50">
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
