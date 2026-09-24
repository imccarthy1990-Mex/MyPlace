"use client";
import { useMemo, useState } from "react";
import { TIPOS_EQUIPO, type Equipo, type HistorialServicio, type Unidad } from "@/lib/types";
import { clasificarVencimiento, INTERVALO_DEFAULT_DIAS, ATENDIDO_POR_DEFAULT } from "@/lib/domain/mantenimiento";
import { api } from "@/lib/cliente/api";
import type { FotoSubida } from "@/lib/cliente/fotos";
import { Shell } from "@/components/Shell";
import { usePerfil } from "@/components/AuthProvider";
import { FotoBoton } from "@/components/CameraCapture";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Campo, Card, Cargando, ErrorMsg, ETIQUETA_EQUIPO, fmtDia, fmtMXN, Input, Select, Titulo, Vacio } from "@/components/ui";

const COLOR_V = { vencido: "rojo", proximo_30: "amarillo", ok: "verde", sin_fecha: "gris" } as const;
const TXT_V = { vencido: "Vencido", proximo_30: "Próximos 30 días", ok: "Al día", sin_fecha: "Sin fecha" } as const;

function FormEquipo({ unidades, equipo, onHecho }: { unidades: Unidad[]; equipo?: Equipo; onHecho: () => void }) {
  const [f, setF] = useState<Partial<Equipo>>(equipo ?? { tipo: "ac", unidadId: "", intervalo_servicio_dias: 180, atendido_por: "mtto" });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Equipo, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(equipo ? `/api/equipos/${equipo.id}` : "/api/equipos", { method: equipo ? "PATCH" : "POST", body: f });
      onHecho();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <form onSubmit={guardar} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-3">
      {!equipo && (
        <Campo label="Unidad">
          <Select value={f.unidadId} onChange={(e) => set("unidadId", e.target.value)} required>
            <option value="">…</option>
            {unidades.map((u) => (
              <option key={u.id} value={u.id}>{u.nombre}</option>
            ))}
          </Select>
        </Campo>
      )}
      <Campo label="Tipo">
        <Select
          value={f.tipo}
          onChange={(e) => {
            const t = e.target.value as Equipo["tipo"];
            setF((x) => ({ ...x, tipo: t, intervalo_servicio_dias: INTERVALO_DEFAULT_DIAS[t], atendido_por: ATENDIDO_POR_DEFAULT[t] }));
          }}
        >
          {TIPOS_EQUIPO.map((t) => (
            <option key={t} value={t}>{ETIQUETA_EQUIPO[t]}</option>
          ))}
        </Select>
      </Campo>
      <Campo label="Nombre (ej. A/C recámara)"><Input value={f.nombre ?? ""} onChange={(e) => set("nombre", e.target.value)} /></Campo>
      <Campo label="Atendido por">
        <Select value={f.atendido_por} onChange={(e) => set("atendido_por", e.target.value)}>
          <option value="mtto">Mtto (servicio del equipo)</option>
          <option value="camarista">Camarista (rondín / baterías)</option>
        </Select>
      </Campo>
      <Campo label="Marca / modelo"><Input value={f.marca_modelo ?? ""} onChange={(e) => set("marca_modelo", e.target.value)} /></Campo>
      <Campo label="Proveedor"><Input value={f.proveedor ?? ""} onChange={(e) => set("proveedor", e.target.value)} /></Campo>
      <Campo label="Instalación"><Input type="date" value={f.fecha_instalacion ?? ""} onChange={(e) => set("fecha_instalacion", e.target.value)} /></Campo>
      <Campo label="Garantía vence"><Input type="date" value={f.garantia_vence ?? ""} onChange={(e) => set("garantia_vence", e.target.value)} /></Campo>
      <Campo label="Último servicio"><Input type="date" value={f.fecha_ultimo_servicio ?? ""} onChange={(e) => set("fecha_ultimo_servicio", e.target.value)} /></Campo>
      <Campo label="Intervalo (días)"><Input type="number" min={1} value={f.intervalo_servicio_dias ?? ""} onChange={(e) => set("intervalo_servicio_dias", Number(e.target.value))} /></Campo>
      {equipo && (
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" checked={f.activo !== false} onChange={(e) => set("activo", e.target.checked)} /> Activo
        </label>
      )}
      <div className="flex items-end"><Boton>{equipo ? "Guardar" : "Agregar equipo"}</Boton></div>
      <div className="sm:col-span-3"><ErrorMsg error={error} /></div>
    </form>
  );
}

