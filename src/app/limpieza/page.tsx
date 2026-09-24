"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import type { SesionLimpieza, TipoLimpieza, Unidad } from "@/lib/types";
import { Shell } from "@/components/Shell";
import { usePerfil } from "@/components/AuthProvider";
import { useCarga } from "@/components/useCarga";
import { Badge, Card, Cargando, ErrorMsg, ETIQUETA_TIPO, fmtFecha, Titulo, Vacio } from "@/components/ui";

const COLOR_STATUS: Record<string, string> = { en_progreso: "azul", completado: "amarillo", aprobado: "verde", rechazado: "rojo" };

function Lista() {
  const perfil = usePerfil();
  const modo = useSearchParams().get("modo");
  const soloRondin = perfil.rol === "mtto" || modo === "rondin";
  const tipos: TipoLimpieza[] = soloRondin ? ["rondin"] : ["turnover", "stay_over", "deep_clean", "rondin"];
  const u = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const s = useCarga<{ sesiones: SesionLimpieza[] }>("/api/sesiones?mias=1");
  const mias = (s.data?.sesiones ?? []).filter((x) => x.camaristaId === perfil.id);
  const abiertas = mias.filter((x) => x.status === "en_progreso");
  const nombre = (id: string) => u.data?.unidades.find((x) => x.id === id)?.nombre ?? id;

  return (
    <>
      <Titulo>{soloRondin ? "Rondines" : "Mis limpiezas"}</Titulo>
      <ErrorMsg error={u.error || s.error} />
      {abiertas.length > 0 && (
        <Card className="mb-4 border-sky-300 bg-sky-50">
          <p className="mb-2 text-sm font-semibold">En progreso</p>
          {abiertas.map((x) => (
            <Link key={x.id} href={`/checklist?unidad=${x.unidadId}&modo=${x.tipo}`} className="block py-1 text-sm underline">
              {nombre(x.unidadId)} — {ETIQUETA_TIPO[x.tipo]} (desde {fmtFecha(x.fecha_inicio)})
            </Link>
          ))}
        </Card>
      )}
      {u.cargando ? (
        <Cargando />
      ) : !u.data?.unidades.length ? (
        <Vacio>No tienes unidades asignadas. Pide al Admin que te asigne.</Vacio>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {u.data.unidades.map((un) => (
            <Card key={un.id}>
              <p className="font-semibold">{un.nombre}</p>
              <p className="mb-3 text-xs text-slate-500">
                {un.torre ? `${un.torre} · ` : ""}
                {un.capacidad_huespedes} huéspedes
              </p>
              <div className="flex flex-wrap gap-2">
                {tipos.map((t) => (
                  <Link key={t} href={`/checklist?unidad=${un.id}&modo=${t}`} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white">
                    {ETIQUETA_TIPO[t]}
                  </Link>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
      <h2 className="mb-2 mt-6 font-semibold">Historial reciente</h2>
      <Card>
        {mias.filter((x) => x.status !== "en_progreso").slice(0, 20).map((x) => (
          <div key={x.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0">
            <span>
              {nombre(x.unidadId)} · {ETIQUETA_TIPO[x.tipo]} · {fmtFecha(x.fecha_inicio)} · {x.duracion_min ?? "—"} min
              {x.comentario_revision ? <span className="block text-xs text-red-700">{x.comentario_revision}</span> : null}
            </span>
            <Badge color={COLOR_STATUS[x.status]}>{x.status}</Badge>
          </div>
        ))}
        {!mias.some((x) => x.status !== "en_progreso") && <Vacio>Sin limpiezas recientes.</Vacio>}
      </Card>
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["camarista", "mtto", "supervisor", "admin"]}>
      <Suspense>
        <Lista />
      </Suspense>
    </Shell>
  );
}
