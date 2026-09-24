"use client";
import { useState } from "react";
import type { CategoriaInventario, InventarioItem } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { usePerfil } from "@/components/AuthProvider";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Card, Cargando, ErrorMsg, fmtFecha, fmtMXN, Input, Select, Titulo, Vacio } from "@/components/ui";

const parTexto = (p: Record<string, number>) => Object.entries(p).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, v]) => `${k}:${v}`).join(", ");
const parParse = (s: string) => Object.fromEntries(s.split(",").map((x) => x.split(":").map((y) => y.trim())).filter((x) => x.length === 2 && x[0] && x[1]).map(([k, v]) => [k, Number(v)]));

function FilaItem({ it, editable, onHecho }: { it?: InventarioItem; editable: boolean; onHecho: () => void }) {
  const [f, setF] = useState({ nombre: it?.nombre ?? "", categoria: it?.categoria ?? ("vajilla" as CategoriaInventario), costo: String(it?.costo_unitario_reposicion ?? ""), par: it ? parTexto(it.par_level_por_capacidad) : "2:4, 4:6, 6:8" });
  const [error, setError] = useState<string | null>(null);
  const guardar = async () => {
    try {
      await api(it ? `/api/inventario/${it.id}` : "/api/inventario", { method: it ? "PATCH" : "POST", body: { nombre: f.nombre, categoria: f.categoria, costo_unitario_reposicion: Number(f.costo), par_level_por_capacidad: parParse(f.par) } });
      setError(null);
      onHecho();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  if (!editable && it)
    return (
      <tr className="border-t border-slate-100">
        <td className="py-1">{it.nombre}</td>
        <td><Badge>{it.categoria}</Badge></td>
        <td>{fmtMXN(it.costo_unitario_reposicion)}</td>
        <td className="text-xs">{parTexto(it.par_level_por_capacidad)}</td>
        <td />
      </tr>
    );
  return (
    <tr className="border-t border-slate-100">
      <td className="py-1 pr-1"><Input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Nombre" /></td>
      <td className="pr-1">
        <Select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value as CategoriaInventario })}>
          <option value="vajilla">vajilla</option>
          <option value="blancos">blancos</option>
          <option value="consumible">consumible</option>
        </Select>
      </td>
      <td className="pr-1"><Input type="number" value={f.costo} onChange={(e) => setF({ ...f, costo: e.target.value })} placeholder="$" /></td>
      <td className="pr-1"><Input value={f.par} onChange={(e) => setF({ ...f, par: e.target.value })} title="capacidad:cantidad separados por coma" /></td>
      <td>
        <Boton variante="secundario" onClick={guardar}>{it ? "Guardar" : "Agregar"}</Boton>
        <ErrorMsg error={error} />
      </td>
    </tr>
  );
}

interface Rotura {
  por_unidad: { unidadId: string; unidad: string; piezas: number; costo: number; eventos: number }[];
  por_huesped: { estanciaId: string; huesped: string; unidad?: string; checkout?: string; piezas: number; costo: number }[];
}

function Inventario() {
  const perfil = usePerfil();
  const cat = useCarga<{ items: InventarioItem[] }>("/api/inventario");
  const [dias, setDias] = useState(90);
  const rot = useCarga<Rotura>(`/api/inventario/rotura?dias=${dias}`);
  const admin = perfil.rol === "admin";
  return (
    <>
      <Titulo>Inventario</Titulo>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold">Rotura / faltantes por unidad</p>
            <Select className="!w-auto" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              <option value={30}>30 días</option>
              <option value={90}>90 días</option>
              <option value={365}>12 meses</option>
            </Select>
          </div>
          {rot.cargando ? <Cargando /> : rot.data?.por_unidad.length ? rot.data.por_unidad.map((u) => (
            <p key={u.unidadId} className="flex justify-between border-b border-slate-100 py-1 text-sm">
              <span>{u.unidad}</span>
              <span>{u.piezas} pzas · {u.eventos} eventos · <b>{fmtMXN(u.costo)}</b></span>
            </p>
          )) : <Vacio>Sin rotura en el periodo.</Vacio>}
        </Card>
        <Card>
          <p className="mb-2 font-semibold">Rotura por huésped</p>
          {rot.data?.por_huesped.length ? rot.data.por_huesped.map((h) => (
            <p key={h.estanciaId} className="flex justify-between border-b border-slate-100 py-1 text-sm">
              <span>{h.huesped} <span className="text-xs text-slate-500">· {h.unidad} · salida {fmtFecha(h.checkout)}</span></span>
              <span>{h.piezas} pzas · <b>{fmtMXN(h.costo)}</b></span>
            </p>
          )) : <Vacio>Sin rotura ligada a huéspedes.</Vacio>}
        </Card>
      </div>
      <Card className="mt-4 overflow-x-auto">
        <p className="mb-1 font-semibold">Catálogo y par levels</p>
        <p className="mb-2 text-xs text-slate-500">Par level: &quot;capacidad:cantidad&quot;. Ej. &quot;2:4, 4:6, 6:8&quot; = unidad de 2 huéspedes lleva 4; de 4–5 lleva 6; de 6+ lleva 8.</p>
        <ErrorMsg error={cat.error} />
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr><th>Item</th><th>Categoría</th><th>Costo reposición</th><th>Par level</th><th /></tr>
          </thead>
          <tbody>
            {cat.data?.items.map((it) => <FilaItem key={it.id} it={it} editable={admin} onHecho={cat.recargar} />)}
            {admin && <FilaItem key={`nuevo-${cat.data?.items.length}`} editable onHecho={cat.recargar} />}
          </tbody>
        </table>
      </Card>
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["supervisor", "admin"]}>
      <Inventario />
    </Shell>
  );
}