function Servicios({ equipo, onHecho }: { equipo: Equipo; onHecho: () => void }) {
  const h = useCarga<{ servicios: HistorialServicio[] }>(`/api/equipos/${equipo.id}/servicios`);
  const [f, setF] = useState({ tipo: "preventivo", tecnico_o_proveedor: "", costo: "", notas: "", cubierto_por_garantia: false, fecha: new Date().toISOString().slice(0, 10) });
  const [trabajo, setTrabajo] = useState<FotoSubida | null>(null);
  const [factura, setFactura] = useState<FotoSubida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const guardar = async () => {
    setError(null);
    try {
      await api(`/api/equipos/${equipo.id}/servicios`, {
        body: { ...f, fecha: `${f.fecha}T18:00:00Z`, costo: Number(f.costo) || 0, fotoTrabajo: trabajo && { url: trabajo.url, path: trabajo.path }, fotoFactura: factura && { url: factura.url, path: factura.path } },
      });
      setTrabajo(null);
      setFactura(null);
      h.recargar();
      onHecho();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
      <p className="text-sm font-semibold">Registrar servicio</p>
      <div className="grid gap-2 sm:grid-cols-4">
        <Select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
          <option value="preventivo">Preventivo</option>
          <option value="reactivo">Reactivo</option>
        </Select>
        <Input type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
        <Input placeholder="Técnico / proveedor" value={f.tecnico_o_proveedor} onChange={(e) => setF({ ...f, tecnico_o_proveedor: e.target.value })} />
        <Input type="number" placeholder="Costo MXN" value={f.costo} onChange={(e) => setF({ ...f, costo: e.target.value })} />
      </div>
      <Input placeholder="Notas" value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} />
      <div className="flex flex-wrap items-center gap-2">
        <FotoBoton etiqueta={`Trabajo ${equipo.nombre ?? equipo.tipo}`} foto={trabajo} onFoto={setTrabajo} obligatoria />
        <FotoBoton etiqueta={`Factura ${equipo.nombre ?? equipo.tipo}`} foto={factura} onFoto={setFactura} obligatoria />
        <label className="text-sm"><input type="checkbox" checked={f.cubierto_por_garantia} onChange={(e) => setF({ ...f, cubierto_por_garantia: e.target.checked })} /> Cubierto por garantía</label>
        <Boton onClick={guardar} disabled={!trabajo || !factura || !f.tecnico_o_proveedor}>Guardar servicio</Boton>
      </div>
      <ErrorMsg error={error} />
      <p className="text-sm font-semibold">Historial</p>
      {h.data?.servicios.length ? (
        h.data.servicios.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-2 border-b border-slate-200 py-1 text-sm">
            <Badge color={s.tipo === "preventivo" ? "azul" : "amarillo"}>{s.tipo}</Badge>
            {fmtDia(s.fecha)} · {s.tecnico_o_proveedor} · {fmtMXN(s.costo)} {s.cubierto_por_garantia && <Badge color="verde">garantía</Badge>}
            <a className="underline" href={s.fotoTrabajo_url} target="_blank" rel="noreferrer">trabajo</a>
            {s.fotoFactura_url && <a className="underline" href={s.fotoFactura_url} target="_blank" rel="noreferrer">factura</a>}
          </div>
        ))
      ) : (
        <p className="text-xs text-slate-500">Sin servicios registrados.</p>
      )}
    </div>
  );
}

