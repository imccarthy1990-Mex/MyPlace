import { TIPOS_EQUIPO, type Equipo } from "@/lib/types";
import { leerJSON, requerir, ruta } from "@/lib/server/http";
import { prepararEquipo } from "@/lib/server/normalizar";
import { col, listar, listarPorPropiedades, propiedadesDe, unidadAccesible } from "@/lib/server/repo";

export const GET = ruta("todos", async ({ user }, req) => {
  const unidadId = new URL(req.url).searchParams.get("unidadId");
  if (unidadId) {
    await unidadAccesible(user, unidadId);
    return { equipos: await listar<Equipo>(col("equipos").where("unidadId", "==", unidadId)) };
  }
  return { equipos: await listarPorPropiedades<Equipo>("equipos", propiedadesDe(user)) };
});

export const POST = ruta(["admin"], async ({ user }, req) => {
  const b = await leerJSON<Partial<Equipo>>(req);
  requerir(b.tipo && TIPOS_EQUIPO.includes(b.tipo), "Tipo de equipo inválido");
  const u = await unidadAccesible(user, b.unidadId ?? "");
  const ref = await col("equipos").add({ unidadId: u.id, propiedadId: u.propiedadId, activo: true, ...prepararEquipo(b) });
  return { id: ref.id };
});
