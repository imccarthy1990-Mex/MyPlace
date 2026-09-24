"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { onIdTokenChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/cliente/firebase";
import { api } from "@/lib/cliente/api";
import type { Usuario } from "@/lib/types";

interface Estado {
  cargando: boolean;
  fbUser: User | null;
  perfil: Usuario | null;
  error: string | null;
  recargar: () => Promise<void>;
  salir: () => Promise<void>;
}

const Ctx = createContext<Estado | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarPerfil = useCallback(async () => {
    try {
      const { user } = await api<{ user: Usuario }>("/api/me");
      setPerfil(user);
      setError(null);
    } catch (e) {
      setPerfil(null);
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    let previo: string | null = null;
    return onIdTokenChanged(auth(), async (u) => {
      setFbUser(u);
      if (u && u.uid !== previo) await cargarPerfil();
      if (!u) setPerfil(null);
      previo = u?.uid ?? null;
      setCargando(false);
    });
  }, [cargarPerfil]);

  const salir = useCallback(async () => {
    await signOut(auth());
    setPerfil(null);
  }, []);

  return <Ctx.Provider value={{ cargando, fbUser, perfil, error, recargar: cargarPerfil, salir }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth fuera de AuthProvider");
  return c;
}

/** Perfil garantizado (usar sólo dentro del Shell). */
export function usePerfil(): Usuario {
  const { perfil } = useAuth();
  if (!perfil) throw new Error("Sin perfil");
  return perfil;
}
