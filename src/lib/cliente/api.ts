"use client";
import { auth } from "./firebase";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function headers(extra?: HeadersInit): Promise<Headers> {
  const h = new Headers(extra);
  const u = auth().currentUser;
  if (u) h.set("Authorization", `Bearer ${await u.getIdToken()}`);
  return h;
}

export async function api<T = Record<string, unknown>>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const h = await headers(opts.body !== undefined ? { "Content-Type": "application/json" } : undefined);
  const res = await fetch(path, { method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"), headers: h, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (j as { error?: string }).error ?? `Error ${res.status}`);
  return j as T;
}

/** Descarga un archivo autenticado (CSV del reporte). */
export async function descargar(path: string, nombre: string) {
  const res = await fetch(path, { headers: await headers() });
  if (!res.ok) throw new ApiError(res.status, ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Error al descargar");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
