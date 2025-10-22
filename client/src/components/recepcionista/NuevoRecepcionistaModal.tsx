import React, { useMemo, useRef, useState } from "react";
import { LabelInputContainer } from "@/components/signup-form-demo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { crearRecepcionista, type RecepcionistaItem } from "@/services/recepcionistas.services";

type Props = {
  id?: string; // id del <dialog>, default: "nuevoRecepcionista"
  onClose?: () => void;
  onCreated?: (rec: RecepcionistaItem) => void;
  existentes?: RecepcionistaItem[]; // para chequear DNI duplicado
};

const NAME_RGX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/;

export const NuevoRecepcionistaModal: React.FC<Props> = ({
  id = "nuevoRecepcionista",
  onClose,
  onCreated,
  existentes = [],
}) => {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string>("");

  const nombreRef = useRef<HTMLInputElement>(null);
  const apellidoRef = useRef<HTMLInputElement>(null);
  const dniRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  const dnIs = useMemo(() => new Set(existentes.map(e => (e.dni ?? "").trim())), [existentes]);

  const normalizePhone = (v: string) => {
    const keepPlus = v.trim().startsWith("+");
    const digits = v.replace(/[^\d]/g, "");
    return (keepPlus ? "+" : "") + digits;
  };

  const validate = () => {
    const nombre = (nombreRef.current?.value ?? "").trim();
    const apellido = (apellidoRef.current?.value ?? "").trim();
    const dni = (dniRef.current?.value ?? "").replace(/\D/g, "");
    const telRaw = (telRef.current?.value ?? "").trim();
    const email = (emailRef.current?.value ?? "").trim();
    const pass = (passRef.current?.value ?? "").trim();

    if (!nombre) return "El nombre es obligatorio";
    if (!NAME_RGX.test(nombre)) return "El nombre solo permite letras y espacios";
    if (!apellido) return "El apellido es obligatorio";
    if (!NAME_RGX.test(apellido)) return "El apellido solo permite letras y espacios";

    if (!dni) return "El DNI es obligatorio";
    if (dni.length < 7 || dni.length > 10) return "El DNI debe tener entre 7 y 10 dígitos";
    if (dnIs.has(dni)) return "El recepcionista ya está registrado";

    if (!telRaw) return "El teléfono es obligatorio";
    const tel = normalizePhone(telRaw);
    const digits = tel.replace(/[^\d]/g, "");
    if (digits.length < 8 || digits.length > 15) return "El teléfono debe tener entre 8 y 15 dígitos";

    if (!email) return "El email es obligatorio";
    if (!/^\S+@\S+\.\S+$/.test(email)) return "El email no es válido";

    if (!pass) return "La contraseña es obligatoria";

    return null;
  };

  const onSubmit = async () => {
    const msg = validate();
    if (msg) {
      setErr(msg);
      setTimeout(() => setErr(""), 4000);
      return;
    }

    const nombre = nombreRef.current!.value.trim();
    const apellido = apellidoRef.current!.value.trim();
    const dni = dniRef.current!.value.replace(/\D/g, "");
    const telefono = normalizePhone(telRef.current!.value);
    const email = emailRef.current!.value.trim();
    const password = passRef.current!.value.trim();

    try {
      setLoading(true);
      const nuevo = await crearRecepcionista({
        nombre,
        apellido,
        dni,
        telefono,
        email,
        password,
        // el back acepta fecha_alta/fecha_ult_upd si las mandamos; si no, las setea en servicio
      });
      onCreated?.(nuevo);
      (document.getElementById(id) as HTMLDialogElement)?.close();
      onClose?.();
    } catch (e: any) {
      setErr(e?.message || "Error al crear recepcionista");
      setTimeout(() => setErr(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog id={id} className="modal">
      <div className="modal-box bg-white text-gray-600">
        <div className="flex flex-col gap-5">
          <h3 className="font-bold text-lg">Nuevo recepcionista</h3>
          <hr />
          <LabelInputContainer className="flex-row items-center gap-2">
            <Label>Nombre</Label>
            <Input ref={nombreRef} type="text" placeholder="Nombre" />
            <Label>Apellido</Label>
            <Input ref={apellidoRef} type="text" placeholder="Apellido" />
          </LabelInputContainer>

          <LabelInputContainer className="flex-row items-center gap-2">
            <Label>DNI</Label>
            <Input ref={dniRef} type="text" placeholder="Sin puntos ni guiones" />
            <Label>Teléfono</Label>
            <Input ref={telRef} type="text" placeholder="+54 9 387 123 4567" />
          </LabelInputContainer>

          <LabelInputContainer className="flex-row items-center gap-2">
            <Label>Email</Label>
            <Input ref={emailRef} type="email" placeholder="email@ejemplo.com" />
            <Label>Contraseña</Label>
            <Input ref={passRef} type="password" placeholder="******" />
          </LabelInputContainer>
        </div>

        <div className="modal-action flex justify-center items-center flex-wrap">
          <form method="dialog" className="flex justify-center items-center">
            <button className="btn btn-error text-white">Cancelar</button>
          </form>
          <button className="btn border-none bg-emerald-500 text-white" onClick={onSubmit} disabled={loading}>
            {loading ? "Guardando…" : "Guardar"}
          </button>
          {err && (
            <div role="alert" className="alert alert-error">
              <span>{err}</span>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};
