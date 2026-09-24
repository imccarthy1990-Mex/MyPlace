import type { Unidad } from "@/lib/types";
import { HttpError, leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, listar, obtenerOr404 } from "@/lib/server/repo";

/** Liga manualmente un listing de Guesty a una unidad existente (o lo desliga con listingId vacío). */
export const POST = ruta(["admin"], async (_c, req) => {
  const b = await leerJSON<{ unidadId: string; listingId: string; capacidad?: number }>(req);
  await obtenerOr404<Unidad>("unidades", b.unidadId, "Unidad no encontrada");
  if (b.listingId) {
    const dup = await listar<Unidad>(col("unidades").where("guesty_listing_id", "==", b.listingId));
    if (dup.some((u) => u.id !== b.unidadId)) throw new HttpError(409, `Ese listing ya está ligado a ${dup[0].nombre}`);
  }
  requerir(typeof b.listingId === "string", "listingId requerido");
  const cambios: Record<string, unknown> = { guesty_listing_id: b.listingId.trim() };
  if (Number(b.capacidad) > 0) cambios.capacidad_huespedes = Number(b.capacidad);
  await col("unidades").doc(b.unidadId).update(cambios);
  return { ok: true };
});