function Equipos() {
  const perfil = usePerfil();
  const u = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const { data, error, cargando, recargar } = useCarga<{ equipos: Equipo[] }>("/api/equipos");
  const [filtro, setFiltro] = useState<"todos" | "vencido" | "proximo_30">("todos");
  const [nuevo, setNuevo] = useState(false);
  const [abierto, setAbierto] = useState<{ id: string; modo: "editar" | "servicio" } | null>(null);
  const nombres = useMemo(() => new Map((u.data?.unidades ?? []).map((x) => [x.id, x.nombre])), [u.data]);
  const lista = (data?.equipos ?? [])
    .filter((e) => nombres.has(e.unidadId))
    .map((e) => ({ ...e, estado: clasificarVencimiento(e.fecha_proximo_servicio) }))
    .filter((e) => filtro === "todos" || e.estado === filtro)
    .sort((a, b) => (a.fecha_proximo_servicio ?? "9").localeCompare(b.fecha_proximo_servicio ?? "9"));
  return (
    <>
      <Titulo accion={perfil.rol === "admin" && <Boton variante="secundario" onClick={() => setNuevo(!nuevo)}>+ Equipo</Boton>}>Equipos y mantenimiento preventivo</Titulo>
      {nuevo && u.data && <FormEquipo unidades={u.data.unidades} onHecho={() => { setNuevo(false); recargar(); }} />}
      <div className="my-3 flex gap-2">
        {(["todos", "vencido", "proximo_30"] as const).map((x) => (
          <Boton key={x} variante={filtro === x ? "primario" : "secundario"} onClick={() => setFiltro(x)}>
            {x === "todos" ? "Todos" : TXT_V[x]}
          </Boton>
        ))}
      </div>
      <ErrorMsg error={error} />
      {cargando ? <Cargando /> : !lista.length ? <Vacio>Sin equipos en esta vista.</Vacio> : lista.map((e) => (
        <Card key={e.id} className={`mb-2 ${e.activo === false ? "opacity-50" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={COLOR_V[e.estado]}>{TXT_V[e.estado]}</Badge>
            <span className="font-semibold">{nombres.get(e.unidadId)}</span>
            <span className="text-sm">· {e.nombre || ETIQUETA_EQUIPO[e.tipo]} {e.marca_modelo ? `(${e.marca_modelo})` : ""}</span>
            <Badge>{e.atendido_por}</Badge>
            <span className="ml-auto text-xs text-slate-500">
              Último: {fmtDia(e.fecha_ultimo_servicio)} · Próximo: <b>{fmtDia(e.fecha_proximo_servicio)}</b> · c/{e.intervalo_servicio_dias} días
              {e.garantia_vence ? ` · Garantía: ${fmtDia(e.garantia_vence)}` : ""}
            </span>
          </div>
          <div className="mt-2 flex gap-2">
            {perfil.rol !== "camarista" && <Boton variante="secundario" onClick={() => setAbierto(abierto?.id === e.id && abierto.modo === "servicio" ? null : { id: e.id, modo: "servicio" })}>Servicios</Boton>}
            {perfil.rol === "admin" && <Boton variante="secundario" onClick={() => setAbierto(abierto?.id === e.id && abierto.modo === "editar" ? null : { id: e.id, modo: "editar" })}>Editar</Boton>}
          </div>
          {abierto?.id === e.id && abierto.modo === "servicio" && <Servicios equipo={e} onHecho={recargar} />}
          {abierto?.id === e.id && abierto.modo === "editar" && u.data && <FormEquipo unidades={u.data.unidades} equipo={e} onHecho={() => { setAbierto(null); recargar(); }} />}
        </Card>
      ))}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["mtto", "supervisor", "admin"]}>
      <Equipos />
    </Shell>
  );
}
