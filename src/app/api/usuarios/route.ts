import type { Usuario } from "@/lib/types";
import { ruta } from "@/lib/server/http";
import { col, listar } from "@/lib/server/repo";

/** Directorio mínimo (para reasignar tickets): supervisores ven usuarios de sus propiedades. */
export const GET = ruta(["supervisor", "admin"], async ({ user }) => {
  const us = await listar<Usuario>(col("usuarios").where("activo", "==", true));
  const visibles = user.rol === "admin" ? us : us.filter((u) => u.propiedadesAsignadas?.some((p) => user.propiedadesAsignadas.includes(p)));
  return { usuarios: visibles.map((u) => ({ id: u.id, nombre: u.nombre, rol: u.rol, propiedadesAsignadas: u.propiedadesAsignadas })) };
});
