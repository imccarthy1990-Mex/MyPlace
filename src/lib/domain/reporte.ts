import type { HistorialServicio, InventarioMovimiento, SesionLimpieza } from "../types";
import { round2 } from "./cfe";
import { enRango } from "./fechas";

export interface LineasReporte {
  gastos_limpieza_mano_obra: number;
  gastos_consumibles: number;
  gastos_vajilla_blancos_roto: number;
  gastos_mtto_reactivo: number;
  gastos_mtto_preventivo: number;
  gastos_operacion_total: number;
}

/**
 * Desglose de "Gastos de Operación" (celda D21 de la plantilla Excel) para una unidad y mes.
 * - Mano de obra: minutos de sesiones cerradas (incluye rechazadas: el tiempo sí se pagó) × tarifa/hora congelada en la sesión.
 * - Consumibles: reposiciones.
 * - Vajilla/blancos: faltantes + rotos.
 * - Mtto: historial de servicio (única fuente de costos; los tickets con costo generan historial).
 *   Los servicios cubiertos por garantía se cuentan con su costo capturado (normalmente 0).
 */
export function calcularLineas(
  inicio: string,
  fin: string,
  sesiones: SesionLimpieza[],
  movimientos: InventarioMovimiento[],
  servicios: HistorialServicio[],
): LineasReporte {
  const sum = (xs: number[]) => round2(xs.reduce((a, b) => a + (Number(b) || 0), 0));
  const ses = sesiones.filter((s) => s.status !== "en_progreso" && enRango(s.fecha_inicio, inicio, fin));
  const movs = movimientos.filter((m) => enRango(m.fecha, inicio, fin));
  const serv = servicios.filter((s) => enRango(s.fecha, inicio, fin));

  const l = {
    gastos_limpieza_mano_obra: sum(ses.map((s) => ((s.duracion_min ?? 0) / 60) * (s.tarifa_hora_mxn ?? 0))),
    gastos_consumibles: sum(movs.filter((m) => m.tipo === "reposicion_completa").map((m) => m.costo_total)),
    gastos_vajilla_blancos_roto: sum(movs.filter((m) => m.tipo === "faltante" || m.tipo === "roto").map((m) => m.costo_total)),
    gastos_mtto_reactivo: sum(serv.filter((s) => s.tipo === "reactivo").map((s) => s.costo)),
    gastos_mtto_preventivo: sum(serv.filter((s) => s.tipo === "preventivo").map((s) => s.costo)),
  };
  return {
    ...l,
    gastos_operacion_total: round2(
      l.gastos_limpieza_mano_obra + l.gastos_consumibles + l.gastos_vajilla_blancos_roto + l.gastos_mtto_reactivo + l.gastos_mtto_preventivo,
    ),
  };
}

export const COLUMNAS_REPORTE = [
  "unidad",
  "mes",
  "anio",
  "ingresos_reservaciones",
  "gastos_limpieza_mano_obra",
  "gastos_consumibles",
  "gastos_vajilla_blancos_roto",
  "gastos_mtto_reactivo",
  "gastos_mtto_preventivo",
  "gastos_operacion_total",
] as const;

function celda(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV con BOM UTF-8 para que Excel abra bien los acentos. */
export function aCSV(filas: Record<string, unknown>[], columnas: readonly string[]): string {
  const lineas = [columnas.join(","), ...filas.map((f) => columnas.map((c) => celda(f[c])).join(","))];
  return "﻿" + lineas.join("\r\n") + "\r\n";
}
