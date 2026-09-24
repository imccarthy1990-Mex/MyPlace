import type { Notificacion } from "@/lib/types";
import { filtrarPorAlcance, leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, listar, obtenerOr404 } from "@/lib/server/repo";

export const GET = ruta(["supervisor", "admin"], async ({ user }) => {
  const xs = filtrarPorAlcance(user, await listar<Notificacion>(col("notificaciones").where("leida", "==", false)));
  return { notificaciones: xs.sort((a, b) => b.fecha.localeCompare(a.fecha)) };
});

export const PATCH = ruta(["supervisor", "admin"], async ({ user }, req) => {
  const b = await leerJSON<{ id: string }>(req);
  const n = await obtenerOr404<Notificacion>("notificaciones", b.id);
  requerir(filtrarPorAlcance(user, [n]).length, "Fuera de tu alcance", 403);
  await col("notificaciones").doc(b.id).update({ leida: true });
  return { ok: true };
});
