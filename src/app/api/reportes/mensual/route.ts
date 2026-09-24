import { aCSV, COLUMNAS_REPORTE } from "@/lib/domain/reporte";
import { HttpError, leerJSON, puedeVerPropiedad, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, col, limpio, unidadesVisibles } from "@/lib/server/repo";
import { idReporte, reporteMensual } from "@/lib/server/reportes";

function params(req: Request) {
  const sp = new URL(req.url).searchParams;
  const propiedadId = sp.get("propiedadId") ?? "";
  const anio = Number(sp.get("anio"));
  const mes = Number(sp.get("mes"));
  requerir(propiedadId, "propiedadId requerido");
  requerir(anio >= 2024 && mes >= 1 && mes <= 12, "Mes/año inválidos");
  return { propiedadId, anio, mes, formato: sp.get("formato"), unidadId: sp.get("unidadId") };
}

/** Reporte mensual por unidad. ?formato=csv descarga el archivo listo para la plantilla de Estado de Resultados. */
export const GET = ruta(["supervisor", "admin"], async ({ user }, req) => {
  const p = params(req);
  if (!puedeVerPropiedad(user, p.propiedadId)) throw new HttpError(403, "Fuera de tu alcance");
  let filas = await reporteMensual(p.propiedadId, p.anio, p.mes, await unidadesVisibles(user));
  if (p.unidadId) filas = filas.filter((f) => f.unidadId === p.unidadId);
  if (p.formato !== "csv") return { filas };

  requerir(user.rol === "admin", "Sólo el Admin exporta reportes contables", 403);
  const ahora = ahoraISO();
  const batch = col("x").firestore.batch();
  for (const f of filas) batch.set(col("reportes_mensuales").doc(f.id), { ...limpio(f), exportado_en: ahora }, { merge: true });
  await batch.commit();
  const csv = aCSV(filas.map((f) => ({ ...f, unidad: f.unidad_nombre })), COLUMNAS_REPORTE);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gastos-operacion-${p.propiedadId}-${p.anio}-${String(p.mes).padStart(2, "0")}.csv"`,
    },
  });
});

/** Captura manual de ingresos por reservaciones (en MVP no vienen de Guesty). */
export const POST = ruta(["admin"], async (_c, req) => {
  const b = await leerJSON<{ unidadId: string; propiedadId: string; anio: number; mes: number; ingresos_reservaciones: number }>(req);
  requerir(b.unidadId && b.propiedadId && b.anio && b.mes, "Datos incompletos");
  await col("reportes_mensuales")
    .doc(idReporte(b.unidadId, b.anio, b.mes))
    .set({ unidadId: b.unidadId, propiedadId: b.propiedadId, anio: b.anio, mes: b.mes, ingresos_reservaciones: Math.max(0, Number(b.ingresos_reservaciones) || 0) }, { merge: true });
  return { ok: true };
});
