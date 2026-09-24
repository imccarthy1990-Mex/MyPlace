import type { AtendidoPor, StatusTicket, TipoEquipo } from "../types";
import { diasEntre, horasEntre, sumarDias } from "./fechas";

export const INTERVALO_DEFAULT_DIAS: Record<TipoEquipo, number> = {
  ac: 180,
  lavadora: 180,
  refrigerador: 365,
  filtro_agua: 365,
  alberca_privada: 7,
  jacuzzi_privado: 7,
  chapa_bateria: 90,
  control_bateria: 90,
  otro: 180,
};

export const ATENDIDO_POR_DEFAULT: Record<TipoEquipo, AtendidoPor> = {
  ac: "mtto",
  lavadora: "mtto",
  refrigerador: "mtto",
  filtro_agua: "mtto",
  alberca_privada: "mtto",
  jacuzzi_privado: "mtto",
  chapa_bateria: "camarista",
  control_bateria: "camarista",
  otro: "mtto",
};

/** fecha_proximo_servicio = último servicio (o instalación) + intervalo. */
export function proximoServicio(
  ultimo: string | null | undefined,
  intervaloDias: number,
  instalacion?: string | null,
): string | null {
  const base = ultimo || instalacion;
  if (!base || !(intervaloDias > 0)) return null;
  return sumarDias(base, intervaloDias).slice(0, 10);
}

export type EstadoVencimiento = "vencido" | "proximo_30" | "ok" | "sin_fecha";

export function clasificarVencimiento(proximo: string | null | undefined, hoy: Date = new Date()): EstadoVencimiento {
  if (!proximo) return "sin_fecha";
  const dias = diasEntre(hoy, `${proximo.slice(0, 10)}T23:59:59Z`);
  if (dias < 0) return "vencido";
  if (dias <= 30) return "proximo_30";
  return "ok";
}

/** Un ticket se escala si lleva más de `horasLimite` sin cambiar de status. */
export function debeEscalar(
  t: { status: StatusTicket; fecha_ultimo_movimiento: string; escalado?: boolean },
  horasLimite: number,
  ahora: Date = new Date(),
): boolean {
  if (t.status === "resuelto" || t.escalado) return false;
  return horasEntre(t.fecha_ultimo_movimiento, ahora) > horasLimite;
}

const TRANSICIONES: Record<StatusTicket, StatusTicket[]> = {
  abierto: ["en_proceso", "resuelto"],
  en_proceso: ["resuelto", "abierto"],
  resuelto: ["abierto"],
};

export function transicionValida(de: StatusTicket, a: StatusTicket): boolean {
  return TRANSICIONES[de].includes(a);
}
