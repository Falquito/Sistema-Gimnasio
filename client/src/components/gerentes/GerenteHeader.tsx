import { Plus, Smile, Users } from "lucide-react";
import { LabelInputContainer } from "@/components/signup-form-demo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useRef, useState } from "react";
import { createGerente } from "@/services/gerentesApi";
import { FullScreenLoader } from "@/components/ui/loader";

type Props = {
  totalGerentes: number;
  getGerentes: () => void | Promise<void>;
};

export default function GerenteHeader({ totalGerentes, getGerentes }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exitoso, setExitoso] = useState(false);

  const nombreRef = useRef<HTMLInputElement>(null);
  const apellidoRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const telefonoRef = useRef<HTMLInputElement>(null);
  const dniRef = useRef<HTMLInputElement>(null);

  const handleCreate = async () => {
    const payload = {
      nombre: nombreRef.current?.value.trim() || "",
      apellido: apellidoRef.current?.value.trim() || "",
      email: emailRef.current?.value.trim() || "",
      telefono: telefonoRef.current?.value.trim() || "",
      dni: dniRef.current?.value.trim() || "",
      activo: true,
    };

    if (!payload.nombre || !payload.apellido || !payload.email || !payload.dni) {
      setError("Completá nombre, apellido, email y DNI.");
      setTimeout(() => setError(""), 3000);
      return;
    }

    try {
      setLoading(true);
      await createGerente(payload);
      const modal = document.getElementById("nuevoGerente") as HTMLDialogElement;
      modal?.close();
      setExitoso(true);
      setTimeout(() => setExitoso(false), 3000);
      await getGerentes();
    } catch (e: any) {
      setError(e?.message || "Error al crear gerente");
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

  const onOpenModalNuevoGerente = () => {
    (document.getElementById("nuevoGerente") as HTMLDialogElement)?.showModal();
  };

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm rounded-3xl">
      {exitoso && (
        <div role="alert" className="alert alert-success fixed top-5 right-0 z-50">
          <Smile /> <span>Acción realizada correctamente</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-6 rounded-3xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-gradient-to-br from-green-500/20 to-blue-500/20 rounded-xl border border-green-500/30">
              <Users className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-500 bg-clip-text text-transparent">
                NeuroSalud
              </h1>
              <p className="text-gray-600 text-sm">Gestión de gerentes</p>
            </div>
          </div>

          <button
            onClick={onOpenModalNuevoGerente}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-small shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nuevo Gerente
          </button>

          {/* Modal Nuevo */}
          <dialog id="nuevoGerente" className="modal">
            <div className="modal-box bg-white text-gray-600">
              <div className="flex flex-col gap-5">
                <h3 className="font-bold text-lg">Nuevo Gerente</h3>
                <hr />

                <LabelInputContainer className="flex-row items-center gap-2">
                  <div className="flex flex-col w-full">
                    <Label className="after:ml-0.5 after:text-red-500 after:content-['*']">Nombre</Label>
                    <Input ref={nombreRef} type="text" placeholder="María..." />
                  </div>
                  <div className="flex flex-col w-full">
                    <Label className="after:ml-0.5 after:text-red-500 after:content-['*']">Apellido</Label>
                    <Input ref={apellidoRef} type="text" placeholder="Gómez..." />
                  </div>
                </LabelInputContainer>

                <LabelInputContainer className="flex-row items-center gap-2">
                  <div className="flex flex-col w-full">
                    <Label className="after:ml-0.5 after:text-red-500 after:content-['*']">DNI</Label>
                    <Input ref={dniRef} type="text" placeholder="Sin puntos" />
                  </div>
                  <div className="flex flex-col w-full">
                    <Label className="after:ml-0.5 after:text-red-500 after:content-['*']">Correo electrónico</Label>
                    <Input ref={emailRef} type="email" placeholder="example@gmail.com" />
                  </div>
                </LabelInputContainer>

                <LabelInputContainer className="flex-row items-center gap-2">
                  <div className="flex flex-col w-full">
                    <Label>Teléfono</Label>
                    <Input ref={telefonoRef} type="text" placeholder="3875..." />
                  </div>
                </LabelInputContainer>
              </div>

              <div className="modal-action flex justify-center items-center flex-wrap">
                <form method="dialog" className="flex justify-center items-center">
                  <button className="btn btn-error text-white">Cancelar</button>
                </form>
                <button
                  className="btn border-none bg-emerald-500 text-white"
                  onClick={handleCreate}
                  disabled={loading}
                >
                  {loading ? <FullScreenLoader /> : "Crear"}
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

        <div className="text-xs text-gray-500 mt-2">
          Total: <b>{totalGerentes}</b> gerente{totalGerentes === 1 ? "" : "s"}
        </div>
      </div>
    </div>
  );
}
