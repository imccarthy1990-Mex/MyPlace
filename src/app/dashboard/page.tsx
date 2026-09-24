"use client";
import Link from "next/link";
import { useState } from "react";
import type { Configuracion, Equipo, Notificacion, Propiedad, TicketMantenimiento } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Badge, Card, Cargando, ErrorMsg, ETIQUETA_EQUIPO, fmtDia, fmtFecha, fmtMXN, Punto, Select, Titulo, Vacio } from "@/components/ui";

interface FilaUnidad {
  unidadId: string;
  nombre: string;
  torre: string | null;
  limpieza: "verde" | "amarillo" | "rojo";
  ultimaLimpieza: string | null;
  ocupada: boolean;
  proximoCheckin: string | null;
  requiere_refresh: boolean;
  tickets_abiertos: number;
  tickets_escalados: number;
  cfe_alerta: boolean;
  cfe_ultimo_kwh_dia: number | null;
  consumibles_alerta: boolean;
  preventivo_vencidos: number;
  preventivo_proximos: number;
}
interface Dash {
  config: Configuracion;
  unidades: FilaUnidad[];
  pendientes_aprobacion: number;
  tickets_escalados: (TicketMantenimiento & { unidad_nombre?: string })[];
  minutos_por_camarista: { camaristaId: string; nombre: string; sesiones: number; minutos_promedio: number }[];
  rotura_mes_por_propiedad: Record<string, number>;
  ranking_incidencias: { unidadId: string; nombre: string; incidencias: number }[];
  preventivo_vencidos: (Equipo & { unidad_nombre?: string })[];
  preventivo_proximos_30: (Equipo & { unidad_nombre?: string })[];
  notificaciones: Notificacion[];
}

function Kpi({ label, valor, href }: { label: string; valor: string | number; href?: string }) {
  const c = (
    <Card>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-bold">{valor}</p>
    </Card>
  );
  return href ? <Link href={href}>{c}</Link> : c;
}

function ListaPrev({ titulo, xs }: { titulo: string; xs: Dash["preventivo_vencidos"] }) {
  return (
    <Card>
      <p className="mb-2 font-semibold">{titulo}</p>
      {xs.length ? (
        xs.slice(0, 15).map((e) => (
          <p key={e.id} className="border-b border-slate-100 py-1 text-sm last:border-0">
            <b>{e.unidad_nombre}</b> · {e.nombre || ETIQUETA_EQUIPO[e.tipo]} · {fmtDia(e.fecha_proximo_servicio)} <Badge>{e.atendido_por}</Badge>
          </p>
        ))
      ) : (
        <Vacio>Nada aquí.</Vacio>
      )}
    </Card>
  );
}

