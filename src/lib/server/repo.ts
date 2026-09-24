import "server-only";
import type { Query } from "firebase-admin/firestore";
import { CONFIG_DEFAULT, type Configuracion, type Unidad, type Usuario } from "../types";
import { adminDb } from "./admin";
import { HttpError, puedeVerUnidad } from "./http";

export const col = (nombre: string) => adminDb().collection(nombre);

export async function obtener<T>(coleccion: string, id: string): Promise<T | null> {
  if (!id) return null;
  const s = await col(coleccion).doc(id).get();
  return s.exists ? ({ id: s.id, ...s.data() } as T) : null;
}

export async function obtenerOr404<T>(coleccion: string, id: string, msg = "No encontrado"): Promise<T> {
  const d = await obtener<T>(coleccion, id);
  if (!d) throw new HttpError(404, msg);
  return d;
}

export async function listar<T>(q: Query): Promise<T[]> {
  const s = await q.get();
  return s.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}

/** Elimina `undefined` (Firestore los rechaza) y el campo id. */
export function limpio<T extends object>(o: T): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined && k !== "id") r[k] = v;
  return r;
}

export async function config(): Promise<Configuracion> {
  const s = await col("configuracion").doc("general").get();
  return { ...CONFIG_DEFAULT, ...(s.exists ? (s.data() as Partial<Configuracion>) : {}) };
}

/** Consultas "in" de Firestore aceptan máximo 30 valores; se parte en lotes. */
export async function listarPorPropiedades<T>(coleccion: string, propiedades: string[] | null): Promise<T[]> {
  if (propiedades === null) return listar<T>(col(coleccion));
  const out: T[] = [];
  for (let i = 0; i < propiedades.length; i += 30) {
    const lote = propiedades.slice(i, i + 30);
    if (lote.length) out.push(...(await listar<T>(col(coleccion).where("propiedadId", "in", lote))));
  }
  return out;
}

export function propiedadesDe(user: Usuario): string[] | null {
  return user.rol === "admin" ? null : (user.propiedadesAsignadas ?? []);
}

export async function unidadesVisibles(user: Usuario): Promise<Unidad[]> {
  const us = await listarPorPropiedades<Unidad>("unidades", propiedadesDe(user));
  return us.filter((u) => u.activo !== false && puedeVerUnidad(user, u)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export async function unidadAccesible(user: Usuario, unidadId: string): Promise<Unidad> {
  const u = await obtenerOr404<Unidad>("unidades", unidadId, "Unidad no encontrada");
  if (!puedeVerUnidad(user, u)) throw new HttpError(403, "Unidad fuera de tu alcance");
  return u;
}

export const ahoraISO = () => new Date().toISOString();
