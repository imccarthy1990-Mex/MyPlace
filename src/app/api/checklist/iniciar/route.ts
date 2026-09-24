import { TIPOS_LIMPIEZA, type PlantillaChecklist, type SesionLimpieza, type TipoLimpieza } from "@/lib/types";
import { itemsParaUnidad, resolverPlantilla } from "@/lib/domain/checklist";
import { HttpError, leerJSON, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, col, listar, unidadAccesible } from "@/lib/server/repo";
import { inventarioMap } from "@/lib/server/servicios";

/**
 * Abre (o retoma) una sesión de checklist. La plantilla se elige sola según unidad + tipo.
 * fecha_inicio la fija el servidor: el timer no es editable por el usuario.
 */
export const POST = ruta(["camarista", "mtto", "supervisor", "admin"], async ({ user }, req) => {
  const b = await leerJSON<{ unidadId: string; tipo: TipoLimpieza }>(req);
  requerir(TIPOS_LIMPIEZA.includes(b.tipo), "Tipo de limpieza inválido");
  if (user.rol === "mtto" && b.tipo !== "rondin") throw new HttpError(403, "Mtto sólo puede abrir rondines");
  const unidad = await unidadAccesible(user, b.unidadId);

  const abiertas = await listar<SesionLimpieza>(col("sesiones_limpieza").where("camaristaId", "==", user.id).where("status", "==", "en_progreso"));
  const previa = abiertas.find((s) => s.unidadId === unidad.id && s.tipo === b.tipo);
  if (previa) return { sesion: previa, retomada: true };

  const plantilla = resolverPlantilla(await listar<PlantillaChecklist>(col("plantillas_checklist").where("tipo", "==", b.tipo)), unidad, b.tipo);
  if (!plantilla) throw new HttpError(404, `No hay plantilla de ${b.tipo} para esta unidad. Pide al Admin que la cree.`);
  const items = itemsParaUnidad(plantilla, unidad, await inventarioMap());

  const sesion: Omit<SesionLimpieza, "id"> = {
    unidadId: unidad.id,
    propiedadId: unidad.propiedadId,
    plantillaId: plantilla.id,
    plantilla_version: plantilla.version,
    items,
    checkpoints_fotograficos: plantilla.checkpoints_fotograficos,
    tipo: b.tipo,
    camaristaId: user.id,
    camarista_nombre: user.nombre,
    fecha_inicio: ahoraISO(),
    respuestas: [],
    status: "en_progreso",
  };
  const ref = await col("sesiones_limpieza").add(JSON.parse(JSON.stringify(sesion)));
  return { sesion: { id: ref.id, ...sesion }, retomada: false };
});
