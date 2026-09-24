"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { EstadoItem, InventarioItem, ItemChecklist, Respuesta, SesionLimpieza, TipoLimpieza } from "@/lib/types";
import { checkpointsObligatorios } from "@/lib/domain/checklist";
import { api } from "@/lib/cliente/api";
import type { FotoSubida } from "@/lib/cliente/fotos";
import { Shell } from "@/components/Shell";
import { FotoBoton } from "@/components/CameraCapture";
import { Boton, Card, Cargando, ErrorMsg, ETIQUETA_TIPO, Input, Titulo } from "@/components/ui";

const ESTADOS: { v: EstadoItem; label: string; cls: string }[] = [
  { v: "ok", label: "OK", cls: "bg-emerald-600 text-white" },
  { v: "faltante", label: "Falta", cls: "bg-amber-500 text-white" },
  { v: "dañado", label: "Dañado", cls: "bg-red-600 text-white" },
];

function Timer({ desde }: { desde: string }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((ahora - new Date(desde).getTime()) / 1000));
  return <span className="font-mono">{`${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`}</span>;
}

function ItemFila({ item, r, obligatoria, consumible, onGuardar }: { item: ItemChecklist; r?: Respuesta; obligatoria: boolean; consumible: boolean; onGuardar: (cambio: Partial<Respuesta> & { foto?: FotoSubida }) => Promise<void> }) {
  const [cant, setCant] = useState<string>(r?.cantidad_reportada != null ? String(r.cantidad_reportada) : "");
  const [nota, setNota] = useState(r?.nota ?? "");
  const [guardando, setGuardando] = useState(false);
  const estado = r?.estado;
  const pideCantidad = consumible || (estado && estado !== "ok" && item.inventarioItemId);

  const guardar = async (c: Partial<Respuesta> & { foto?: FotoSubida }) => {
    setGuardando(true);
    try {
      await onGuardar(c);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className={`border-b border-slate-100 py-3 last:border-0 ${guardando ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            {item.descripcion}
            {item.cantidad_esperada != null && <span className="ml-1 text-slate-500">(esperado: {item.cantidad_esperada})</span>}
          </p>
          {obligatoria && <p className="text-xs text-red-600">Requiere foto</p>}
        </div>
        <div className="flex gap-1">
          {ESTADOS.map((e) => (
            <button
              key={e.v}
              type="button"
              onClick={() => guardar({ estado: e.v, cantidad_reportada: cant === "" ? undefined : Number(cant), nota })}
              className={`rounded-md px-3 py-2 text-xs font-semibold ${estado === e.v ? e.cls : "bg-slate-100 text-slate-700"}`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>
      {(estado || obligatoria) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {estado && pideCantidad && (
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              className="!w-40"
              placeholder={consumible ? "Cantidad repuesta" : estado === "faltante" ? "¿Cuántas faltan?" : "¿Cuántas dañadas?"}
              value={cant}
              onChange={(e) => setCant(e.target.value)}
              onBlur={() => guardar({ estado, cantidad_reportada: cant === "" ? undefined : Number(cant), nota })}
            />
          )}
          {estado && estado !== "ok" && (
            <Input className="!w-auto flex-1" placeholder="Nota (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} onBlur={() => guardar({ estado, cantidad_reportada: cant === "" ? undefined : Number(cant), nota })} />
          )}
          {(obligatoria || (estado && estado !== "ok")) && (
            <FotoBoton etiqueta={item.descripcion} foto={r?.fotoUrl ? { url: r.fotoUrl } : null} obligatoria={obligatoria} onFoto={(f) => guardar({ estado: estado ?? "ok", cantidad_reportada: cant === "" ? undefined : Number(cant), nota, foto: f })} />
          )}
        </div>
      )}
    </div>
  );
}

function Checklist() {
  const sp = useSearchParams();
  const router = useRouter();
  const unidadId = sp.get("unidad") ?? "";
  const tipo = (sp.get("modo") ?? "turnover") as TipoLimpieza;
  const [sesion, setSesion] = useState<SesionLimpieza | null>(null);
  const [inv, setInv] = useState<Map<string, InventarioItem>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<{ duracion_min: number; tickets: string[]; movimientos: number } | null>(null);
  const iniciado = useRef(false);

  useEffect(() => {
    if (iniciado.current || !unidadId) return;
    iniciado.current = true;
    Promise.all([api<{ sesion: SesionLimpieza }>("/api/checklist/iniciar", { body: { unidadId, tipo } }), api<{ items: InventarioItem[] }>("/api/inventario")])
      .then(([s, i]) => {
        setSesion(s.sesion);
        setInv(new Map(i.items.map((x) => [x.id, x])));
      })
      .catch((e) => setError(e.message));
  }, [unidadId, tipo]);

  const obligatorios = useMemo(() => (sesion ? checkpointsObligatorios(sesion.items, sesion.checkpoints_fotograficos) : new Set<string>()), [sesion]);
  const grupos = useMemo(() => {
    const g = new Map<string, ItemChecklist[]>();
    for (const it of sesion?.items ?? []) g.set(it.categoria, [...(g.get(it.categoria) ?? []), it]);
    return [...g.entries()];
  }, [sesion]);

  if (!unidadId) return <ErrorMsg error="Falta la unidad en la liga (¿tag NFC mal grabado?)." />;
  if (error && !sesion) return <ErrorMsg error={error} />;
  if (!sesion) return <Cargando />;

  if (listo)
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="text-4xl">✅</p>
        <p className="mt-2 font-semibold">Checklist enviado</p>
        <p className="text-sm text-slate-600">
          Duración: {listo.duracion_min} min · {listo.movimientos} movimientos de inventario · {listo.tickets.length} tickets de Mtto
        </p>
        <Boton className="mt-4" onClick={() => router.push("/limpieza")}>
          Volver
        </Boton>
      </Card>
    );

  const porItem = new Map(sesion.respuestas.map((r) => [r.itemId, r]));
  const respondidos = sesion.items.filter((i) => porItem.has(i.id)).length;
  const fotosFaltan = [...obligatorios].filter((id) => !porItem.get(id)?.fotoUrl).length;

  const guardar = async (itemId: string, c: Partial<Respuesta> & { foto?: FotoSubida }) => {
    setError(null);
    try {
      const { respuesta } = await api<{ respuesta: Respuesta }>(`/api/sesiones/${sesion.id}`, {
        method: "PATCH",
        body: { itemId, estado: c.estado, cantidad_reportada: c.cantidad_reportada, nota: c.nota, foto: c.foto ? { url: c.foto.url, path: c.foto.path } : undefined, geo: c.foto?.geo },
      });
      setSesion((s) => (s ? { ...s, respuestas: [...s.respuestas.filter((x) => x.itemId !== itemId), respuesta] } : s));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const marcarRestantesOk = async () => {
    for (const it of sesion.items) if (!porItem.has(it.id) && !obligatorios.has(it.id) && inv.get(it.inventarioItemId ?? "")?.categoria !== "consumible") await guardar(it.id, { estado: "ok" });
  };

  const enviar = async () => {
    setEnviando(true);
    setError(null);
    try {
      setListo(await api(`/api/sesiones/${sesion.id}/completar`, { body: {} }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="pb-28">
      <Titulo accion={<span className="rounded-lg bg-slate-900 px-3 py-1 text-sm text-white">⏱ <Timer desde={sesion.fecha_inicio} /></span>}>
        {ETIQUETA_TIPO[sesion.tipo]}
      </Titulo>
      <p className="-mt-3 mb-4 text-sm text-slate-500">
        Plantilla v{sesion.plantilla_version} · {respondidos}/{sesion.items.length} items · {fotosFaltan} fotos pendientes
      </p>
      {grupos.map(([cat, items]) => (
        <Card key={cat} className="mb-3">
          <p className="mb-1 text-sm font-bold uppercase tracking-wide text-slate-500">{cat}</p>
          {items.map((it) => (
            <ItemFila key={it.id} item={it} r={porItem.get(it.id)} obligatoria={obligatorios.has(it.id)} consumible={inv.get(it.inventarioItemId ?? "")?.categoria === "consumible"} onGuardar={(c) => guardar(it.id, c)} />
          ))}
        </Card>
      ))}
      <div className="fixed inset-x-0 bottom-0 border-t bg-white p-3">
        <div className="mx-auto max-w-6xl">
          <ErrorMsg error={error} />
          <div className="flex gap-2">
            <Boton variante="secundario" onClick={marcarRestantesOk} className="flex-1">
              Marcar resto OK
            </Boton>
            <Boton variante="exito" onClick={enviar} disabled={enviando || fotosFaltan > 0 || respondidos < sesion.items.length} className="flex-[2]">
              {enviando ? "Enviando…" : fotosFaltan > 0 ? `Faltan ${fotosFaltan} fotos` : respondidos < sesion.items.length ? `Faltan ${sesion.items.length - respondidos} items` : "Enviar checklist"}
            </Boton>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Shell roles={["camarista", "mtto", "supervisor", "admin"]}>
      <Suspense>
        <Checklist />
      </Suspense>
    </Shell>
  );
}
