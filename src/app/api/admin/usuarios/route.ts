import { ROLES, type Rol, type Usuario } from "@/lib/types";
import { usernameAEmail, usernameValido, normalizarUsername } from "@/lib/usernames";
import { adminAuth } from "@/lib/server/admin";
import { HttpError, leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, listar } from "@/lib/server/repo";

export const GET = ruta(["admin"], async () => {
  const us = await listar<Usuario>(col("usuarios"));
  return { usuarios: us.sort((a, b) => a.nombre.localeCompare(b.nombre, "es")) };
});

interface NuevoUsuario {
  nombre: string;
  username: string;
  password: string;
  rol: Rol;
  propiedadesAsignadas: string[];
  unidadesAsignadas?: string[];
  tarifa_hora_mxn?: number;
}

/** Alta de empleado por el Admin. No existe auto-registro. */
export const POST = ruta(["admin"], async (_ctx, req) => {
  const b = await leerJSON<NuevoUsuario>(req);
  requerir(b.nombre?.trim(), "Nombre requerido");
  requerir(usernameValido(b.username ?? ""), "Username inválido (3–32 caracteres: letras, números, punto, guion)");
  requerir((b.password ?? "").length >= 8, "La contraseña inicial debe tener al menos 8 caracteres");
  requerir(ROLES.includes(b.rol), "Rol inválido");
  const username = normalizarUsername(b.username);
  const existe = await col("usuarios").where("username", "==", username).limit(1).get();
  if (!existe.empty) throw new HttpError(409, "Ese username ya existe");

  const rec = await adminAuth().createUser({ email: usernameAEmail(username), password: b.password, displayName: b.nombre.trim() });
  const perfil: Omit<Usuario, "id"> = {
    nombre: b.nombre.trim(),
    username,
    rol: b.rol,
    propiedadesAsignadas: b.propiedadesAsignadas ?? [],
    unidadesAsignadas: b.unidadesAsignadas ?? [],
    activo: true,
    tarifa_hora_mxn: Number(b.tarifa_hora_mxn) || 0,
    debe_cambiar_password: true,
  };
  await col("usuarios").doc(rec.uid).set(perfil);
  return { id: rec.uid };
});
