const MS_DIA = 86_400_000;
const MS_HORA = 3_600_000;

export function diasEntre(desde: string | Date, hasta: string | Date): number {
  return (new Date(hasta).getTime() - new Date(desde).getTime()) / MS_DIA;
}

export function horasEntre(desde: string | Date, hasta: string | Date): number {
  return (new Date(hasta).getTime() - new Date(desde).getTime()) / MS_HORA;
}

export function sumarDias(fecha: string | Date, dias: number): string {
  return new Date(new Date(fecha).getTime() + dias * MS_DIA).toISOString();
}

export function sumarMeses(fecha: string | Date, meses: number): string {
  const d = new Date(fecha);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return d.toISOString();
}

/** Rango [inicio, fin) de un mes calendario en hora de México (UTC-6, sin horario de verano desde 2022). */
export function rangoMes(anio: number, mes: number): { inicio: string; fin: string } {
  const inicio = new Date(Date.UTC(anio, mes - 1, 1, 6));
  const fin = new Date(Date.UTC(anio, mes, 1, 6));
  return { inicio: inicio.toISOString(), fin: fin.toISOString() };
}

export function enRango(fecha: string | undefined | null, inicio: string, fin: string): boolean {
  return !!fecha && fecha >= inicio && fecha < fin;
}
