import {
  BottomGradient,
  LabelInputContainer,
} from "@/components/signup-form-demo";
import { TypewriterEffectSmooth } from "@/components/ui/typewriter-effect";
import { WavyBackground } from "@/components/ui/wavy-background";
import { motion } from "motion/react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FullScreenLoader } from "@/components/ui/loader";
// (Asegúrate de importar todo lo que usas)


export const NewLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  const [verify, setVerify] = useState(false);
  const [tempToken, setTempToken] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (verify) {
      const modal = document.getElementById("my_modal_2") as HTMLDialogElement | null;
      if (modal) {
        modal.showModal();
      }
    }
  }, [verify]);

  const handleSubmit = async (e: React.FormEvent) => {
    // ... (tu lógica de handleSubmit no cambia)
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("http://localhost:3000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Credenciales inválidas");
      }

      if (data.tempToken) {
        setTempToken(data.tempToken);
        setVerify(true);
      } else {
        throw new Error("Respuesta inesperada del servidor");
      }

    } catch (err: any) {
      setError(err.message);
      setTimeout(() => {
        setError("");
      }, 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    // ... (tu lógica de handleVerifySubmit no cambia)
    e.preventDefault();
    if (!tempToken || !code) {
      setError("Token temporal o código faltante.");
      return;
    }
    
    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:3000/auth/2fa-verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${tempToken}` 
        },
        body: JSON.stringify({ code })
      });

      const finalData = await response.json();

      if (!response.ok) {
        throw new Error(finalData.message || "Código 2FA inválido o expirado");
      }

      localStorage.setItem("token", finalData.token);
      
      const modal = document.getElementById("my_modal_2") as HTMLDialogElement | null;
      if (modal) {
        modal.close();
      }
      
      setVerify(false);
      setTempToken("");
      navigate("/");

    } catch (err: any) {
      setError(err.message);
      setTimeout(() => setError(""), 2000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* --- LOADER 1: PARA LOGIN INICIAL --- */}
      {/* Este se muestra ANTES de abrir el modal */}
      {loading && !verify && (
        <div className="fixed inset-0 z-[999]">
          <FullScreenLoader text="Iniciando Sesión..."></FullScreenLoader>
        </div>
      )}

      {/* --- ERROR ALERT (MOVIDO AL ROOT) --- */}
      {/* Debe estar fuera de otros contenedores para que z-index funcione */}
      {error && <ErrorAlert error={error}></ErrorAlert>}
      
      {/*--- MODAL 2FA ---*/}
      <dialog id="my_modal_2" className="modal text-white">
        
        {/* --- LOADER 2: PARA 2FA (DENTRO DEL DIALOG) --- */}
        {/* Este se muestra SOBRE el modal */}
        {loading && verify && (
          // z-index alto para estar sobre el modal-box (que es z-50)
          <div className="relative z-[100]"> 
            <FullScreenLoader text="Verificando..."></FullScreenLoader>
          </div>
        )}
        
        <div className="modal-box bg-white text-black border border-emerald-500">
          <h3 className="font-bold text-lg text-emerald-400">Verificación de dos pasos</h3>
          <p className="py-4">Revisa tu email. Hemos enviado un código de 6 dígitos.</p>
          
          <form onSubmit={handleVerifySubmit}>
            <LabelInputContainer className="mb-4">
              <Label htmlFor="code">Código de Verificación</Label>
              <Input 
                id="code" 
                placeholder="123456" 
                type="text" 
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="text-white"
              />
            </LabelInputContainer>
            
            <button 
              type="submit"
              className="flex items-center justify-center group/btn relative w-full rounded-md bg-gradient-to-br from-emerald-100 to-emerald-950 font-medium text-white shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:bg-zinc-800 dark:from-zinc-900 dark:to-zinc-900 dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset] group-hover:scale-105"
            >
              Verificar e Iniciar Sesión &rarr;
              <BottomGradient />
            </button>
          </form>
        </div>

        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>

      <WavyBackground
        className="mx-auto w-2/6"
        backgroundFill="white"
        colors={["#022c22", "#6ee7b7", "#34d399", "#10b981", "#059669"]}
      >
        {/* El loader inicial ya no va aquí */}
        
        <motion.form className="">
          <motion.h1
            initial={{ opacity: 0.5, y: -200 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.5,
              duration: 0.8,
              ease: "easeInOut",
            }}
            onViewportEnter={() => console.log("visible")}
            className="flex justify-center"
          >
            <TypewriterEffectSmooth
              cursorClassName="bg-emerald-500"
              words={[{ text: "Bienvenido" }, { text: "a" }, { text: "NeuroSalud" }]}
            ></TypewriterEffectSmooth>
          </motion.h1>
           
           <div className="bg-white rounded-2xl p-4 border shadow-2xl shadow-emerald-500 border-emerald-800">
            <LabelInputContainer className="mb-4">
              <Label htmlFor="email"><TextGenerateEffect className="dark" duration={4} words="Correo electronico"></TextGenerateEffect></Label>
              <Input onChange={(e) => setEmail(e.target.value)} id="email" placeholder="example@gmail.com" type="email" />
            </LabelInputContainer>
            <LabelInputContainer className="mb-4">
              <Label htmlFor="password"><TextGenerateEffect className="dark" duration={4} words="Contraseña"></TextGenerateEffect></Label>
              <Input onChange={(e) => setPassword(e.target.value)} id="password" placeholder="••••••••" type="password" />
            </LabelInputContainer>
            
            <button type="button" onClick={handleSubmit}
                className="flex items-start justify-center group/btn relative  w-full rounded-md bg-gradient-to-br from-emerald-100 to-emerald-950 font-medium text-white shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:bg-zinc-800 dark:from-zinc-900 dark:to-zinc-900 dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset] group-hover:scale-105 "
                >
                <TextGenerateEffect  duration={4} words="Iniciar Sesion &rarr;"></TextGenerateEffect>
                
                <BottomGradient />
            </button>
            
            {/* El ErrorAlert ya no va aquí */}
            
            <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />
           </div>
         </motion.form>
      </WavyBackground>
    </>
  );
};


// --- COMPONENTE ErrorAlert (ASEGÚRATE QUE TENGA z-index ALTO) ---
const ErrorAlert = ({ error }: { error: string }) => {
  if (!error) return null;

  return (
    // z-[1000] para estar sobre todo, incluso el loader
    <div role="alert" className="fixed top-0 right-0 alert alert-error text-white z-[1000]">
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>{error}</span>
    </div>
  );
};