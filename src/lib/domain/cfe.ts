import { diasEntre } from "./fechas";

export interface ResultadoConsumo {
  total: number;
  por_dia: number;
  dias: number;
}

/**
 * Consumo de una estancia a partir de dos lecturas del medidor.
 * Los días se calculan con los timestamps de las lecturas (más exacto que
 * las fechas de reserva). Mínimo 1 día para evitar divisiones infladas.
 * Agnóstico al medio: sirve igual para agua si algún día hay medidor individual.
 */
export function calcularConsumo(
  inicio: { valor: number; timestamp: string },
  fin: { valor: number; timestamp: string },
): ResultadoConsumo {
  if (!Number.isFinite(inicio.valor) || !Number.isFinite(fin.valor)) {
    throw new Error("Lecturas inválidas");
  }
  if (fin.valor < inicio.valor) {
    throw new Error(
      "La lectura de salida es menor que la de entrada. Revisa la foto del medidor (¿error de captura o medidor reiniciado?).",
    );
  }
  const dias = Math.max(1, diasEntre(inicio.timestamp, fin.timestamp));
  const total = round2(fin.valor - inicio.valor);
  return { total, por_dia: round2(total / dias), dias: round2(dias) };
}

export interface ResultadoAnomalia {
  linea_base: number | null;
  desviacion_pct: number | null;
  alerta: boolean;
}

/**
 * Compara el valor actual contra el promedio histórico DE ESA UNIDAD.
 * Sin suficientes estancias previas no hay línea base y no se alerta.
 */
export function detectarAnomalia(
  actual: number,
  historico: number[],
  umbralPct: number,
  minMuestras = 3,
): ResultadoAnomalia {
  const validos = historico.filter((v) => Number.isFinite(v) && v >= 0);
  if (validos.length < minMuestras) return { linea_base: null, desviacion_pct: null, alerta: false };
  const base = validos.reduce((a, b) => a + b, 0) / validos.length;
  if (base <= 0) return { linea_base: 0, desviacion_pct: null, alerta: actual > 0 };
  const desviacion = ((actual - base) / base) * 100;
  return {
    linea_base: round2(base),
    desviacion_pct: round2(desviacion),
    alerta: desviacion > umbralPct,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
