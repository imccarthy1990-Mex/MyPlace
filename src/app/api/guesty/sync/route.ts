import type { Unidad } from "@/lib/types";
import { mapearListing, normalizarNombre } from "@/lib/domain/guesty";
import { listarListings } from "@/lib/server/guesty";
import { ruta } from "@/lib/server/http";
import { col, limpio, listar } from "@/lib/server/repo";

/**
 * Fase 1: sincroniza listings de Guesty -> unidades.
 * - Unidades ya ligadas (guesty_listing_id): actualiza capacidad, torre y descripción.
 * - Sin ligar: intenta empatar por nombre (nickname de Guesty = nombre de la unidad).
 * - Lo que no empata se regresa para mapearlo a mano en /admin/guesty (no se crean unidades a ciegas).
 */
export const POST = ruta(["admin"], async () => {
  const [listings, unidades] = await Promise.all([listarListings(), listar<Unidad>(col("unidades"))]);
  const porGuesty = new Map(unidades.filter((u) => u.guesty_listing_id).map((u) => [u.guesty_listing_id!, u]));
  const porNombre = new Map(unidades.filter((u) => !u.guesty_listing_id).map((u) => [normalizarNombre(u.nombre), u]));
  const actualizadas: string[] = [];
  const ligadas: string[] = [];
  const sin_mapear: ReturnType<typeof mapearListing>[] = [];
  for (const l of listings) {
    const m = mapearListing(l);
    const datos = limpio({ capacidad_huespedes: m.capacidad_huespedes || undefined, torre: m.torre, descripcion: m.descripcion });
    const u = porGuesty.get(l._id);
    if (u) {
      await col("unidades").doc(u.id).update(datos);
      actualizadas.push(u.nombre);
      continue;
    }
    const porN = porNombre.get(normalizarNombre(m.nombre));
    if (porN) {
      await col("unidades").doc(porN.id).update({ ...datos, guesty_listing_id: l._id });
      porNombre.delete(normalizarNombre(m.nombre));
      ligadas.push(porN.nombre);
      continue;
    }
    sin_mapear.push(m);
  }
  await col("sistema").doc("guesty_sync").set({ fecha: new Date().toISOString(), total: listings.length, sin_mapear });
  return { total: listings.length, actualizadas, ligadas, sin_mapear };
});

export const GET = ruta(["admin"], async () => {
  const s = await col("sistema").doc("guesty_sync").get();
  return { ultimo: s.exists ? s.data() : null, configurado: !!(process.env.GUESTY_CLIENT_ID && process.env.GUESTY_CLIENT_SECRET) };
});
