import { CIUDADES, type Ciudad, type Propiedad } from "@/lib/types";
import { leerJSON, requerir, ruta } from "@/lib/server/http";
import { col, listar } from "@/lib/server/repo";

export const GET = ruta("todos", async ({ user }) => {
  const ps = await listar<Propiedad>(col("propiedades"));
  return { propiedades: ps.filter((p) => user.rol === "admin" || user.propiedadesAsignadas.includes(p.id)) };
});

export const POST = ruta(["admin"], async (_c, req) => {
  const b = await leerJSON<{ id?: string; nombre: string; ciudad: Ciudad }>(req);
  requerir(b.nombre?.trim(), "Nombre requerido");
  requerir(CIUDADES.includes(b.ciudad), "Ciudad inválida");
  const data = { nombre: b.nombre.trim(), ciudad: b.ciudad };
  if (b.id) {
    await col("propiedades").doc(b.id).set(data, { merge: true });
    return { id: b.id };
  }
  const ref = await col("propiedades").add(data);
  return { id: ref.id };
});
