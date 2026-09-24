import type { InventarioItem } from "@/lib/types";
import { leerJSON, ruta } from "@/lib/server/http";
import { prepararItem } from "@/lib/server/normalizar";
import { col, obtenerOr404 } from "@/lib/server/repo";

export const PATCH = ruta<{ id: string }>(["admin"], async (_c, req, { id }) => {
  const previo = await obtenerOr404<InventarioItem>("inventario_items", id, "Item no encontrado");
  await col("inventario_items").doc(id).set(prepararItem({ ...previo, ...(await leerJSON<Partial<InventarioItem>>(req)) }));
  return { ok: true };
});
