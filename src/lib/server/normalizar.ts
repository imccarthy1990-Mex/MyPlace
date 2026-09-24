import type { CategoriaInventario, Equipo, InventarioItem, Unidad } from "../types";
import { requerir } from "./http";
import { ATENDIDO_POR_DEFAULT, INTERVALO_DEFAULT_DIAS, proximoServicio } from "../domain/mantenimiento";
import { limpio } from "./repo";

export function normalizarUnidad(b: Partial<Unidad>): Partial<Unidad> {
  return limpio({
    propiedadId: b.propiedadId,
    nombre: b.nombre?.trim(),
    torre: b.torre?.trim() || undefined,
    capacidad_huespedes: b.capacidad_huespedes !== undefined ? Math.max(1, Number(b.capacidad_huespedes) || 1) : undefined,
    guesty_listing_id: b.guesty_listing_id !== undefined ? b.guesty_listing_id.trim() : undefined,
    tiene_alberca_privada: b.tiene_alberca_privada !== undefined ? !!b.tiene_alberca_privada : undefined,
    tiene_jacuzzi_privado: b.tiene_jacuzzi_privado !== undefined ? !!b.tiene_jacuzzi_privado : undefined,
    descripcion: b.descripcion,
    activo: b.activo,
  }) as Partial<Unidad>;
}

export function prepararEquipo(b: Partial<Equipo>, previo?: Equipo): Record<string, unknown> {
  const tipo = b.tipo ?? previo?.tipo ?? "otro";
  const intervalo = b.intervalo_servicio_dias != null ? Math.max(1, Number(b.intervalo_servicio_dias)) : (previo?.intervalo_servicio_dias ?? INTERVALO_DEFAULT_DIAS[tipo]);
  const ultimo = b.fecha_ultimo_servicio !== undefined ? b.fecha_ultimo_servicio || null : (previo?.fecha_ultimo_servicio ?? null);
  const instalacion = b.fecha_instalacion !== undefined ? b.fecha_instalacion : previo?.fecha_instalacion;
  return limpio({
    tipo,
    nombre: b.nombre?.trim(),
    atendido_por: b.atendido_por ?? previo?.atendido_por ?? ATENDIDO_POR_DEFAULT[tipo],
    marca_modelo: b.marca_modelo?.trim(),
    fecha_instalacion: instalacion || undefined,
    proveedor: b.proveedor?.trim(),
    garantia_vence: b.garantia_vence !== undefined ? b.garantia_vence || null : undefined,
    intervalo_servicio_dias: intervalo,
    fecha_ultimo_servicio: ultimo,
    fecha_proximo_servicio: proximoServicio(ultimo, intervalo, instalacion),
    activo: b.activo,
  });
}

const CATS: CategoriaInventario[] = ["vajilla", "blancos", "consumible"];

export function prepararItem(b: Partial<InventarioItem>) {
  requerir(b.nombre?.trim(), "Nombre requerido");
  requerir(b.categoria && CATS.includes(b.categoria), "Categoría inválida");
  const par: Record<string, number> = {};
  for (const [k, v] of Object.entries(b.par_level_por_capacidad ?? {})) if (Number(k) > 0 && Number(v) >= 0) par[String(Number(k))] = Number(v);
  return { nombre: b.nombre!.trim(), categoria: b.categoria!, costo_unitario_reposicion: Math.max(0, Number(b.costo_unitario_reposicion) || 0), par_level_por_capacidad: par };
}
