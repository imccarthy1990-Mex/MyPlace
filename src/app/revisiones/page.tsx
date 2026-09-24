"use client";
import { useState } from "react";
import type { SesionLimpieza, Unidad } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Card, Cargando, ErrorMsg, ETIQUETA_TIPO, fmtFecha, Input, Titulo, Vacio } from "@/components/ui";

function Detalle({ s, onHecho }: { s: SesionLimpieza; onHecho: () => void }) {
  const [comentario, setComentario] = useState("");
  const [error, setError] = useState<string | null>(null);
  const porItem = new Map(s.respuestas.map((r) => [r.itemId, r]));
  const decidir = async (decision: "aprobado" | "rechazado") => {
    try {
      await api(`/api/sesiones/${s.id}/revision`, { body: { decision, comentario } });
      onHecho();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const incidencias = s.items.filter((i) => porItem.get(i.id)?.estado !== "ok");
  const fotos = s.items.filter((i) => porItem.get(i.id)?.fotoUrl);
  return (
    <div className="mt-3 space-y-3">
      {incidencias.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Incidencias</p>
          {incidencias.map((i) => {
            const r = porItem.get(i.id)!;
            return (
              <p key={i.id} className="text-sm">
                <Badge color={r.estado === "dañado" ? "rojo" : "amarillo"}>{r.estado}</Badge> {i.descripcion} {r.cantidad_reportada ? `× ${r.cantidad_reportada}` : ""} {r.nota ? `— ${r.nota}` : ""}
              </p>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {fotos.map((i) => {
          const r = porItem.get(i.id)!;
          return (
            <a key={i.id} href={r.fotoUrl} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.fotoUrl} alt={i.descripcion} className="aspect-square w-full rounded-lg object-cover" />
              <span className="text-xs text-slate-600">
                {i.descripcion}
                {r.geo ? " · GPS ✓" : " · sin GPS"}
              </span>
            </a>
          );
        })}
      </div>
      <Input placeholder="Comentario (obligatorio si rechazas)" value={comentario} onChange={(e) => setComentario(e.target.value)} />
      <ErrorMsg error={error} />
      <div className="flex gap-2">
        <Boton variante="exito" onClick={() => decidir("aprobado")}>
          Aprobar
        </Boton>
        <Boton variante="peligro" onClick={() => decidir("rechazado")}>
          Rechazar
        </Boton>
      </div>
    </div>
  );
}

function Revisiones() {
  const { data, error, cargando, recargar } = useCarga<{ sesiones: SesionLimpieza[] }>("/api/sesiones?status=completado");
  const u = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const [abierta, setAbierta] = useState<string | null>(null);
  const nombre = (id: string) => u.data?.unidades.find((x) => x.id === id)?.nombre ?? id;
  return (
    <>
      <Titulo>Checklists por revisar</Titulo>
      <ErrorMsg error={error} />
      {cargando ? (
        <Cargando />
      ) : !data?.sesiones.length ? (
        <Vacio>No hay checklists pendientes de aprobación.</Vacio>
      ) : (
        data.sesiones.map((s) => (
          <Card key={s.id} className="mb-3">
            <button className="w-full text-left" onClick={() => setAbierta(abierta === s.id ? null : s.id)}>
              <p className="font-semibold">
                {nombre(s.unidadId)} · {ETIQUETA_TIPO[s.tipo]}
              </p>
              <p className="text-xs text-slate-500">
                {s.camarista_nombre} · {fmtFecha(s.fecha_inicio)} · {s.duracion_min} min · {s.respuestas.filter((r) => r.estado !== "ok").length} incidencias
              </p>
            </button>
            {abierta === s.id && (
              <Detalle
                s={s}
                onHecho={() => {
                  setAbierta(null);
                  recargar();
                }}
              />
            )}
          </Card>
        ))
      )}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["supervisor", "admin"]}>
      <Revisiones />
    </Shell>
  );
}
