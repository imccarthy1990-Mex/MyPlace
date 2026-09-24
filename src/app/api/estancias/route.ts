import type { EstanciaHuesped } from "@/lib/types";
import { leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, limpio, listar, unidadAccesible, unidadesVisibles } from "@/lib/server/repo";

export const GET = ruta("todos", async ({ user }, req) => {
  const sp = new URL(req.url).searchParams;
  const unidadId = sp.get("unidadId");
  const unidades = await unidadesVisibles(user);
  const ids = new Set(unidades.map((u) => u.id));
  let xs: EstanciaHuesped[];
  if (unidadId) {
    await unidadAccesible(user, unidadId);
    xs = await listar<EstanciaHuesped>(col("estancias_huesped").where("unidadId", "==", unidadId));
  } else {
    // Ventana operativa: estancias que salen desde hace 45 días en adelante.
    const desde = new Date(Date.now() - 45 * 86_400_000).toISOString();
    xs = (await listar<EstanciaHuesped>(col("estancias_huesped").where("checkout_programado", ">=", desde))).filter((e) => ids.has(e.unidadId));
  }
  const nombres = new Map(unidades.map((u) => [u.id, u.nombre]));
  const f = (e: EstanciaHuesped) => e.checkin_real ?? e.checkin_programado ?? "";
  return {
    estancias: xs
      .filter((e) => e.status !== "cancelada")
      .sort((a, b) => f(b).localeCompare(f(a)))
      .slice(0, 300)
      .map((e) => ({ ...e, unidad_nombre: nombres.get(e.unidadId) })),
  };
});

/** Alta manual (fallback cuando no hay reservación de Guesty). */
export const POST = ruta(["supervisor", "admin", "camarista", "mtto"], async ({ user }, req) => {
  const b = await leerJSON<{ unidadId: string; huesped_nombre?: string; checkin_programado: string; checkout_programado: string }>(req);
  const u = await unidadAccesible(user, b.unidadId);
  requerir(b.checkin_programado && b.checkout_programado, "Fechas de entrada y salida requeridas");
  const ci = new Date(b.checkin_programado).toISOString();
  const co = new Date(b.checkout_programado).toISOString();
  requerir(co > ci, "La salida debe ser posterior a la entrada");
  const ref = await col("estancias_huesped").add(
    limpio({ unidadId: u.id, propiedadId: u.propiedadId, huesped_nombre: b.huesped_nombre?.trim(), checkin_programado: ci, checkout_programado: co, status: "confirmada" }),
  );
  return { id: ref.id };
});
