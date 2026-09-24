"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/cliente/api";

/** GET a la API con estado de carga/error y función para recargar. `path` null = no cargar. */
export function useCarga<T>(path: string | null) {
  const [tick, setTick] = useState(0);
  const [res, setRes] = useState<{ clave: string; data: T | null; error: string | null } | null>(null);
  const clave = `${path}#${tick}`;

  useEffect(() => {
    if (!path) return;
    let vivo = true;
    api<T>(path)
      .then((data) => vivo && setRes({ clave, data, error: null }))
      .catch((e: Error) => vivo && setRes((r) => ({ clave, data: r?.data ?? null, error: e.message })));
    return () => {
      vivo = false;
    };
  }, [path, clave]);

  const recargar = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((fn: (d: T | null) => T | null) => setRes((r) => (r ? { ...r, data: fn(r.data) } : r)), []);

  return {
    data: res?.data ?? null,
    error: res?.error ?? null,
    cargando: !!path && res?.clave !== clave,
    recargar,
    setData,
  };
}
