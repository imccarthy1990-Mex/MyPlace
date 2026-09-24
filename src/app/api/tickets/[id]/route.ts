import type { Equipo, Prioridad, StatusTicket, TicketMantenimiento, Usuario } from "@/lib/types";
import { transicionValida } from "@/lib/domain/mantenimiento";
import { esFoto, registrarFoto } from "@/lib/server/fotos";
import { HttpError, leerJSON, puedeVerPropiedad, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, obtener, obtenerOr404 } from "@/lib/server/repo";
import { registrarServicio, tocarTicket } from "@/lib/server/servicios";

interface Body {
  status?: StatusTicket;
  asignadoA?: string | null;
  prioridad?: Prioridad;
  notas_resolucion?: string;
  fotoResolucion?: unknown;
  fotoFactura?: unknown;
  costo?: number;
  proveedor?: string;
  cubierto_por_garantia?: boolean;
}

/**
 * Mtto: mueve sus propios tickets. Supervisor/Admin: además reasigna y cambia prioridad.
 * Resolver exige foto de resolución. Si hay costo, o es preventivo, se exige foto de factura/nota y
 * se registra en historial_servicio (fuente de costos del reporte mensual y evidencia de garantía).
 */
export const PATCH = ruta<{ id: string }>(["mtto", "supervisor", "admin"], async ({ user, uid }, req, { id }) => {
  const t = await obtenerOr404<TicketMantenimiento>("tickets_mantenimiento", id, "Ticket no encontrado");
  const esGestor = user.rol === "supervisor" || user.rol === "admin";
  if (user.rol === "mtto" && t.asignadoA !== user.id) throw new HttpError(403, "Este ticket no está asignado a ti");
  if (esGestor && !puedeVerPropiedad(user, t.propiedadId)) throw new HttpError(403, "Fuera de tu alcance");
  const b = await leerJSON<Body>(req);
  const cambios: Record<string, unknown> = {};

  if (b.asignadoA !== undefined || b.prioridad !== undefined) {
    requerir(esGestor, "Sólo supervisor/admin reasigna o cambia prioridad", 403);
    if (b.asignadoA) {
      const u = await obtener<Usuario>("usuarios", b.asignadoA);
      requerir(u && u.activo && u.rol === "mtto" && (u.propiedadesAsignadas.includes(t.propiedadId)), "El usuario debe ser Mtto activo de esta propiedad");
    }
    if (b.asignadoA !== undefined) cambios.asignadoA = b.asignadoA;
    if (b.prioridad) cambios.prioridad = b.prioridad;
  }

  if (b.status && b.status !== t.status) {
    requerir(transicionValida(t.status, b.status), `No se puede pasar de ${t.status} a ${b.status}`);
    cambios.status = b.status;
    if (b.status === "resuelto") {
      requerir(esFoto(b.fotoResolucion), "Para cerrar el ticket sube la foto de resolución");
      const costo = Math.max(0, Number(b.costo) || 0);
      const preventivo = t.origen === "preventivo_calendario";
      const equipo = t.equipoId ? await obtener<Equipo>("equipos", t.equipoId) : null;
      if (costo > 0 || preventivo) requerir(esFoto(b.fotoFactura), "Sube la foto de la factura / nota del servicio");
      await registrarFoto(uid, b.fotoResolucion as never, "servicio", equipo?.garantia_vence);
      if (esFoto(b.fotoFactura)) await registrarFoto(uid, b.fotoFactura, "servicio", equipo?.garantia_vence);
      const ahora = ahoraISO();
      cambios.fecha_resolucion = ahora;
      cambios.fotoResolucion_url = (b.fotoResolucion as { url: string }).url;
      cambios.notas_resolucion = b.notas_resolucion?.trim() ?? "";
      if (costo > 0 || preventivo || equipo) {
        await registrarServicio(
          {
            equipoId: equipo?.id ?? null,
            unidadId: t.unidadId,
            propiedadId: t.propiedadId,
            fecha: ahora,
            tecnico_o_proveedor: b.proveedor?.trim() || user.nombre,
            costo,
            fotoTrabajo_url: (b.fotoResolucion as { url: string }).url,
            fotoFactura_url: esFoto(b.fotoFactura) ? b.fotoFactura.url : undefined,
            notas: b.notas_resolucion?.trim(),
            cubierto_por_garantia: !!b.cubierto_por_garantia,
            tipo: preventivo ? "preventivo" : "reactivo",
            ticketMttoId: t.id,
            registrado_por: user.id,
          },
          equipo,
        );
      }
    }
    if (b.status === "abierto" && t.status === "resuelto") {
      requerir(esGestor, "Sólo supervisor/admin reabre tickets", 403);
    }
  }
  if (!Object.keys(cambios).length) return { ok: true };
  await tocarTicket(id, cambios);
  return { ok: true };
});
