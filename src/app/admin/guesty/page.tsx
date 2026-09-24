"use client";
import { useState } from "react";
import type { Unidad } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Card, ErrorMsg, fmtFecha, Select, Titulo } from "@/components/ui";

interface SinMapear { guesty_listing_id: string; nombre: string; capacidad_huespedes: number; torre?: string }
interface Estado { ultimo: { fecha: string; total: number; sin_mapear: SinMapear[] } | null; configurado: boolean }

function Guesty() {
  const est = useCarga<Estado>("/api/guesty/sync");
  const un = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const [res, setRes] = useState<{ total: number; actualizadas: string[]; ligadas: string[]; sin_mapear: SinMapear[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const sinMapear = res?.sin_mapear ?? est.data?.ultimo?.sin_mapear ?? [];
  const libres = (un.data?.unidades ?? []).filter((u) => !u.guesty_listing_id);

  const sync = async () => {
    setSincronizando(true);
    setError(null);
    try {
      setRes(await api("/api/guesty/sync", { body: {} }));
      un.recargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSincronizando(false);
    }
  };
  const mapear = async (l: SinMapear, unidadId: string) => {
    try {
      await api("/api/guesty/mapear", { body: { unidadId, listingId: l.guesty_listing_id, capacidad: l.capacidad_huespedes } });
      setRes((r) => (r ? { ...r, sin_mapear: r.sin_mapear.filter((x) => x.guesty_listing_id !== l.guesty_listing_id) } : r));
      un.recargar();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Titulo>Integración Guesty</Titulo>
      <Card>
        <p className="text-sm">
          Credenciales: {est.data?.configurado ? <Badge color="verde">configuradas en el servidor</Badge> : <Badge color="rojo">faltan GUESTY_CLIENT_ID / GUESTY_CLIENT_SECRET en Vercel</Badge>}
        </p>
        <p className="mt-1 text-xs text-slate-500">Las credenciales nunca se capturan aquí ni se guardan en el repositorio: sólo en variables de entorno de Vercel.</p>
        {est.data?.ultimo && <p className="mt-2 text-sm text-slate-600">Última sincronización: {fmtFecha(est.data.ultimo.fecha)} · {est.data.ultimo.total} listings</p>}
        <Boton className="mt-3" onClick={sync} disabled={sincronizando || !est.data?.configurado}>{sincronizando ? "Sincronizando…" : "Sincronizar listings"}</Boton>
        <ErrorMsg error={error} />
        {res && (
          <p className="mt-2 text-sm">
            {res.total} listings · {res.actualizadas.length} actualizadas · {res.ligadas.length} ligadas por nombre · {res.sin_mapear.length} sin mapear
          </p>
        )}
      </Card>
      {sinMapear.length > 0 && (
        <Card>
          <p className="mb-2 font-semibold">Listings sin mapear</p>
          {sinMapear.map((l) => (
            <div key={l.guesty_listing_id} className="flex flex-wrap items-center gap-2 border-b border-slate-100 py-2 text-sm">
              <span className="flex-1">
                {l.nombre} <span className="text-xs text-slate-500">· {l.capacidad_huespedes} pax · {l.guesty_listing_id}</span>
              </span>
              <Select className="!w-56" defaultValue="" onChange={(e) => e.target.value && mapear(l, e.target.value)}>
                <option value="">Ligar a unidad…</option>
                {libres.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
              </Select>
            </div>
          ))}
        </Card>
      )}
      <Card>
        <p className="mb-1 font-semibold">Webhook de reservaciones</p>
        <p className="text-sm text-slate-600">En Guesty registra un webhook para los eventos <code>reservation.new</code> y <code>reservation.updated</code> con la URL:</p>
        <code className="mt-2 block break-all rounded bg-slate-100 p-2 text-xs">{typeof window !== "undefined" ? window.location.origin : ""}/api/guesty/webhook?token=&lt;GUESTY_WEBHOOK_TOKEN&gt;</code>
        <p className="mt-2 text-xs text-slate-500">Las reservaciones llenan automáticamente las estancias (entrada/salida y huésped) para el cálculo de CFE, la regla de refresh y la rotura por huésped. Ver SETUP.md, paso 7.</p>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <Shell roles={["admin"]}>
      <Guesty />
    </Shell>
  );
}
