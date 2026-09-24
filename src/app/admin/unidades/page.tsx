"use client";
import { useState } from "react";
import { CIUDADES, type Ciudad, type Propiedad, type Unidad } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Campo, Card, ErrorMsg, Input, Select, Titulo } from "@/components/ui";

function FormUnidad({ u, props, onHecho }: { u?: Unidad; props: Propiedad[]; onHecho: () => void }) {
  const [f, setF] = useState<Partial<Unidad>>(u ?? { propiedadId: props[0]?.id, nombre: "", capacidad_huespedes: 4, tiene_alberca_privada: false, tiene_jacuzzi_privado: false, guesty_listing_id: "" });
  const [error, setError] = useState<string | null>(null);
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(u ? `/api/unidades/${u.id}` : "/api/unidades", { method: u ? "PATCH" : "POST", body: f });
      onHecho();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <form onSubmit={guardar} className="mt-2 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-4">
      <Campo label="Propiedad">
        <Select value={f.propiedadId} onChange={(e) => setF({ ...f, propiedadId: e.target.value })} disabled={!!u}>
          {props.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </Select>
      </Campo>
      <Campo label="Nombre"><Input value={f.nombre ?? ""} onChange={(e) => setF({ ...f, nombre: e.target.value })} required /></Campo>
      <Campo label="Torre / edificio"><Input value={f.torre ?? ""} onChange={(e) => setF({ ...f, torre: e.target.value })} /></Campo>
      <Campo label="Capacidad huéspedes"><Input type="number" min={1} value={f.capacidad_huespedes ?? ""} onChange={(e) => setF({ ...f, capacidad_huespedes: Number(e.target.value) })} /></Campo>
      <Campo label="Guesty listing ID" ayuda="Se llena solo al sincronizar"><Input value={f.guesty_listing_id ?? ""} onChange={(e) => setF({ ...f, guesty_listing_id: e.target.value })} /></Campo>
      <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={!!f.tiene_alberca_privada} onChange={(e) => setF({ ...f, tiene_alberca_privada: e.target.checked })} /> Alberca privada</label>
      <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={!!f.tiene_jacuzzi_privado} onChange={(e) => setF({ ...f, tiene_jacuzzi_privado: e.target.checked })} /> Jacuzzi privado</label>
      {u && <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={f.activo !== false} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activa</label>}
      <div className="flex items-end"><Boton>{u ? "Guardar" : "Agregar unidad"}</Boton></div>
      <div className="sm:col-span-4"><ErrorMsg error={error} /></div>
    </form>
  );
}

function NuevaPropiedad({ onHecho }: { onHecho: () => void }) {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState<Ciudad>("Acapulco");
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input className="!w-56" placeholder="Nueva propiedad" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <Select className="!w-40" value={ciudad} onChange={(e) => setCiudad(e.target.value as Ciudad)}>
        {CIUDADES.map((c) => <option key={c}>{c}</option>)}
      </Select>
      <Boton variante="secundario" onClick={async () => {
        try {
          await api("/api/propiedades", { body: { nombre, ciudad } });
          setNombre("");
          onHecho();
        } catch (e) {
          setError((e as Error).message);
        }
      }}>Agregar propiedad</Boton>
      <ErrorMsg error={error} />
    </div>
  );
}

function Unidades() {
  const props = useCarga<{ propiedades: Propiedad[] }>("/api/propiedades");
  const un = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const [editando, setEditando] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const origen = typeof window !== "undefined" ? window.location.origin : "";
  const nfc = (id: string) => `${origen}/checklist?unidad=${id}&modo=rondin`;
  const copiar = async (id: string) => {
    await navigator.clipboard.writeText(nfc(id)).catch(() => undefined);
    setCopiado(id);
  };
  return (
    <>
      <Titulo accion={<Boton onClick={() => setEditando(editando === "nueva" ? null : "nueva")}>+ Unidad</Boton>}>Propiedades y unidades</Titulo>
      <Card className="mb-4">
        <p className="mb-2 text-sm font-semibold">Propiedades</p>
        <div className="mb-3 flex flex-wrap gap-2">{props.data?.propiedades.map((p) => <Badge key={p.id} color="azul">{p.nombre} · {p.ciudad}</Badge>)}</div>
        <NuevaPropiedad onHecho={props.recargar} />
      </Card>
      {editando === "nueva" && props.data && <Card className="mb-3"><FormUnidad props={props.data.propiedades} onHecho={() => { setEditando(null); un.recargar(); }} /></Card>}
      <p className="mb-2 text-xs text-slate-500">
        NFC: graba en cada tag NTAG213 la liga de rondín de su unidad (app gratuita &quot;NFC Tools&quot; → Escribir → URL). Al acercar el celular abre el checklist de rondín directo.
      </p>
      <ErrorMsg error={un.error || props.error} />
      {props.data?.propiedades.map((p) => (
        <div key={p.id} className="mb-4">
          <h2 className="mb-2 font-semibold">{p.nombre}</h2>
          {un.data?.unidades.filter((u) => u.propiedadId === p.id).map((u) => (
            <Card key={u.id} className="mb-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{u.nombre}</span>
                {u.torre && <span className="text-slate-500">{u.torre}</span>}
                <span>{u.capacidad_huespedes} pax</span>
                {u.tiene_alberca_privada && <Badge color="azul">alberca</Badge>}
                {u.tiene_jacuzzi_privado && <Badge color="azul">jacuzzi</Badge>}
                {u.guesty_listing_id ? <Badge color="verde">Guesty ✓</Badge> : <Badge color="amarillo">sin Guesty</Badge>}
                <button className="ml-auto text-xs underline" onClick={() => copiar(u.id)}>{copiado === u.id ? "¡Liga NFC copiada!" : "Copiar liga NFC"}</button>
                <Boton variante="secundario" onClick={() => setEditando(editando === u.id ? null : u.id)}>Editar</Boton>
              </div>
              {editando === u.id && <FormUnidad u={u} props={props.data!.propiedades} onHecho={() => { setEditando(null); un.recargar(); }} />}
            </Card>
          ))}
        </div>
      ))}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["admin"]}>
      <Unidades />
    </Shell>
  );
}