function Dashboard() {
  const props = useCarga<{ propiedades: Propiedad[] }>("/api/propiedades");
  const [propiedadId, setPropiedadId] = useState("");
  const { data, error, cargando, recargar } = useCarga<Dash>(`/api/dashboard${propiedadId ? `?propiedadId=${propiedadId}` : ""}`);
  const nombreProp = (id: string) => props.data?.propiedades.find((p) => p.id === id)?.nombre ?? id;
  const leer = async (id: string) => {
    await api("/api/notificaciones", { method: "PATCH", body: { id } }).catch(() => undefined);
    recargar();
  };

  return (
    <>
      <Titulo
        accion={
          <Select className="!w-auto" value={propiedadId} onChange={(e) => setPropiedadId(e.target.value)}>
            <option value="">Todas mis propiedades</option>
            {props.data?.propiedades.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </Select>
        }
      >
        Dashboard
      </Titulo>
      <ErrorMsg error={error} />
      {cargando && !data ? (
        <Cargando />
      ) : data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Kpi label="Por aprobar" valor={data.pendientes_aprobacion} href="/revisiones" />
            <Kpi label="Tickets escalados" valor={data.tickets_escalados.length} href="/mtto" />
            <Kpi label="Preventivo vencido" valor={data.preventivo_vencidos.length} href="/equipos" />
            <Kpi label="Requieren refresh" valor={data.unidades.filter((u) => u.requiere_refresh).length} />
            <Kpi label="Rotura del mes" valor={fmtMXN(Object.values(data.rotura_mes_por_propiedad).reduce((a, b) => a + b, 0))} href="/inventario" />
          </div>

          {data.notificaciones.length > 0 && (
            <Card className="border-amber-300 bg-amber-50">
              <p className="mb-2 font-semibold">Alertas</p>
              {data.notificaciones.map((n) => (
                <div key={n.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                  <span>
                    <Badge color={n.tipo === "ticket_escalado" ? "rojo" : "amarillo"}>{n.tipo.replace("_", " ")}</Badge> {n.mensaje} <span className="text-xs text-slate-500">{fmtFecha(n.fecha)}</span>
                  </span>
                  <button className="text-xs underline" onClick={() => leer(n.id)}>Enterado</button>
                </div>
              ))}
            </Card>
          )}

          <Card className="overflow-x-auto">
            <p className="mb-2 font-semibold">Semáforo por unidad</p>
            <table className="w-full min-w-[720px] text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="py-1">Unidad</th>
                  <th>Limpieza</th>
                  <th>Ocupación</th>
                  <th>Tickets</th>
                  <th>CFE</th>
                  <th>Consumibles</th>
                  <th>Preventivo</th>
                </tr>
              </thead>
              <tbody>
                {data.unidades.map((u) => (
                  <tr key={u.unidadId} className="border-t border-slate-100">
                    <td className="py-2 font-medium">
                      {u.nombre}
                      {u.torre && <span className="text-xs text-slate-500"> · {u.torre}</span>}
                    </td>
                    <td>
                      <span className="flex items-center gap-1">
                        <Punto color={u.limpieza} /> <span className="text-xs text-slate-500">{fmtFecha(u.ultimaLimpieza)}</span>
                      </span>
                      {u.requiere_refresh && <Badge color="amarillo">requiere refresh</Badge>}
                    </td>
                    <td className="text-xs">{u.ocupada ? <Badge color="azul">ocupada</Badge> : u.proximoCheckin ? `llega ${fmtFecha(u.proximoCheckin)}` : "—"}</td>
                    <td>
                      <Punto color={u.tickets_escalados ? "rojo" : u.tickets_abiertos ? "amarillo" : "verde"} /> {u.tickets_abiertos || ""}
                    </td>
                    <td>
                      <Punto color={u.cfe_alerta ? "rojo" : u.cfe_ultimo_kwh_dia == null ? "gris" : "verde"} /> <span className="text-xs">{u.cfe_ultimo_kwh_dia ?? ""}</span>
                    </td>
                    <td>
                      <Punto color={u.consumibles_alerta ? "rojo" : "verde"} />
                    </td>
                    <td>
                      <Punto color={u.preventivo_vencidos ? "rojo" : u.preventivo_proximos ? "amarillo" : "verde"} />{" "}
                      <span className="text-xs">{u.preventivo_vencidos ? `${u.preventivo_vencidos} venc.` : u.preventivo_proximos ? `${u.preventivo_proximos} próx.` : ""}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">
              Limpieza: rojo = hubo salida sin limpieza posterior · amarillo = última limpieza &gt; {data.config.horas_limpieza_verde} h. Refresh: vacía &gt; {data.config.dias_refresh} días y llegada en &lt; {data.config.horas_refresh} h. CFE/consumibles: alerta si &gt; {data.config.umbral_cfe_pct}% / {data.config.umbral_consumibles_pct}% sobre el promedio de la unidad.
            </p>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <ListaPrev titulo="Preventivo vencido" xs={data.preventivo_vencidos} />
            <ListaPrev titulo="Preventivo próximos 30 días" xs={data.preventivo_proximos_30} />
            <Card>
              <p className="mb-2 font-semibold">Minutos promedio por limpieza (30 días)</p>
              {data.minutos_por_camarista.length ? (
                data.minutos_por_camarista.map((c) => (
                  <p key={c.camaristaId} className="flex justify-between border-b border-slate-100 py-1 text-sm last:border-0">
                    <span>{c.nombre}</span>
                    <span>
                      <b>{c.minutos_promedio} min</b> · {c.sesiones} limpiezas
                    </span>
                  </p>
                ))
              ) : (
                <Vacio>Sin datos.</Vacio>
              )}
            </Card>
            <Card>
              <p className="mb-2 font-semibold">Ranking de incidencias de daño (90 días)</p>
              {data.ranking_incidencias.length ? (
                data.ranking_incidencias.map((r, i) => (
                  <p key={r.unidadId} className="flex justify-between border-b border-slate-100 py-1 text-sm last:border-0">
                    <span>
                      {i + 1}. {r.nombre}
                    </span>
                    <b>{r.incidencias}</b>
                  </p>
                ))
              ) : (
                <Vacio>Sin incidencias.</Vacio>
              )}
            </Card>
            <Card>
              <p className="mb-2 font-semibold">Costo de reposición por rotura — mes en curso</p>
              {Object.entries(data.rotura_mes_por_propiedad).length ? (
                Object.entries(data.rotura_mes_por_propiedad).map(([p, v]) => (
                  <p key={p} className="flex justify-between text-sm">
                    <span>{nombreProp(p)}</span>
                    <b>{fmtMXN(v)}</b>
                  </p>
                ))
              ) : (
                <Vacio>Sin rotura este mes.</Vacio>
              )}
            </Card>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["supervisor", "admin"]}>
      <Dashboard />
    </Shell>
  );
}
