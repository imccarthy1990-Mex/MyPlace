import type { InventarioItem } from "../types";

/**
 * Cantidad esperada según capacidad: toma el escalón más alto <= capacidad;
 * si la capacidad es menor que todos los escalones, usa el más bajo.
 * Ej. { 2: 4, 4: 6, 6: 8 } y capacidad 5 -> 6.
 */
export function parLevel(item: Pick<InventarioItem, "par_level_por_capacidad">, capacidad: number): number {
  const escalones = Object.entries(item.par_level_por_capacidad ?? {})
    .map(([k, v]) => [Number(k), Number(v)] as const)
    .filter(([k, v]) => Number.isFinite(k) && Number.isFinite(v))
    .sort((a, b) => a[0] - b[0]);
  if (escalones.length === 0) return 0;
  let resultado = escalones[0][1];
  for (const [cap, cant] of escalones) if (cap <= capacidad) resultado = cant;
  return resultado;
}

export function costoMovimiento(cantidad: number, costoUnitario: number): number {
  return Math.round(Math.max(0, cantidad) * Math.max(0, costoUnitario) * 100) / 100;
}
