"use client";
import Link from "next/link";
import { useState } from "react";
import { Boton, Campo, ErrorMsg, Input } from "@/components/ui";

export default function Setup() {
  const [f, setF] = useState({ token: "", nombre: "", username: "", password: "", piloto: true });
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<string | null>(null);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = await fetch("/api/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(j.error ?? `Error ${r.status}`);
    setListo(j.piloto ? `Admin creado. Datos piloto: ${j.piloto}.` : "Admin creado.");
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Instalación inicial</h1>
        <p className="mb-4 text-sm text-slate-500">Crea el primer usuario Admin. Sólo funciona una vez.</p>
        {listo ? (
          <div className="space-y-3 text-sm">
            <p className="text-emerald-700">{listo}</p>
            <p>Ya puedes borrar la variable SETUP_TOKEN en Vercel.</p>
            <Link href="/login" className="underline">Ir a iniciar sesión</Link>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-3">
            <Campo label="Token de instalación (SETUP_TOKEN)"><Input type="password" value={f.token} onChange={(e) => setF({ ...f, token: e.target.value })} required /></Campo>
            <Campo label="Tu nombre"><Input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required /></Campo>
            <Campo label="Username"><Input autoCapitalize="none" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required /></Campo>
            <Campo label="Contraseña" ayuda="Mínimo 8 caracteres"><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></Campo>
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.piloto} onChange={(e) => setF({ ...f, piloto: e.target.checked })} /> Cargar datos piloto de Punta Marqués</label>
            <ErrorMsg error={error} />
            <Boton className="w-full">Crear Admin</Boton>
          </form>
        )}
      </div>
    </div>
  );
}
