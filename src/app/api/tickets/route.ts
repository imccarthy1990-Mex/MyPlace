import type { Prioridad, TicketMantenimiento, Unidad, Usuario } from "@/lib/types";
import { esFoto, registrarFoto } from "@/lib/server/fotos";
import { HttpError, filtrarPorAlcance, leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, listar, obtener, unidadAccesible, unidadesVisibles } from "@/lib/server/repo";
import { crearTicket } from "@/lib/server/servicios";

export const GET = ruta(["mtto", "supervisor", "admin"], async ({ user }, req) => {
  const sp = new URL(req.url).searchParams;
  const incluirResueltos = sp.get("resueltos") === "1";
  let xs: TicketMantenimiento[];
  if (user.rol === "mtto") {
    xs = await listar<TicketMantenimiento>(col("tickets_mantenimiento").where("asignadoA", "==", user.id));
  } else if (incluirResueltos) {
    xs = filtrarPorAlcance(user, await listar<TicketMantenimiento>(col("tickets_mantenimiento")));
  } else {
    xs = filtrarPorAlcance(user, await listar<TicketMantenimiento>(col("tickets_mantenimiento").where("status", "in", ["abierto", "en_proceso"])));
  }
  if (!incluirResueltos) xs = xs.filter((t) => t.status !== "resuelto");
  const unidades = new Map((await unidadesVisibles(user)).map((u) => [u.id, u.nombre]));
  const orden: Record<Prioridad, number> = { critica: 0, alta: 1, media: 2, baja: 3 };
  xs.sort((a, b) => Number(b.escalado) - Number(a.escalado) || orden[a.prioridad] - orden[b.prioridad] || a.fecha_apertura.localeCompare(b.fecha_apertura));
  const asignados = new Map<string, string>();
  for (const id of new Set(xs.map((t) => t.asignadoA).filter(Boolean) as string[])) {
    const u = await obtener<Usuario>("usuarios", id);
    if (u) asignados.set(id, u.nombre);
  }
  return {
    tickets: xs.slice(0, 300).map((t) => ({
      ...t,
      unidad_nombre: unidades.get(t.unidadId) ?? t.unidadId,
      asignado_nombre: t.asignadoA ? asignados.get(t.asignadoA) ?? null : null,
    })),
  };
});

/** Reporte manual (cualquier rol puede reportar una falla en una unidad de su alcance). */
export const POST = ruta("todos", async ({ user, uid }, req) => {
  const b = await leerJSON<{ unidadId: string; equipoId?: string; descripcion: string; prioridad?: Prioridad; foto?: unknown }>(req);
  requerir(b.descripcion?.trim(), "Describe la falla");
  const unidad: Unidad = await unidadAccesible(user, b.unidadId);
  if (b.equipoId) {
    const eq = await obtener<{ unidadId: string }>("equipos", b.equipoId);
    if (!eq || eq.unidadId !== unidad.id) throw new HttpError(400, "Equipo no pertenece a la unidad");
  }
  if (esFoto(b.foto)) await registrarFoto(uid, b.foto, "ticket");
  const id = await crearTicket({
    unidad,
    equipoId: b.equipoId || null,
    origen: "reporte_manual",
    descripcion: b.descripcion.trim(),
    fotoEvidencia_url: esFoto(b.foto) ? b.foto.url : undefined,
    prioridad: b.prioridad ?? "media",
    creado_por: user.id,
  });
  return { id };
});
