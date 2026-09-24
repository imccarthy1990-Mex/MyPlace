import { TIPOS_LIMPIEZA, type ItemChecklist, type PlantillaChecklist } from "@/lib/types";
import { HttpError, leerJSON, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, col, limpio, listar } from "@/lib/server/repo";

export const GET = ruta(["supervisor", "admin"], async () => {
  const ps = await listar<PlantillaChecklist>(col("plantillas_checklist"));
  return { plantillas: ps.sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || b.version - a.version) };
});

/**
 * Crea una plantilla o una NUEVA VERSIÓN de una existente (nunca sobreescribe).
 * Para versionar, manda el mismo alcance (unidadId/propiedadId) y tipo: la versión se incrementa sola.
 */
export const POST = ruta(["admin"], async ({ uid }, req) => {
  const b = await leerJSON<Partial<PlantillaChecklist>>(req);
  requerir(b.nombre?.trim(), "Nombre requerido");
  requerir(b.tipo && TIPOS_LIMPIEZA.includes(b.tipo), "Tipo inválido");
  requerir(Array.isArray(b.items) && b.items.length > 0, "La plantilla necesita items");
  const ids = new Set<string>();
  const items: ItemChecklist[] = b.items!.map((it, i) => {
    const id = (it.id || `item_${i + 1}`).trim();
    if (ids.has(id)) throw new HttpError(400, `ID de item repetido: ${id}`);
    ids.add(id);
    requerir(it.descripcion?.trim(), `Item ${i + 1} sin descripción`);
    return {
      id,
      ...limpio({
      categoria: (it.categoria || "General").trim(),
      descripcion: it.descripcion.trim(),
      cantidad_esperada: it.cantidad_esperada != null && String(it.cantidad_esperada) !== "" ? Number(it.cantidad_esperada) : undefined,
      requiere_foto: !!it.requiere_foto,
      inventarioItemId: it.inventarioItemId || undefined,
      equipoTipo: it.equipoTipo || undefined,
      genera_ticket: it.genera_ticket || undefined,
      }),
    } as unknown as ItemChecklist;
  });
  const checkpoints = items.filter((i) => i.requiere_foto).map((i) => i.id);
  if (checkpoints.length > 8) throw new HttpError(400, `Máximo 8 checkpoints fotográficos (tienes ${checkpoints.length}).`);

  const mismas = (await listar<PlantillaChecklist>(col("plantillas_checklist").where("tipo", "==", b.tipo))).filter(
    (p) => (p.unidadId ?? null) === (b.unidadId || null) && (p.propiedadId ?? null) === (b.propiedadId || null),
  );
  const version = mismas.reduce((m, p) => Math.max(m, p.version), 0) + 1;
  const ref = await col("plantillas_checklist").add({
    nombre: b.nombre!.trim(),
    tipo: b.tipo,
    unidadId: b.unidadId || null,
    propiedadId: b.propiedadId || null,
    version,
    items,
    checkpoints_fotograficos: checkpoints,
    vigente_desde: b.vigente_desde || ahoraISO(),
    creado_por: uid,
  });
  return { id: ref.id, version };
});
