"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { auth } from "@/lib/cliente/firebase";
import { api } from "@/lib/cliente/api";
import { Shell, INICIO_POR_ROL } from "@/components/Shell";
import { useAuth } from "@/components/AuthProvider";
import { Boton, Campo, Card, ErrorMsg, Input, Titulo } from "@/components/ui";

function Form() {
  const { perfil, recargar } = useAuth();
  const router = useRouter();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [conf, setConf] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nueva.length < 8) return setError("Mínimo 8 caracteres.");
    if (nueva !== conf) return setError("Las contraseñas no coinciden.");
    if (nueva === actual) return setError("La nueva contraseña debe ser distinta.");
    setEnviando(true);
    try {
      const u = auth().currentUser!;
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, actual));
      await updatePassword(u, nueva);
      await api("/api/me", { method: "POST", body: {} });
      await recargar();
      router.replace(perfil ? INICIO_POR_ROL[perfil.rol] : "/");
    } catch (err) {
      setError((err as { code?: string }).code === "auth/invalid-credential" ? "La contraseña actual es incorrecta." : (err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <Titulo>Cambiar contraseña</Titulo>
      {perfil?.debe_cambiar_password && <p className="mb-3 text-sm text-amber-700">Por seguridad, cambia la contraseña que te dio el administrador.</p>}
      <Card>
        <form onSubmit={guardar} className="space-y-3">
          <Campo label="Contraseña actual">
            <Input type="password" value={actual} onChange={(e) => setActual(e.target.value)} required autoComplete="current-password" />
          </Campo>
          <Campo label="Nueva contraseña">
            <Input type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} required autoComplete="new-password" />
          </Campo>
          <Campo label="Confirmar nueva contraseña">
            <Input type="password" value={conf} onChange={(e) => setConf(e.target.value)} required autoComplete="new-password" />
          </Campo>
          <ErrorMsg error={error} />
          <Boton className="w-full" disabled={enviando}>
            Guardar
          </Boton>
        </form>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Form />
    </Shell>
  );
}
