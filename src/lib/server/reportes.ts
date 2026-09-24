import "server-only";
import type { HistorialServicio, InventarioMovimiento, ReporteMensual, SesionLimpieza, Unidad } from "../types";
import { calcularLineas } from "../domain/reporte";
import { rangoMes } from "../domain/fechas";
import { col, listar } from "./repo";

export async function reporteMensual(propiedadId: string, anio: number, mes: number, unidades: Unidad[]): Promise<ReporteMensual[]> {
  const { inicio, fin } = rangoMes(anio, mes);
  const [sesiones, movs, servicios, guardados] = await Promise.all([
    listar<SesionLimpieza>(col("sesiones_limpieza").where("fecha_inicio", ">=", inicio).where("fecha_inicio", "<", fin)),
    listar<InventarioMovimiento>(col("inventario_movimientos").where("fecha", ">=", inicio).where("fecha", "<", fin)),
    listar<HistorialServicio>(col("historial_servicio").where("fecha", ">=", inicio).where("fecha", "<", fin)),
    listar<ReporteMensual>(col("reportes_mensuales").where("propiedadId", "==", propiedadId)),
  ]);
  return unidades
    .filter((u) => u.propiedadId === propiedadId)
    .map((u) => {
      const id = idReporte(u.id, anio, mes);
      const previo = guardados.find((g) => g.id === id);
      return {
        id,
        unidadId: u.id,
        propiedadId,
        unidad_nombre: u.nombre,
        mes,
        anio,
        ingresos_reservaciones: previo?.ingresos_reservaciones ?? 0,
        ...calcularLineas(
          inicio,
          fin,
          sesiones.filter((s) => s.unidadId === u.id),
          movs.filter((m) => m.unidadId === u.id),
          servicios.filter((s) => s.unidadId === u.id),
        ),
        exportado_en: previo?.exportado_en,
      };
    });
}

export const idReporte = (unidadId: string, anio: number, mes: number) => `${unidadId}_${anio}-${String(mes).padStart(2, "0")}`;
