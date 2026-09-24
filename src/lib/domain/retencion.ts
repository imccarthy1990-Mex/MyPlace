import type { TipoFoto } from "../types";
import { sumarMeses } from "./fechas";

/**
 * - Checklist / CFE / tickets: se borran a los `mesesDefault` meses (6).
 * - Servicio de mantenimiento: se conservan mientras la garantía esté vigente + 1 mes.
 *   Si no hay garantía (o ya venció), aplica la regla general de 6 meses.
 */
export function fechaExpiracionFoto(
  tipo: TipoFoto,
  fecha: string,
  garantiaVence?: string | null,
  mesesDefault = 6,
): string {
  const general = sumarMeses(fecha, mesesDefault);
  if (tipo === "servicio" && garantiaVence) {
    const garantia = sumarMeses(`${garantiaVence.slice(0, 10)}T12:00:00Z`, 1);
    return garantia > general ? garantia : general;
  }
  return general;
}
