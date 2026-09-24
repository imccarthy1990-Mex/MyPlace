import type { SesionLimpieza, StatusSesion } from "@/lib/types";
import { sumarDias } from "@/lib/domain/fechas";
import { filtrarPorAlcance, ruta } from "@/lib/server/http";
import { col, listar } from "@/lib/server/repo";

/** Camarista/Mtto: sus sesiones. Supervisor/Admin: su alcance, filtrable por status y unidad. */
export const GET = ruta("todos", async ({ user }, req) => {
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status") as StatusSesion | null;
  const unidadId = sp.get("unidadId");
  const dias = Number(sp.get("dias") ?? 30);
  let xs: SesionLimpieza[];
  if (user.rol === "camarista" || user.rol === "mtto") {
    xs = await listar<SesionLimpieza>(col("sesiones_limpieza").where("camaristaId", "==", user.id));
  } else if (status === "completado") {
    xs = filtrarPorAlcance(user, await listar<SesionLimpieza>(col("sesiones_limpieza").where("status", "==", "completado")));
  } else {
    xs = filtrarPorAlcance(user, await listar<SesionLimpieza>(col("sesiones_limpieza").where("fecha_inicio", ">=", sumarDias(new Date(), -dias))));
  }
  if (status) xs = xs.filter((s) => s.status === status);
  if (unidadId) xs = xs.filter((s) => s.unidadId === unidadId);
  xs.sort((a, b) => b.fecha_inicio.localeCompare(a.fecha_inicio));
  return { sesiones: xs.slice(0, 200) };
});
