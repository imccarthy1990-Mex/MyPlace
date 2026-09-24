"use client";
import { useState } from "react";
import { TIPOS_EQUIPO, TIPOS_LIMPIEZA, type InventarioItem, type ItemChecklist, type PlantillaChecklist, type Propiedad, type TipoLimpieza, type Unidad } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Campo, Card, Cargando, ErrorMsg, ETIQUETA_EQUIPO, ETIQUETA_TIPO, fmtFecha, Input, Select, Titulo } from "@/components/ui";

type Borrador = { nombre: string; tipo: TipoLimpieza; propiedadId: string; unidadId: string; items: ItemChecklist[] };

function Editor({ base, props, unidades, inv, onHecho }: { base: Borrador; props: Propiedad[]; unidades: Unidad[]; inv: InventarioItem[]; onHecho: () => void }) {
  const [b, setB] = useState<Borrador>(base);
  const [error, setError] = useState<string | null>(null);
  const setItem = (i: number, c: Partial<ItemChecklist>) => setB((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...c } : it)) }));
  const mover = (i: number, d: number) =>
    setB((x) => {
      const items = [...x.items];
      const j = i + d;
      if (j < 0 || j >= items.length) return x;
      [items[i], items[j]] = [items[j], items[i]];
      return { ...x, items };
    });
  const fotos = b.items.filter((i) => i.requiere_foto).length;
  const guardar = async () => {
    setError(null);
    try {
      await api("/api/plantillas", { body: { ...b, propiedadId: b.unidadId ? null : b.propiedadId || null, unidadId: b.unidadId || null } });
      onHecho();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Card className="mb-4">
      <div className="grid gap-2 sm:grid-cols-4">
        <Campo label="Nombre"><Input value={b.nombre} onChange={(e) => setB({ ...b, nombre: e.target.value })} /></Campo>
        <Campo label="Tipo">
          <Select value={b.tipo} onChange={(e) => setB({ ...b, tipo: e.target.value as TipoLimpieza })}>
            {TIPOS_LIMPIEZA.map((t) => <option key={t} value={t}>{ETIQUETA_TIPO[t]}</option>)}
          </Select>
        </Campo>
        <Campo label="Propiedad (vacío = global)">
          <Select value={b.propiedadId} onChange={(e) => setB({ ...b, propiedadId: e.target.value, unidadId: "" })}>
            <option value="">Global</option>
            {props.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </Select>
        </Campo>
        <Campo label="Unidad específica (opcional)">
          <Select value={b.unidadId} onChange={(e) => setB({ ...b, unidadId: e.target.value })}>
            <option value="">—</option>
            {unidades.filter((u) => !b.propiedadId || u.propiedadId === b.propiedadId).map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
          </Select>
        </Campo>
      </div>
      <p className={`my-2 text-sm ${fotos > 8 ? "text-red-600" : "text-slate-600"}`}>Checkpoints fotográficos: {fotos} / 8 máx.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr><th>Categoría</th><th>Descripción</th><th>Cant. fija</th><th>Inventario</th><th>Equipo</th><th>Foto</th><th>Ticket</th><th /></tr>
          </thead>
          <tbody>
            {b.items.map((it, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="pr-1"><Input value={it.categoria} onChange={(e) => setItem(i, { categoria: e.target.value })} /></td>
                <td className="pr-1"><Input value={it.descripcion} onChange={(e) => setItem(i, { descripcion: e.target.value })} /></td>
                <td className="w-20 pr-1"><Input type="number" value={it.cantidad_esperada ?? ""} placeholder="par" onChange={(e) => setItem(i, { cantidad_esperada: e.target.value === "" ? undefined : Number(e.target.value) })} /></td>
                <td className="pr-1">
                  <Select value={it.inventarioItemId ?? ""} onChange={(e) => setItem(i, { inventarioItemId: e.target.value || undefined })}>
                    <option value="">—</option>
                    {inv.map((x) => <option key={x.id} value={x.id}>{x.nombre} ({x.categoria})</option>)}
                  </Select>
                </td>
                <td className="pr-1">
                  <Select value={it.equipoTipo ?? ""} onChange={(e) => setItem(i, { equipoTipo: (e.target.value || undefined) as ItemChecklist["equipoTipo"] })}>
                    <option value="">—</option>
                    {TIPOS_EQUIPO.map((t) => <option key={t} value={t}>{ETIQUETA_EQUIPO[t]}</option>)}
                  </Select>
                </td>
                <td className="text-center"><input type="checkbox" checked={it.requiere_foto} onChange={(e) => setItem(i, { requiere_foto: e.target.checked })} /></td>
                <td className="text-center"><input type="checkbox" checked={!!it.genera_ticket} onChange={(e) => setItem(i, { genera_ticket: e.target.checked })} title="Abre ticket de Mtto si se marca dañado" /></td>
                <td className="whitespace-nowrap">
                  <button className="px-1" onClick={() => mover(i, -1)}>↑</button>
                  <button className="px-1" onClick={() => mover(i, 1)}>↓</button>
                  <button className="px-1 text-red-600" onClick={() => setB({ ...b, items: b.items.filter((_, j) => j !== i) })}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex gap-2">
        <Boton variante="secundario" onClick={() => setB({ ...b, items: [...b.items, { id: `item_${Date.now().toString(36)}`, categoria: b.items.at(-1)?.categoria ?? "General", descripcion: "", requiere_foto: false }] })}>+ Item</Boton>
        <Boton onClick={guardar} disabled={fotos > 8}>Guardar como nueva versión</Boton>
      </div>
      <ErrorMsg error={error} />
      <p className="mt-2 text-xs text-slate-500">Guardar nunca sobreescribe: crea la siguiente versión para ese alcance y tipo. Las limpiezas ya hechas conservan la versión con la que se hicieron.</p>
    </Card>
  );
}

function Plantillas() {
  const { data, error, cargando, recargar } = useCarga<{ plantillas: PlantillaChecklist[] }>("/api/plantillas");
  const props = useCarga<{ propiedades: Propiedad[] }>("/api/propiedades");
  const un = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const inv = useCarga<{ items: InventarioItem[] }>("/api/inventario");
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const alcance = (p: PlantillaChecklist) =>
    p.unidadId ? `Unidad: ${un.data?.unidades.find((u) => u.id === p.unidadId)?.nombre ?? p.unidadId}` : p.propiedadId ? `Propiedad: ${props.data?.propiedades.find((x) => x.id === p.propiedadId)?.nombre ?? p.propiedadId}` : "Global";
  const listo = props.data && un.data && inv.data;
  return (
    <>
      <Titulo accion={<Boton onClick={() => setBorrador({ nombre: "", tipo: "turnover", propiedadId: "", unidadId: "", items: [] })}>+ Plantilla</Boton>}>Plantillas de checklist</Titulo>
      {borrador && listo && <Editor key={JSON.stringify(borrador).length + borrador.nombre} base={borrador} props={props.data!.propiedades} unidades={un.data!.unidades} inv={inv.data!.items} onHecho={() => { setBorrador(null); recargar(); }} />}
      <ErrorMsg error={error} />
      {cargando ? <Cargando /> : data?.plantillas.map((p) => (
        <Card key={p.id} className="mb-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{p.nombre}</span>
            <Badge color="azul">{ETIQUETA_TIPO[p.tipo]}</Badge>
            <Badge>v{p.version}</Badge>
            <span className="text-slate-500">{alcance(p)} · {p.items.length} items · {p.checkpoints_fotograficos.length} fotos · desde {fmtFecha(p.vigente_desde)}</span>
            <Boton variante="secundario" className="ml-auto" onClick={() => { setBorrador({ nombre: p.nombre, tipo: p.tipo, propiedadId: p.propiedadId ?? "", unidadId: p.unidadId ?? "", items: p.items.map((i) => ({ ...i })) }); window.scrollTo(0, 0); }}>
              Editar → nueva versión
            </Boton>
          </div>
        </Card>
      ))}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["admin"]}>
      <Plantillas />
    </Shell>
  );
}
