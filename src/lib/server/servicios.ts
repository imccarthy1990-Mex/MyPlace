import "server-only";
import type {
  Equipo,
  HistorialServicio,
  InventarioItem,
  InventarioMovimiento,
  Notificacion,
  Prioridad,
  SesionLimpieza,
  TicketMantenimiento,
  Unidad,
  Usuario,
  EstanciaHuesped,
} from "../types";
import { derivarEfectos, validarCierre } from "../domain/checklist";
import { costoMovimiento } from "../domain/inventario";
import { debeEscalar, proximoServicio, clasificarVencimiento } from "../domain/mantenimiento";
import { round2 } from "../domain/cfe";
import { adminBucket } from "./admin";
import { HttpError } from "./http";
import { ahoraISO, col, config, limpio, listar, obtener } from "./repo";

export async function inventarioMap(): Promise<Map<string, InventarioItem>> {
  const xs = await listar<InventarioItem>(col("inventario_items"));
  return new Map(xs.map((x) => [x.id, x]));
}

/** Primer usuario Mtto activo asignado a la propiedad (para autoasignar tickets). */
export async function mttoPorDefecto(propiedadId: string): Promise<string | null> {
  const us = await listar<Usuario>(col("usuarios").where("rol", "==", "mtto").where("activo", "==", true));
  return us.find((u) => u.propiedadesAsignadas?.includes(propiedadId))?.id ?? null;
}

export async function crearTicket(t: {
  unidad: Pick<Unidad, "id" | "propiedadId">;
  equipoId?: string | null;
  origen: TicketMantenimiento["origen"];
  descripcion: string;
  fotoEvidencia_url?: string;
  prioridad?: Prioridad;
  asignadoA?: string | null;
  creado_por: string;
  sesionId?: string;
}): Promise<string> {
  const ahora = ahoraISO();
  const doc: Omit<TicketMantenimiento, "id"> = {
    unidadId: t.unidad.id,
    propiedadId: t.unidad.propiedadId,
    equipoId: t.equipoId ?? null,
    origen: t.origen,
    descripcion: t.descripcion,
    fotoEvidencia_url: t.fotoEvidencia_url,
    prioridad: t.prioridad ?? "media",
    status: "abierto",
    asignadoA: t.asignadoA !== undefined ? t.asignadoA : await mttoPorDefecto(t.unidad.propiedadId),
    creado_por: t.creado_por,
    fecha_apertura: ahora,
    fecha_ultimo_movimiento: ahora,
    escalado: false,
    sesionId: t.sesionId,
  };
  const ref = await col("tickets_mantenimiento").add(limpio(doc));
  return ref.id;
}

/** Estancia más reciente de la unidad que ya empezó (para amarrar rotura a huésped). */
export async function estanciaReciente(unidadId: string, antesDe: string): Promise<EstanciaHuesped | null> {
  const xs = await listar<EstanciaHuesped>(col("estancias_huesped").where("unidadId", "==", unidadId));
  const inicio = (e: EstanciaHuesped) => e.checkin_real ?? e.checkin_programado ?? "";
  return (
    xs
      .filter((e) => e.status !== "cancelada" && inicio(e) && inicio(e) <= antesDe)
      .sort((a, b) => inicio(b).localeCompare(inicio(a)))[0] ?? null
  );
}

/** Cierra una sesión: valida fotos, fija fecha_fin del servidor y genera inventario/tickets. */
export async function completarSesion(sesion: SesionLimpieza, user: Usuario) {
  const errores = validarCierre(sesion.items, sesion.checkpoints_fotograficos, sesion.respuestas);
  if (errores.length) throw new HttpError(422, errores.join("\n"));

  const unidad = await obtener<Unidad>("unidades", sesion.unidadId);
  if (!unidad) throw new HttpError(404, "Unidad no encontrada");
  const [inv, equipos] = await Promise.all([
    inventarioMap(),
    listar<Equipo>(col("equipos").where("unidadId", "==", sesion.unidadId)),
  ]);
  const efectos = derivarEfectos(sesion.items, sesion.respuestas, inv, equipos, sesion.tipo);
  const fin = ahoraISO();
  const duracion = Math.max(1, Math.round((new Date(fin).getTime() - new Date(sesion.fecha_inicio).getTime()) / 60000));
  const tarifa = user.tarifa_hora_mxn ?? 0;
  const estancia = sesion.tipo === "rondin" ? null : await estanciaReciente(sesion.unidadId, sesion.fecha_inicio);

  const batch = col("x").firestore.batch();
  for (const m of efectos.movimientos) {
    const it = inv.get(m.inventarioItemId)!;
    const mov: Omit<InventarioMovimiento, "id"> = {
      unidadId: unidad.id,
      propiedadId: unidad.propiedadId,
      itemId: it.id,
      item_nombre: it.nombre,
      categoria: it.categoria,
      sesionId: sesion.id,
      tipo: m.tipo,
      cantidad: m.cantidad,
      costo_total: costoMovimiento(m.cantidad, it.costo_unitario_reposicion),
      fecha: fin,
      estanciaId: estancia?.id ?? null,
    };
    batch.set(col("inventario_movimientos").doc(), limpio(mov));
  }
  const hoy = fin.slice(0, 10);
  for (const eqId of efectos.equiposRevisados) {
    const eq = equipos.find((e) => e.id === eqId)!;
    batch.update(col("equipos").doc(eqId), {
      fecha_ultimo_servicio: hoy,
      fecha_proximo_servicio: proximoServicio(hoy, eq.intervalo_servicio_dias),
    });
  }
  batch.update(col("sesiones_limpieza").doc(sesion.id), {
    status: "completado",
    fecha_fin: fin,
    duracion_min: duracion,
    tarifa_hora_mxn: tarifa,
    costo_mano_obra: round2((duracion / 60) * tarifa),
    estanciaId: estancia?.id ?? null,
  });
  await batch.commit();

  const tickets: string[] = [];
  for (const t of efectos.tickets) {
    tickets.push(
      await crearTicket({
        unidad,
        equipoId: t.equipoId,
        origen: "checklist",
        descripcion: t.descripcion,
        fotoEvidencia_url: t.fotoUrl,
        prioridad: t.prioridad,
        creado_por: user.id,
        sesionId: sesion.id,
      }),
    );
  }
  return { duracion_min: duracion, movimientos: efectos.movimientos.length, tickets };
}

