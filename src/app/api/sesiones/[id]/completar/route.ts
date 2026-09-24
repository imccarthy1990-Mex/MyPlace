import type { SesionLimpieza } from "@/lib/types";
import { esFoto, registrarFoto } from "@/lib/server/fotos";
import { leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, obtenerOr404 } from "@/lib/server/repo";
import { completarSesion } from "@/lib/server/servicios";

export const POST = ruta<{ id: string }>("todos", async ({ user, uid }, req, { id }) => {
  const s = await obtenerOr404<SesionLimpieza>("sesiones_limpieza", id, "Sesión no encontrada");
  requerir(s.camaristaId === user.id, "Sólo quien hizo la limpieza puede enviarla", 403);
  requerir(s.status === "en_progreso", "La sesión ya fue enviada");
  const b = await leerJSON<{ selfie?: unknown }>(req).catch(() => ({}) as { selfie?: unknown });
  if (esFoto(b.selfie)) {
    await registrarFoto(uid, b.selfie, "checklist");
    await col("sesiones_limpieza").doc(id).update({ selfie_cierre_url: b.selfie.url });
  }
  return await completarSesion(s, user);
});
