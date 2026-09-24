import "server-only";
import type { TipoFoto } from "../types";
import { fechaExpiracionFoto } from "../domain/retencion";
import { HttpError } from "./http";
import { ahoraISO, col, config } from "./repo";

export interface FotoInput {
  url: string;
  path: string;
}

/** Valida que la foto la haya subido el propio usuario (ruta fotos/{uid}/…) y registra su expiración. */
export async function registrarFoto(uid: string, foto: FotoInput | undefined | null, tipo: TipoFoto, garantiaVence?: string | null) {
  if (!foto?.path || !foto?.url) return;
  if (!foto.path.startsWith(`fotos/${uid}/`)) throw new HttpError(400, "Ruta de foto inválida");
  const cfg = await config();
  const fecha = ahoraISO();
  await col("fotos").doc(foto.path.replace(/\//g, "__")).set({
    path: foto.path,
    url: foto.url,
    tipo,
    subida_por: uid,
    fecha,
    expira_en: fechaExpiracionFoto(tipo, fecha, garantiaVence, cfg.retencion_meses_fotos),
    borrada: false,
  });
}

export function esFoto(f: unknown): f is FotoInput {
  return !!f && typeof f === "object" && typeof (f as FotoInput).url === "string" && typeof (f as FotoInput).path === "string";
}
