"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { INICIO_POR_ROL } from "@/components/Shell";
import { Cargando } from "@/components/ui";

export default function Inicio() {
  const { cargando, fbUser, perfil } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (cargando) return;
    if (!fbUser) router.replace("/login");
    else if (perfil) router.replace(perfil.debe_cambiar_password ? "/cambiar-password" : INICIO_POR_ROL[perfil.rol]);
  }, [cargando, fbUser, perfil, router]);
  return <Cargando />;
}
