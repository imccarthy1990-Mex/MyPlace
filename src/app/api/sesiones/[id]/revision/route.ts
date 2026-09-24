import type { SesionLimpieza } from "@/lib/types";
import { HttpError, leerJSON, puedeVerPropiedad, requerir, ruta } from "@/lib/server/http";
import { col, obtenerOr404 } from "@/lib/server/repo";

/** Supervisor aprueba o rechaza. Un rechazo queda registrado; la camarista abre una nueva limpieza para corregir. */
export const POST = ruta<{ id: string }>(["supervisor", "admin"], async ({ user }, req, { id }) => {
  const s = await obtenerOr404<SesionLimpieza>("sesiones_limpieza", id, "Sesión no encontrada");
  if (!puedeVerPropiedad(user, s.propiedadId)) throw new HttpError(403, "Fuera de tu alcance");
  requerir(s.status === "completado", "Sólo se revisan sesiones completadas");
  const b = await leerJSON<{ decision: "aprobado" | "rechazado"; comentario?: string }>(req);
  requerir(b.decision === "aprobado" || b.decision === "rechazado", "Decisión inválida");
  requerir(b.decision === "aprobado" || b.comentario?.trim(), "Indica el motivo del rechazo");
  await col("sesiones_limpieza")
    .doc(id)
    .update({ status: b.decision, revisado_por: user.id, comentario_revision: b.comentario?.trim() ?? "" });
  return { ok: true };
});
