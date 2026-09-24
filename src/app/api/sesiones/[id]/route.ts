import type { EstadoItem, Respuesta, SesionLimpieza } from "@/lib/types";
import { esFoto, registrarFoto } from "@/lib/server/fotos";
import { HttpError, leerJSON, puedeVerPropiedad, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, col, obtenerOr404 } from "@/lib/server/repo";

async function cargar(id: string, user: Parameters<typeof puedeVerPropiedad>[0]) {
  const s = await obtenerOr404<SesionLimpieza>("sesiones_limpieza", id, "Sesión no encontrada");
  const propia = s.camaristaId === user.id;
  if (!propia && !(user.rol === "supervisor" || user.rol === "admin")) throw new HttpError(403, "Sin acceso");
  if (!propia && !puedeVerPropiedad(user, s.propiedadId)) throw new HttpError(403, "Fuera de tu alcance");
  return { s, propia };
}

export const GET = ruta<{ id: string }>("todos", async ({ user }, _req, { id }) => ({ sesion: (await cargar(id, user)).s }));

const ESTADOS: EstadoItem[] = ["ok", "faltante", "dañado"];

/**
 * Guarda UNA respuesta (autosave por item). Sólo el dueño y sólo en progreso.
 * El timestamp de la respuesta lo pone el servidor.
 */
export const PATCH = ruta<{ id: string }>("todos", async ({ user, uid }, req, { id }) => {
  const { s, propia } = await cargar(id, user);
  requerir(propia, "Sólo quien hace la limpieza puede capturarla", 403);
  requerir(s.status === "en_progreso", "La sesión ya fue enviada");
  const b = await leerJSON<{ itemId: string; estado: EstadoItem; cantidad_reportada?: number; nota?: string; foto?: unknown; geo?: Respuesta["geo"]; foto_timestamp?: string }>(req);
  requerir(s.items.some((i) => i.id === b.itemId), "Item no pertenece a esta checklist");
  requerir(ESTADOS.includes(b.estado), "Estado inválido");

  const previa = s.respuestas.find((r) => r.itemId === b.itemId);
  const r: Respuesta = {
    itemId: b.itemId,
    estado: b.estado,
    timestamp: ahoraISO(),
    ...(b.cantidad_reportada != null && !Number.isNaN(Number(b.cantidad_reportada)) ? { cantidad_reportada: Math.max(0, Number(b.cantidad_reportada)) } : {}),
    ...(b.nota ? { nota: String(b.nota).slice(0, 500) } : {}),
  };
  if (esFoto(b.foto)) {
    await registrarFoto(uid, b.foto, "checklist");
    r.fotoUrl = b.foto.url;
    r.fotoPath = b.foto.path;
    r.geo = b.geo ?? null;
  } else if (previa?.fotoUrl) {
    r.fotoUrl = previa.fotoUrl;
    r.fotoPath = previa.fotoPath;
    r.geo = previa.geo ?? null;
  }
  const respuestas = [...s.respuestas.filter((x) => x.itemId !== b.itemId), r];
  await col("sesiones_limpieza").doc(id).update({ respuestas });
  return { respuesta: r };
});
