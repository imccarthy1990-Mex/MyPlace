"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/cliente/firebase";
import { usernameAEmail } from "@/lib/usernames";
import { useAuth } from "@/components/AuthProvider";
import { INICIO_POR_ROL } from "@/components/Shell";
import { Boton, Campo, ErrorMsg, Input } from "@/components/ui";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const { perfil } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get("next");

  useEffect(() => {
    if (!perfil) return;
    const destino = next && next.startsWith("/") && !next.startsWith("//") ? next : INICIO_POR_ROL[perfil.rol];
    router.replace(perfil.debe_cambiar_password ? "/cambiar-password" : destino);
  }, [perfil, next, router]);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth(), usernameAEmail(username), password);
    } catch {
      setError("Usuario o contraseña incorrectos.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-4 rounded-xl border bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">MyPlace Ops</h1>
          <p className="text-sm text-slate-500">Ingresa con el usuario que te dio tu administrador.</p>
        </div>
        <Campo label="Usuario">
          <Input autoCapitalize="none" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </Campo>
        <Campo label="Contraseña">
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Campo>
        <ErrorMsg error={error} />
        <Boton className="w-full" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </Boton>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
