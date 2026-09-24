import type { InventarioItem } from "@/lib/types";
import { leerJSON, ruta } from "@/lib/server/http";
import { prepararItem } from "@/lib/server/normalizar";
import { col, listar } from "@/lib/server/repo";

export const GET = ruta("todos", async () => {
  const xs = await listar<InventarioItem>(col("inventario_items"));
  return { items: xs.sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre, "es")) };
});

export const POST = ruta(["admin"], async (_c, req) => {
  const ref = await col("inventario_items").add(prepararItem(await leerJSON<Partial<InventarioItem>>(req)));
  return { id: ref.id };
});