/** Registra un servicio (preventivo o reactivo). Es la única fuente de costos de Mtto en el reporte. */
export async function registrarServicio(
  s: Omit<HistorialServicio, "id">,
  equipo: Equipo | null,
): Promise<string> {
  const ref = await col("historial_servicio").add(limpio(s));
  if (equipo) {
    const fecha = s.fecha.slice(0, 10);
    const ultimo = equipo.fecha_ultimo_servicio && equipo.fecha_ultimo_servicio > fecha ? equipo.fecha_ultimo_servicio : fecha;
    await col("equipos")
      .doc(equipo.id)
      .update({ fecha_ultimo_servicio: ultimo, fecha_proximo_servicio: proximoServicio(ultimo, equipo.intervalo_servicio_dias) });
  }
  return ref.id;
}

async function notificar(n: Omit<Notificacion, "id" | "fecha" | "leida">) {
  await col("notificaciones").add({ ...n, fecha: ahoraISO(), leida: false });
}

/** Marca tickets sin movimiento como escalados y notifica a supervisores (vía panel). */
export async function procesarEscalados(): Promise<number> {
  const cfg = await config();
  const abiertos = await listar<TicketMantenimiento>(col("tickets_mantenimiento").where("status", "in", ["abierto", "en_proceso"]));
  let n = 0;
  for (const t of abiertos) {
    if (!debeEscalar(t, cfg.horas_escalado)) continue;
    await col("tickets_mantenimiento").doc(t.id).update({ escalado: true });
    await notificar({
      propiedadId: t.propiedadId,
      tipo: "ticket_escalado",
      refId: t.id,
      mensaje: `Ticket sin movimiento por más de ${cfg.horas_escalado} h: ${t.descripcion.slice(0, 120)}`,
    });
    n++;
  }
  return n;
}

/** Genera tickets preventivos para equipos Mtto vencidos que no tengan uno abierto. */
export async function generarPreventivos(): Promise<number> {
  const [equipos, abiertos] = await Promise.all([
    listar<Equipo>(col("equipos")),
    listar<TicketMantenimiento>(col("tickets_mantenimiento").where("origen", "==", "preventivo_calendario")),
  ]);
  const conTicket = new Set(abiertos.filter((t) => t.status !== "resuelto").map((t) => t.equipoId));
  let n = 0;
  for (const e of equipos) {
    if (e.activo === false || e.atendido_por !== "mtto" || conTicket.has(e.id)) continue;
    if (clasificarVencimiento(e.fecha_proximo_servicio) !== "vencido") continue;
    await crearTicket({
      unidad: { id: e.unidadId, propiedadId: e.propiedadId },
      equipoId: e.id,
      origen: "preventivo_calendario",
      descripcion: `Servicio preventivo: ${e.nombre || e.tipo}${e.marca_modelo ? ` (${e.marca_modelo})` : ""} — vencía ${e.fecha_proximo_servicio}`,
      prioridad: e.tipo === "alberca_privada" || e.tipo === "jacuzzi_privado" ? "alta" : "media",
      creado_por: "sistema",
    });
    n++;
  }
  return n;
}

/** Borra de Storage las fotos cuya fecha de expiración ya pasó. */
export async function aplicarRetencion(limite = 400): Promise<number> {
  const vencidas = await listar<{ id: string; path: string }>(
    col("fotos").where("expira_en", "<=", ahoraISO()).limit(limite),
  );
  const bucket = adminBucket();
  let n = 0;
  for (const f of vencidas) {
    try {
      await bucket.file(f.path).delete({ ignoreNotFound: true });
    } catch (e) {
      console.error("retencion", f.path, e);
      continue;
    }
    await col("fotos").doc(f.id).delete();
    n++;
  }
  return n;
}

export async function tocarTicket(id: string, cambios: Record<string, unknown>) {
  await col("tickets_mantenimiento")
    .doc(id)
    .update({ ...cambios, fecha_ultimo_movimiento: ahoraISO(), escalado: false });
}


