import { ruta } from "@/lib/server/http";
import { col } from "@/lib/server/repo";

export const GET = ruta("todos", async ({ user }) => ({ user }));

/** Marca que el usuario ya cambió su password inicial (el cambio en sí se hace con Firebase Auth en el cliente). */
export const POST = ruta("todos", async ({ uid }) => {
  await col("usuarios").doc(uid).update({ debe_cambiar_password: false });
  return { ok: true };
});
