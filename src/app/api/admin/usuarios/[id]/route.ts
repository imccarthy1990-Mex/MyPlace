import { ROLES, type Usuario } from "@/lib/types";
import { adminAuth } from "@/lib/server/admin";
import { HttpError, leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, obtenerOr404 } from "@/lib/server/repo";

type Body = Partial<Pick<Usuario, "nombre" | "rol" | "propiedadesAsignadas" | "unidadesAsignadas" | "activo" | "tarifa_hora_mxn">> & {
  password?: string;
};

export const PATCH = ruta<{ id: string }>(["admin"], async ({ uid }, req, { id }) => {
  const b = await leerJSON<Body>(req);
  await obtenerOr404<Usuario>("usuarios", id, "Usuario no encontrado");
  if (id === uid && (b.activo === false || (b.rol && b.rol !== "admin"))) throw new HttpError(400, "No puedes desactivarte ni quitarte el rol de admin");
  if (b.rol) requerir(ROLES.includes(b.rol), "Rol inválido");

  const cambios: Record<string, unknown> = {};
  for (const k of ["nombre", "rol", "propiedadesAsignadas", "unidadesAsignadas", "activo"] as const) if (b[k] !== undefined) cambios[k] = b[k];
  if (b.tarifa_hora_mxn !== undefined) cambios.tarifa_hora_mxn = Math.max(0, Number(b.tarifa_hora_mxn) || 0);

  const auth = adminAuth();
  if (b.password) {
    requerir(b.password.length >= 8, "La contraseña debe tener al menos 8 caracteres");
    await auth.updateUser(id, { password: b.password });
    cambios.debe_cambiar_password = true;
  }
  if (b.activo !== undefined) {
    await auth.updateUser(id, { disabled: !b.activo });
    if (!b.activo) await auth.revokeRefreshTokens(id);
  }
  if (b.nombre) await auth.updateUser(id, { displayName: b.nombre });
  if (Object.keys(cambios).length) await col("usuarios").doc(id).update(cambios);
  return { ok: true };
});
