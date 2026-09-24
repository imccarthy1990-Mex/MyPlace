import type { Equipo } from "@/lib/types";
import { leerJSON, ruta } from "@/lib/server/http";
import { prepararEquipo } from "@/lib/server/normalizar";
import { col, obtenerOr404 } from "@/lib/server/repo";

/** Edición por Admin; el intervalo se puede ajustar por equipo individual y recalcula el próximo servicio. */
export const PATCH = ruta<{ id: string }>(["admin"], async (_c, req, { id }) => {
  const previo = await obtenerOr404<Equipo>("equipos", id, "Equipo no encontrado");
  const b = await leerJSON<Partial<Equipo>>(req);
  await col("equipos").doc(id).update(prepararEquipo(b, previo));
  return { ok: true };
});
