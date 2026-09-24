import type { Unidad } from "@/lib/types";
import { leerJSON, ruta } from "@/lib/server/http";
import { col, obtenerOr404 } from "@/lib/server/repo";
import { normalizarUnidad } from "@/lib/server/normalizar";

export const PATCH = ruta<{ id: string }>(["admin"], async (_c, req, { id }) => {
  await obtenerOr404<Unidad>("unidades", id);
  const b = await leerJSON<Partial<Unidad>>(req);
  await col("unidades").doc(id).update(normalizarUnidad(b));
  return { ok: true };
});
