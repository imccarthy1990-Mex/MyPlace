import { diasEntre, horasEntre } from "./fechas";

export type Color = "verde" | "amarillo" | "rojo";

/**
 * Semáforo de limpieza:
 * - rojo: nunca se ha limpiado, o hubo checkout después de la última limpieza.
 * - amarillo: la última limpieza tiene más de `horasVerde` horas (polvo / requiere refresh).
 * - verde: limpia y reciente.
 */
export function colorLimpieza(
  ultimaLimpieza: string | null | undefined,
  ultimoCheckout: string | null | undefined,
  horasVerde: number,
  ahora: Date = new Date(),
): Color {
  if (!ultimaLimpieza) return "rojo";
  if (ultimoCheckout && ultimoCheckout > ultimaLimpieza && ultimoCheckout <= ahora.toISOString()) return "rojo";
  if (horasEntre(ultimaLimpieza, ahora) > horasVerde) return "amarillo";
  return "verde";
}

/**
 * Regla de refresh: unidad vacía más de N días y con llegada en menos de H horas.
 */
export function requiereRefresh(
  params: {
    ultimaActividad: string | null | undefined; // último checkout o última limpieza, lo más reciente
    proximoCheckin: string | null | undefined;
    ocupadaAhora: boolean;
  },
  diasVacia: number,
  horasAnticipacion: number,
  ahora: Date = new Date(),
): boolean {
  if (params.ocupadaAhora || !params.proximoCheckin) return false;
  const horasParaLlegada = horasEntre(ahora, params.proximoCheckin);
  if (horasParaLlegada < 0 || horasParaLlegada > horasAnticipacion) return false;
  if (!params.ultimaActividad) return true;
  return diasEntre(params.ultimaActividad, ahora) > diasVacia;
}
