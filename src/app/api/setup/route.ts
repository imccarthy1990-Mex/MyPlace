import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { usernameAEmail, usernameValido, normalizarUsername } from "@/lib/usernames";
import { adminAuth, adminDb } from "@/lib/server/admin";
import { errorResponse, HttpError } from "@/lib/server/http";
import { sembrarPiloto } from "@/lib/seed/piloto";

/**
 * Asistente de arranque (una sola vez): crea el PRIMER Admin y, opcionalmente, los datos piloto.
 * Requiere SETUP_TOKEN en variables de entorno de Vercel. Si ya existe un Admin, se niega.
 * Después de usarlo, puedes borrar SETUP_TOKEN de Vercel para desactivarlo por completo.
 */
export async function POST(req: Request) {
  try {
    const esperado = process.env.SETUP_TOKEN ?? "";
    const b = (await req.json()) as { token?: string; nombre?: string; username?: string; password?: string; piloto?: boolean };
    const token = b.token ?? "";
    if (esperado.length < 12) throw new HttpError(503, "Configura SETUP_TOKEN (mínimo 12 caracteres) en Vercel para usar el asistente.");
    if (token.length !== esperado.length || !timingSafeEqual(Buffer.from(token), Buffer.from(esperado))) throw new HttpError(401, "Token de instalación incorrecto");

    const db = adminDb();
    const admins = await db.collection("usuarios").where("rol", "==", "admin").limit(1).get();
    if (!admins.empty) throw new HttpError(409, "Ya existe un Admin. El asistente quedó desactivado; entra por /login.");
    if (!b.nombre?.trim() || !usernameValido(b.username ?? "") || (b.password ?? "").length < 8) throw new HttpError(400, "Nombre, username válido y contraseña de mínimo 8 caracteres");

    let resumen: string | null = null;
    if (b.piloto) resumen = await sembrarPiloto(db);
    const username = normalizarUsername(b.username!);
    const rec = await adminAuth().createUser({ email: usernameAEmail(username), password: b.password!, displayName: b.nombre.trim() });
    const props = (await db.collection("propiedades").get()).docs.map((d) => d.id);
    await db.collection("usuarios").doc(rec.uid).set({
      nombre: b.nombre.trim(),
      username,
      rol: "admin",
      propiedadesAsignadas: props,
      unidadesAsignadas: [],
      activo: true,
      tarifa_hora_mxn: 0,
      debe_cambiar_password: false,
    });
    return NextResponse.json({ ok: true, piloto: resumen });
  } catch (e) {
    return errorResponse(e);
  }
}
