// components/recepcionista/EditarRecepcionistaModal.tsx
import React, { useMemo, useRef, useState } from "react";
import type { RecepcionistaItem } from "@/services/recepcionistas.services";
import { LabelInputContainer } from "@/components/signup-form-demo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

type Props = {
  id?: string; // default: "editarRecepcionista"
  recepcionista?: RecepcionistaItem | null;
  existentes?: RecepcionistaItem[];
  onSave?: (payload: {
    idRecepcionista: number;
    nombre: string;
    apellido: string;
    dni: string;
    telefono: string;
    email: string;
  }) => Promise<void> | void;
};

const NAME_RGX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/;

export const EditarRecepcionistaModal: React.FC<Props> = ({
  id = "editarRecepcionista",
  recepcionista,
  existentes = [],
  onSave,
}) => {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const nombreRef = useRef<HTMLInputElement>(null);
  const apellidoRef = useRef<HTMLInputElement>(null);
  const dniRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const dnIs = useMemo(() => new Set(existentes
    .filter(e => e.idRecepcionista !== recepcionista?.idRecepcionista)
    .map(e => (e.dni ?? "").trim())), [existentes, recepcionista?.idRecepcionista]);

  const normalizePhone = (v: string) => {
    const keepPlus = v.trim().startsWith("+");
    const digits = v.replace(/[^\d]/g, "");
    return (keepPlus ? "+" : "") + digits;
  };

  const validate = () => {
    const nombre = (nombreRef.current?.value || "").trim();
    const apellido = (apellidoRef.current?.value || "").trim();
    const dni = (dniRef.current?.value || "").replace(/\D/g, "");
    const tel = (telRef.current?.value || "").trim();
    const email = (emailRef.current?.value || "").trim();

    if (!nombre) return "El nombre es obligatorio";
    if (!NAME_RGX.test(nombre)) return "El nombre solo permite letras y espacios";
    if (!apellido) return "El apellido es obligatorio";
    if (!NAME_RGX.test(apellido)) return "El apellido solo permite letras y espacios";
    if (!dni) return "El DNI es obligatorio";
    if (dni.length < 7 || dni.length > 10) return "El DNI debe tener entre 7 y 10 dígitos";
    if (dnIs.has(dni)) return "El DNI ya está en uso";
    if (!tel) return "El teléfono es obligatorio";
    const norm = normalizePhone(tel).replace(/[^\d]/g, "");
    if (norm.length < 8 || norm.length > 15) return "El teléfono debe tener entre 8 y 15 dígitos";
    if (!email) return "El email es obligatorio";
    if (!/^\S+@\S+\.\S+$/.test(email)) return "El email no es válido";
    return null;
  };

  const onSubmit = async () => {
    const msg = validate();
    if (msg) {
      setErr(msg);
      setTimeout(() => setErr(""), 4000);
      return;
    }
    const payload = {
      idRecepcionista: recepcionista!.idRecepcionista,
      nombre: nombreRef.current!.value.trim(),
      apellido: apellidoRef.current!.value.trim(),
      dni: dniRef.current!.value.replace(/\D/g, ""),
      telefono: normalizePhone(telRef.current!.value),
      email: emailRef.current!.value.trim(),
    };

    try {
      setLoading(true);
      await onSave?.(payload); // 👈 delega al padre
      (document.getElementById(id) as HTMLDialogElement)?.close();
    } catch (e: any) {
      setErr(e?.message || "No se pudo actualizar");
      setTimeout(() => setErr(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog id={id} className="modal">
      <div className="modal-box bg-white text-gray-700">
        <h3 className="font-bold text-lg mb-2">Editar recepcionista</h3>
        {!recepcionista ? (
          <p className="text-gray-500">Sin datos</p>
        ) : (
          <div className="flex flex-col gap-4">
            <LabelInputContainer className="flex-row items-center gap-2">
              <Label>Nombre</Label>
              <Input ref={nombreRef} type="text" defaultValue={recepcionista.nombreRecepcionista} />
              <Label>Apellido</Label>
              <Input ref={apellidoRef} type="text" defaultValue={recepcionista.apellidoRecepcionista} />
            </LabelInputContainer>

            <LabelInputContainer className="flex-row items-center gap-2">
              <Label>DNI</Label>
              <Input ref={dniRef} type="text" defaultValue={recepcionista.dni} />
              <Label>Teléfono</Label>
              <Input ref={telRef} type="text" defaultValue={recepcionista.telefonoRecepcionista ?? ""} />
            </LabelInputContainer>

            <LabelInputContainer className="flex-row items-center gap-2">
              <Label>Email</Label>
              <Input ref={emailRef} type="email" defaultValue={recepcionista.idUsuario?.email ?? ""} />
            </LabelInputContainer>
          </div>
        )}

        <div className="modal-action">
          <form method="dialog">
            <button className="btn">Cancelar</button>
          </form>
          <button className="btn bg-emerald-600 text-white border-none" onClick={onSubmit} disabled={loading || !recepcionista}>
            {loading ? "Guardando…" : "Guardar"}
          </button>
          {err && (
            <div role="alert" className="alert alert-error ml-3">
              <span>{err}</span>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};
