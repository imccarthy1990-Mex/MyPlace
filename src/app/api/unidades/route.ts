import type { Unidad } from "@/lib/types";
import { leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, obtener, unidadesVisibles } from "@/lib/server/repo";
import { normalizarUnidad } from "@/lib/server/normalizar";

export const GET = ruta("todos", async ({ user }, req) => {
  const propiedadId = new URL(req.url).searchParams.get("propiedadId");
  const us = await unidadesVisibles(user);
  return { unidades: propiedadId ? us.filter((u) => u.propiedadId === propiedadId) : us };
});

export const POST = ruta(["admin"], async (_c, req) => {
  const b = await leerJSON<Partial<Unidad>>(req);
  requerir(b.nombre?.trim(), "Nombre requerido");
  requerir(b.propiedadId && (await obtener("propiedades", b.propiedadId)), "Propiedad inválida");
  const ref = await col("unidades").add({
    tiene_alberca_privada: false,
    tiene_jacuzzi_privado: false,
    capacidad_huespedes: 2,
    guesty_listing_id: "",
    activo: true,
    ...normalizarUnidad(b),
  });
  return { id: ref.id };
});
