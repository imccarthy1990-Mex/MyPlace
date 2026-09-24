import type { EstanciaHuesped, InventarioMovimiento } from "@/lib/types";
import { round2 } from "@/lib/domain/cfe";
import { sumarDias } from "@/lib/domain/fechas";
import { filtrarPorAlcance, ruta } from "@/lib/server/http";
import { col, listar, obtener, unidadesVisibles } from "@/lib/server/repo";

/** Rotura/faltantes agrupados por unidad y por huésped para detectar patrones. */
export const GET = ruta(["supervisor", "admin"], async ({ user }, req) => {
  const dias = Number(new URL(req.url).searchParams.get("dias") ?? 90);
  const movs = filtrarPorAlcance(
    user,
    await listar<InventarioMovimiento>(col("inventario_movimientos").where("fecha", ">=", sumarDias(new Date(), -dias))),
  ).filter((m) => m.tipo !== "reposicion_completa");
  const nombres = new Map((await unidadesVisibles(user)).map((u) => [u.id, u.nombre]));

  const porUnidad = new Map<string, { piezas: number; costo: number; eventos: number }>();
  const porHuesped = new Map<string, { estanciaId: string; piezas: number; costo: number; unidadId: string }>();
  for (const m of movs) {
    const u = porUnidad.get(m.unidadId) ?? { piezas: 0, costo: 0, eventos: 0 };
    u.piezas += m.cantidad;
    u.costo = round2(u.costo + m.costo_total);
    u.eventos++;
    porUnidad.set(m.unidadId, u);
    if (m.estanciaId) {
      const h = porHuesped.get(m.estanciaId) ?? { estanciaId: m.estanciaId, piezas: 0, costo: 0, unidadId: m.unidadId };
      h.piezas += m.cantidad;
      h.costo = round2(h.costo + m.costo_total);
      porHuesped.set(m.estanciaId, h);
    }
  }
  const huespedes = [];
  for (const h of porHuesped.values()) {
    const e = await obtener<EstanciaHuesped>("estancias_huesped", h.estanciaId);
    huespedes.push({ ...h, huesped: e?.huesped_nombre ?? "(sin nombre)", checkout: e?.checkout_real ?? e?.checkout_programado, unidad: nombres.get(h.unidadId) });
  }
  return {
    por_unidad: [...porUnidad.entries()].map(([id, x]) => ({ unidadId: id, unidad: nombres.get(id) ?? id, ...x })).sort((a, b) => b.costo - a.costo),
    por_huesped: huespedes.sort((a, b) => b.costo - a.costo),
    movimientos: movs.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 200).map((m) => ({ ...m, unidad: nombres.get(m.unidadId) })),
  };
});
