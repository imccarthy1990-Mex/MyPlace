"use client";
import { useState } from "react";
import { ROLES, type Propiedad, type Rol, type Unidad, type Usuario } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Campo, Card, Cargando, ErrorMsg, fmtMXN, Input, Select, Titulo } from "@/components/ui";

function generarPassword() {
  const c = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => c[n % c.length]).join("");
}

function FormUsuario({ u, props, unidades, onHecho }: { u?: Usuario; props: Propiedad[]; unidades: Unidad[]; onHecho: (msg?: string) => void }) {
  const [f, setF] = useState({
    nombre: u?.nombre ?? "",
    username: u?.username ?? "",
    password: u ? "" : generarPassword(),
    rol: (u?.rol ?? "camarista") as Rol,
    propiedadesAsignadas: u?.propiedadesAsignadas ?? [],
    unidadesAsignadas: u?.unidadesAsignadas ?? [],
    tarifa_hora_mxn: String(u?.tarifa_hora_mxn ?? ""),
    activo: u?.activo ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const toggle = (k: "propiedadesAsignadas" | "unidadesAsignadas", id: string) =>
    setF((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((y) => y !== id) : [...x[k], id] }));

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const body = { ...f, tarifa_hora_mxn: Number(f.tarifa_hora_mxn) || 0, password: f.password || undefined };
      if (u) await api(`/api/admin/usuarios/${u.id}`, { method: "PATCH", body });
      else await api("/api/admin/usuarios", { body });
      onHecho(f.password ? `Usuario: ${f.username} · Contraseña temporal: ${f.password} (se le pedirá cambiarla al entrar)` : undefined);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  const unidadesDeProps = unidades.filter((x) => f.propiedadesAsignadas.includes(x.propiedadId));

  return (
    <form onSubmit={guardar} className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
      <div className="grid gap-2 sm:grid-cols-4">
        <Campo label="Nombre"><Input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required /></Campo>
        <Campo label="Username"><Input value={f.username} disabled={!!u} onChange={(e) => setF({ ...f, username: e.target.value })} required autoCapitalize="none" /></Campo>
        <Campo label={u ? "Nueva contraseña (opcional)" : "Contraseña inicial"} ayuda="Mín. 8 caracteres">
          <div className="flex gap-1">
            <Input value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required={!u} />
            <button type="button" className="text-xs underline" onClick={() => setF({ ...f, password: generarPassword() })}>generar</button>
          </div>
        </Campo>
        <Campo label="Rol">
          <Select value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value as Rol })}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </Select>
        </Campo>
        <Campo label="Tarifa/hora MXN" ayuda="Para costo de mano de obra. 0 = no se costea."><Input type="number" min={0} value={f.tarifa_hora_mxn} onChange={(e) => setF({ ...f, tarifa_hora_mxn: e.target.value })} /></Campo>
        {u && (
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activo
          </label>
        )}
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Propiedades</p>
        <div className="flex flex-wrap gap-2">
          {props.map((p) => (
            <label key={p.id} className="text-sm"><input type="checkbox" checked={f.propiedadesAsignadas.includes(p.id)} onChange={() => toggle("propiedadesAsignadas", p.id)} /> {p.nombre}</label>
          ))}
        </div>
      </div>
      {f.rol === "camarista" && unidadesDeProps.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-medium">Unidades asignadas <span className="font-normal text-slate-500">(ninguna marcada = todas las de sus propiedades)</span></p>
          <div className="flex flex-wrap gap-2">
            {unidadesDeProps.map((x) => (
              <label key={x.id} className="text-sm"><input type="checkbox" checked={f.unidadesAsignadas.includes(x.id)} onChange={() => toggle("unidadesAsignadas", x.id)} /> {x.nombre}</label>
            ))}
          </div>
        </div>
      )}
      <ErrorMsg error={error} />
      <Boton>{u ? "Guardar cambios" : "Crear usuario"}</Boton>
    </form>
  );
}

function Usuarios() {
  const { data, error, cargando, recargar } = useCarga<{ usuarios: Usuario[] }>("/api/admin/usuarios");
  const props = useCarga<{ propiedades: Propiedad[] }>("/api/propiedades");
  const un = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const [editando, setEditando] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const hecho = (m?: string) => {
    setEditando(null);
    setMsg(m ?? null);
    recargar();
  };
  const nombreProp = (id: string) => props.data?.propiedades.find((p) => p.id === id)?.nombre ?? id;
  return (
    <>
      <Titulo accion={<Boton onClick={() => setEditando(editando === "nuevo" ? null : "nuevo")}>+ Usuario</Boton>}>Usuarios</Titulo>
      {msg && <Card className="mb-3 border-emerald-300 bg-emerald-50 text-sm">{msg}<br /><span className="text-xs text-slate-600">Cópialo ahora y entrégalo en persona; no se vuelve a mostrar.</span></Card>}
      {editando === "nuevo" && props.data && un.data && <Card className="mb-3"><FormUsuario props={props.data.propiedades} unidades={un.data.unidades} onHecho={hecho} /></Card>}
      <ErrorMsg error={error} />
      {cargando ? <Cargando /> : data?.usuarios.map((u) => (
        <Card key={u.id} className={`mb-2 ${u.activo ? "" : "opacity-50"}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{u.nombre}</span>
            <span className="text-sm text-slate-500">@{u.username}</span>
            <Badge color={u.rol === "admin" ? "rojo" : u.rol === "supervisor" ? "azul" : "gris"}>{u.rol}</Badge>
            {!u.activo && <Badge>inactivo</Badge>}
            {u.debe_cambiar_password && <Badge color="amarillo">password temporal</Badge>}
            <span className="text-xs text-slate-500">{u.propiedadesAsignadas.map(nombreProp).join(", ") || "sin propiedades"} · {fmtMXN(u.tarifa_hora_mxn)}/h</span>
            <Boton variante="secundario" className="ml-auto" onClick={() => setEditando(editando === u.id ? null : u.id)}>Editar</Boton>
          </div>
          {editando === u.id && props.data && un.data && <FormUsuario u={u} props={props.data.propiedades} unidades={un.data.unidades} onHecho={hecho} />}
        </Card>
      ))}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["admin"]}>
      <Usuarios />
    </Shell>
  );
}
