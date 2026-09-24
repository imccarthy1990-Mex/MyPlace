"use client";
import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

export function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h1 className="text-xl font-bold text-slate-900">{children}</h1>
      {accion}
    </div>
  );
}

type Variante = "primario" | "secundario" | "peligro" | "exito";
const VAR: Record<Variante, string> = {
  primario: "bg-slate-900 text-white hover:bg-slate-800",
  secundario: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
  peligro: "bg-red-600 text-white hover:bg-red-500",
  exito: "bg-emerald-600 text-white hover:bg-emerald-500",
};

export function Boton({ variante = "primario", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return <button {...p} className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${VAR[variante]} ${className}`} />;
}

export function Campo({ label, children, ayuda }: { label: string; children: ReactNode; ayuda?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
    </label>
  );
}

export const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none";

export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={`${inputCls} ${p.className ?? ""}`} />;
}

export function Select(p: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={`${inputCls} ${p.className ?? ""}`} />;
}

const BADGE: Record<string, string> = {
  verde: "bg-emerald-100 text-emerald-800",
  amarillo: "bg-amber-100 text-amber-800",
  rojo: "bg-red-100 text-red-800",
  gris: "bg-slate-100 text-slate-700",
  azul: "bg-sky-100 text-sky-800",
};

export function Badge({ color = "gris", children }: { color?: keyof typeof BADGE | string; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[color] ?? BADGE.gris}`}>{children}</span>;
}

export function Punto({ color }: { color: "verde" | "amarillo" | "rojo" | "gris" }) {
  const c = { verde: "bg-emerald-500", amarillo: "bg-amber-400", rojo: "bg-red-500", gris: "bg-slate-300" }[color];
  return <span className={`inline-block h-3 w-3 rounded-full ${c}`} />;
}

export function Cargando() {
  return <p className="py-8 text-center text-sm text-slate-500">Cargando…</p>;
}

export function ErrorMsg({ error }: { error: string | null | undefined }) {
  if (!error) return null;
  return <div className="my-3 whitespace-pre-line rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>;
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

export const fmtFecha = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("es-MX", { timeZone: "America/Mexico_City", dateStyle: "medium", timeStyle: "short" }) : "—";
export const fmtDia = (iso?: string | null) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", dateStyle: "medium" }) : "—");
export const fmtMXN = (n?: number | null) => (n ?? 0).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export const ETIQUETA_TIPO: Record<string, string> = {
  turnover: "Turnover (salida)",
  stay_over: "Stay-over",
  deep_clean: "Limpieza profunda",
  rondin: "Rondín",
};
export const ETIQUETA_EQUIPO: Record<string, string> = {
  ac: "A/C",
  lavadora: "Lavadora",
  refrigerador: "Refrigerador",
  filtro_agua: "Filtro de agua",
  alberca_privada: "Alberca privada",
  jacuzzi_privado: "Jacuzzi privado",
  chapa_bateria: "Batería chapa",
  control_bateria: "Batería control",
  otro: "Otro",
};
