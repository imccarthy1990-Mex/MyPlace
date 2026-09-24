import type { Equipo, HistorialServicio, TicketMantenimiento } from "@/lib/types";
import { esFoto, registrarFoto } from "@/lib/server/fotos";
import { leerJSON, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, col, listar, obtener, obtenerOr404, unidadAccesible } from "@/lib/server/repo";
import { registrarServicio, tocarTicket } from "@/lib/server/servicios";

export const GET = ruta<{ id: string }>(["mtto", "supervisor", "admin"], async ({ user }, _r, { id }) => {
  const e = await obtenerOr404<Equipo>("equipos", id, "Equipo no encontrado");
  await unidadAccesible(user, e.unidadId);
  const xs = await listar<HistorialServicio>(col("historial_servicio").where("equipoId", "==", id));
  return { equipo: e, servicios: xs.sort((a, b) => b.fecha.localeCompare(a.fecha)) };
});

/** Registro de servicio: foto del trabajo y de la factura/nota obligatorias (evidencia de garantía). */
export const POST = ruta<{ id: string }>(["mtto", "supervisor", "admin"], async ({ user, uid }, req, { id }) => {
  const e = await obtenerOr404<Equipo>("equipos", id, "Equipo no encontrado");
  await unidadAccesible(user, e.unidadId);
  const b = await leerJSON<{
    fecha?: string;
    tecnico_o_proveedor: string;
    costo: number;
    fotoTrabajo: unknown;
    fotoFactura: unknown;
    notas?: string;
    cubierto_por_garantia?: boolean;
    tipo: "preventivo" | "reactivo";
    ticketMttoId?: string;
  }>(req);
  requerir(b.tecnico_o_proveedor?.trim(), "Indica técnico o proveedor");
  requerir(b.tipo === "preventivo" || b.tipo === "reactivo", "Tipo inválido");
  requerir(esFoto(b.fotoTrabajo), "Foto del trabajo obligatoria");
  requerir(esFoto(b.fotoFactura), "Foto de factura/nota obligatoria");
  await registrarFoto(uid, b.fotoTrabajo, "servicio", e.garantia_vence);
  await registrarFoto(uid, b.fotoFactura, "servicio", e.garantia_vence);
  const fecha = b.fecha ? new Date(b.fecha).toISOString() : ahoraISO();

  let ticket: TicketMantenimiento | null = null;
  if (b.ticketMttoId) {
    ticket = await obtener<TicketMantenimiento>("tickets_mantenimiento", b.ticketMttoId);
    requerir(ticket && ticket.equipoId === id, "El ticket no corresponde a este equipo");
  }
  const sid = await registrarServicio(
    {
      equipoId: id,
      unidadId: e.unidadId,
      propiedadId: e.propiedadId,
      fecha,
      tecnico_o_proveedor: b.tecnico_o_proveedor.trim(),
      costo: Math.max(0, Number(b.costo) || 0),
      fotoTrabajo_url: b.fotoTrabajo.url,
      fotoFactura_url: b.fotoFactura.url,
      notas: b.notas?.trim(),
      cubierto_por_garantia: !!b.cubierto_por_garantia,
      tipo: b.tipo,
      ticketMttoId: ticket?.id ?? null,
      registrado_por: user.id,
    },
    e,
  );
  if (ticket && ticket.status !== "resuelto") {
    await tocarTicket(ticket.id, { status: "resuelto", fecha_resolucion: ahoraISO(), fotoResolucion_url: b.fotoTrabajo.url, notas_resolucion: b.notas?.trim() ?? "" });
  }
  return { id: sid };
});
