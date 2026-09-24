"use client";
import { useState } from "react";
import type { Prioridad, StatusTicket, TicketMantenimiento } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import type { FotoSubida } from "@/lib/cliente/fotos";
import { Shell } from "@/components/Shell";
import { usePerfil } from "@/components/AuthProvider";
import { FotoBoton } from "@/components/CameraCapture";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Campo, Card, Cargando, ErrorMsg, fmtFecha, Input, Select, Titulo, Vacio } from "@/components/ui";

type T = TicketMantenimiento & { unidad_nombre: string; asignado_nombre: string | null };
const COLOR_PRIO: Record<Prioridad, string> = { critica: "rojo", alta: "rojo", media: "amarillo", baja: "gris" };
const ORIGEN: Record<string, string> = { checklist: "Checklist", preventivo_calendario: "Preventivo", reporte_manual: "Reporte" };

function Resolver({ t, onHecho }: { t: T; onHecho: () => void }) {
  const [foto, setFoto] = useState<FotoSubida | null>(null);
  const [factura, setFactura] = useState<FotoSubida | null>(null);
  const [costo, setCosto] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [notas, setNotas] = useState("");
  const [garantia, setGarantia] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const preventivo = t.origen === "preventivo_calendario";
  const pideFactura = preventivo || Number(costo) > 0;
  const enviar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await api(`/api/tickets/${t.id}`, {
        method: "PATCH",
        body: {
          status: "resuelto",
          fotoResolucion: foto && { url: foto.url, path: foto.path },
          fotoFactura: factura && { url: factura.url, path: factura.path },
          costo: Number(costo) || 0,
          proveedor,
          notas_resolucion: notas,
          cubierto_por_garantia: garantia,
        },
      });
      onHecho();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };
  return (
    <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
      <div className="flex flex-wrap gap-2">
        <FotoBoton etiqueta={`Resolución: ${t.descripcion}`} foto={foto} onFoto={setFoto} obligatoria />
        {pideFactura && <FotoBoton etiqueta={`Factura/nota: ${t.descripcion}`} foto={factura} onFoto={setFactura} obligatoria />}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Campo label="Costo (MXN)">
          <Input type="number" inputMode="decimal" min={0} value={costo} onChange={(e) => setCosto(e.target.value)} placeholder="0" />
        </Campo>
        <Campo label="Técnico / proveedor">
          <Input value={proveedor} onChange={(e) => setProveedor(e.target.value)} />
        </Campo>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" checked={garantia} onChange={(e) => setGarantia(e.target.checked)} /> Cubierto por garantía
        </label>
      </div>
      <Input placeholder="Notas de resolución" value={notas} onChange={(e) => setNotas(e.target.value)} />
      <ErrorMsg error={error} />
      <Boton variante="exito" onClick={enviar} disabled={enviando || !foto || (pideFactura && !factura)}>
        {enviando ? "Guardando…" : "Marcar resuelto"}
      </Boton>
    </div>
  );
}

function Ticket({ t, mttos, onCambio }: { t: T; mttos: { id: string; nombre: string; propiedadesAsignadas: string[] }[]; onCambio: () => void }) {
  const perfil = usePerfil();
  const gestor = perfil.rol !== "mtto";
  const [resolviendo, setResolviendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const patch = async (body: Record<string, unknown>) => {
    try {
      await api(`/api/tickets/${t.id}`, { method: "PATCH", body });
      onCambio();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Card className={`mb-3 ${t.escalado ? "border-red-400" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge color={COLOR_PRIO[t.prioridad]}>{t.prioridad}</Badge>
        <Badge color={t.origen === "preventivo_calendario" ? "azul" : "gris"}>{ORIGEN[t.origen]}</Badge>
        <Badge color={t.status === "en_proceso" ? "amarillo" : t.status === "resuelto" ? "verde" : "gris"}>{t.status}</Badge>
        {t.escalado && <Badge color="rojo">ESCALADO</Badge>}
        <span className="ml-auto text-xs text-slate-500">{fmtFecha(t.fecha_apertura)}</span>
      </div>
      <p className="mt-2 font-semibold">{t.unidad_nombre}</p>
      <p className="text-sm">{t.descripcion}</p>
      {t.fotoEvidencia_url && (
        <a href={t.fotoEvidencia_url} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.fotoEvidencia_url} alt="Evidencia" className="mt-2 h-24 rounded-lg object-cover" />
        </a>
      )}
      <p className="mt-1 text-xs text-slate-500">Asignado a: {t.asignado_nombre ?? "sin asignar"}</p>
      {t.status !== "resuelto" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {t.status === "abierto" && (
            <Boton variante="secundario" onClick={() => patch({ status: "en_proceso" })}>
              Empezar
            </Boton>
          )}
          <Boton variante="exito" onClick={() => setResolviendo(!resolviendo)}>
            Resolver
          </Boton>
          {gestor && (
            <>
              <Select className="!w-auto" value={t.asignadoA ?? ""} onChange={(e) => patch({ asignadoA: e.target.value || null })}>
                <option value="">Sin asignar</option>
                {mttos.filter((m) => m.propiedadesAsignadas.includes(t.propiedadId)).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </Select>
              <Select className="!w-auto" value={t.prioridad} onChange={(e) => patch({ prioridad: e.target.value })}>
                {["baja", "media", "alta", "critica"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </>
          )}
        </div>
      )}
      {t.status === "resuelto" && gestor && (
        <Boton variante="secundario" className="mt-2" onClick={() => patch({ status: "abierto" as StatusTicket })}>
          Reabrir
        </Boton>
      )}
      <ErrorMsg error={error} />
      {resolviendo && <Resolver t={t} onHecho={onCambio} />}
    </Card>
  );
}

function Tickets() {
  const perfil = usePerfil();
  const [resueltos, setResueltos] = useState(false);
  const { data, error, cargando, recargar } = useCarga<{ tickets: T[] }>(`/api/tickets${resueltos ? "?resueltos=1" : ""}`);
  const us = useCarga<{ usuarios: { id: string; nombre: string; rol: string; propiedadesAsignadas: string[] }[] }>(perfil.rol === "mtto" ? null : "/api/usuarios");
  const mttos = (us.data?.usuarios ?? []).filter((u) => u.rol === "mtto");
  return (
    <>
      <Titulo
        accion={
          <label className="text-sm">
            <input type="checkbox" checked={resueltos} onChange={(e) => setResueltos(e.target.checked)} /> Ver resueltos
          </label>
        }
      >
        {perfil.rol === "mtto" ? "Mis tickets" : "Tickets de mantenimiento"}
      </Titulo>
      <ErrorMsg error={error} />
      {cargando ? <Cargando /> : !data?.tickets.length ? <Vacio>Sin tickets pendientes 🎉</Vacio> : data.tickets.map((t) => <Ticket key={t.id} t={t} mttos={mttos} onCambio={recargar} />)}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["mtto", "supervisor", "admin"]}>
      <Tickets />
    </Shell>
  );
}
