import "server-only";
import { NextResponse } from "next/server";
import type { Rol, Unidad, Usuario } from "../types";
import { adminAuth, adminDb } from "./admin";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface Ctx {
  uid: string;
  user: Usuario;
}

async function autenticar(req: Request): Promise<Ctx> {
  const h = req.headers.get("authorization") ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) throw new HttpError(401, "No autenticado");
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(token, true)).uid;
  } catch (e) {
    console.warn("verifyIdToken:", (e as Error).message);
    throw new HttpError(401, "Sesión expirada, vuelve a iniciar sesión");
  }
  const snap = await adminDb().collection("usuarios").doc(uid).get();
  if (!snap.exists) throw new HttpError(403, "Usuario sin perfil");
  const user = { id: snap.id, ...snap.data() } as Usuario;
  if (!user.activo) throw new HttpError(403, "Usuario desactivado");
  return { uid, user };
}

type Handler<P> = (ctx: Ctx, req: Request, params: P) => Promise<unknown>;

/**
 * Envuelve un route handler: autentica, valida rol y serializa errores.
 * Toda escritura a Firestore pasa por aquí (las reglas de Firestore niegan acceso directo desde el cliente).
 */
export function ruta<P = Record<string, string>>(roles: Rol[] | "todos", fn: Handler<P>) {
  return async (req: Request, context?: { params?: Promise<P> }) => {
    try {
      const ctx = await autenticar(req);
      if (roles !== "todos" && !roles.includes(ctx.user.rol)) throw new HttpError(403, "Sin permiso para esta acción");
      const params = ((await context?.params) ?? {}) as P;
      const res = await fn(ctx, req, params);
      return res instanceof Response ? res : NextResponse.json(res ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: e instanceof Error ? e.message : "Error interno" }, { status: 500 });
}

export async function leerJSON<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "JSON inválido");
  }
}

export function requerir(cond: unknown, msg: string, status = 400): asserts cond {
  if (!cond) throw new HttpError(status, msg);
}

// ── Alcance ──
export function veTodo(user: Usuario) {
  return user.rol === "admin";
}

export function puedeVerPropiedad(user: Usuario, propiedadId: string) {
  return veTodo(user) || user.propiedadesAsignadas?.includes(propiedadId);
}

export function puedeVerUnidad(user: Usuario, unidad: Pick<Unidad, "id" | "propiedadId">) {
  if (veTodo(user)) return true;
  if (!user.propiedadesAsignadas?.includes(unidad.propiedadId)) return false;
  if (user.rol === "camarista" && user.unidadesAsignadas?.length) return user.unidadesAsignadas.includes(unidad.id);
  return true;
}

export function filtrarPorAlcance<T extends { propiedadId: string }>(user: Usuario, xs: T[]): T[] {
  return veTodo(user) ? xs : xs.filter((x) => user.propiedadesAsignadas?.includes(x.propiedadId));
}
