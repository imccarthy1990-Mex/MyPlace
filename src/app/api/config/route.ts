import { CONFIG_DEFAULT, type Configuracion } from "@/lib/types";
import { leerJSON, ruta } from "@/lib/server/http";
import { col, config } from "@/lib/server/repo";

export const GET = ruta("todos", async () => ({ config: await config() }));

export const PUT = ruta(["admin"], async (_c, req) => {
  const b = await leerJSON<Partial<Configuracion>>(req);
  const limpio: Partial<Configuracion> = {};
  for (const k of Object.keys(CONFIG_DEFAULT) as (keyof Configuracion)[]) {
    if (b[k] !== undefined && Number.isFinite(Number(b[k])) && Number(b[k]) >= 0) limpio[k] = Number(b[k]);
  }
  await col("configuracion").doc("general").set(limpio, { merge: true });
  return { config: await config() };
});
