import type {
  Equipo,
  InventarioItem,
  ItemChecklist,
  PlantillaChecklist,
  Prioridad,
  Respuesta,
  TipoLimpieza,
  TipoMovimiento,
  Unidad,
} from "../types";
import { parLevel } from "./inventario";

/**
 * Plantilla vigente para una unidad y tipo de limpieza.
 * Prioridad de alcance: unidad > propiedad > global. Dentro del alcance, la versión más alta
 * cuya fecha `vigente_desde` ya pasó. El camarista nunca elige plantilla.
 */
export function resolverPlantilla(
  plantillas: PlantillaChecklist[],
  unidad: Pick<Unidad, "id" | "propiedadId">,
  tipo: TipoLimpieza,
  ahora: Date = new Date(),
): PlantillaChecklist | null {
  const now = ahora.toISOString();
  const candidatas = plantillas.filter((p) => p.tipo === tipo && p.vigente_desde <= now);
  const nivel = (p: PlantillaChecklist) =>
    p.unidadId ? (p.unidadId === unidad.id ? 3 : -1) : p.propiedadId ? (p.propiedadId === unidad.propiedadId ? 2 : -1) : 1;
  let mejor: PlantillaChecklist | null = null;
  for (const p of candidatas) {
    const n = nivel(p);
    if (n < 0) continue;
    if (!mejor) {
      mejor = p;
      continue;
    }
    const nm = nivel(mejor);
    if (n > nm || (n === nm && (p.version > mejor.version || (p.version === mejor.version && p.vigente_desde > mejor.vigente_desde)))) {
      mejor = p;
    }
  }
  return mejor;
}

/** Congela los items de la plantilla y completa cantidades con el par level por capacidad. */
export function itemsParaUnidad(
  plantilla: PlantillaChecklist,
  unidad: Pick<Unidad, "capacidad_huespedes"> & Partial<Pick<Unidad, "tiene_alberca_privada" | "tiene_jacuzzi_privado">>,
  inventario: Map<string, InventarioItem>,
): ItemChecklist[] {
  // Items de alberca/jacuzzi sólo aparecen en unidades que los tienen.
  const aplica = (it: ItemChecklist) =>
    !(it.equipoTipo === "alberca_privada" && !unidad.tiene_alberca_privada) && !(it.equipoTipo === "jacuzzi_privado" && !unidad.tiene_jacuzzi_privado);
  return plantilla.items.filter(aplica).map((it) => {
    if (it.cantidad_esperada == null && it.inventarioItemId) {
      const inv = inventario.get(it.inventarioItemId);
      if (inv) return { ...it, cantidad_esperada: parLevel(inv, unidad.capacidad_huespedes) };
    }
    return { ...it };
  });
}

export function checkpointsObligatorios(items: ItemChecklist[], checkpoints: string[]): Set<string> {
  const s = new Set(checkpoints);
  for (const it of items) if (it.requiere_foto) s.add(it.id);
  return s;
}

/** Errores que impiden marcar la sesión como completada. Lista vacía = se puede cerrar. */
export function validarCierre(items: ItemChecklist[], checkpoints: string[], respuestas: Respuesta[]): string[] {
  const errores: string[] = [];
  const porItem = new Map(respuestas.map((r) => [r.itemId, r]));
  const obligatorios = checkpointsObligatorios(items, checkpoints);
  for (const it of items) {
    const r = porItem.get(it.id);
    if (!r) {
      errores.push(`Sin responder: ${it.descripcion}`);
      continue;
    }
    if (obligatorios.has(it.id) && !r.fotoUrl) errores.push(`Falta foto obligatoria: ${it.descripcion}`);
    if (r.estado !== "ok" && !(Number(r.cantidad_reportada) > 0) && it.inventarioItemId) {
      errores.push(`Indica cuántas piezas ${r.estado === "faltante" ? "faltan" : "están dañadas"}: ${it.descripcion}`);
    }
  }
  return errores;
}

export interface MovimientoDerivado {
  itemChecklistId: string;
  inventarioItemId: string;
  tipo: TipoMovimiento;
  cantidad: number;
}

export interface TicketDerivado {
  itemChecklistId: string;
  equipoId: string | null;
  descripcion: string;
  fotoUrl?: string;
  prioridad: Prioridad;
}

export interface EfectosChecklist {
  movimientos: MovimientoDerivado[];
  tickets: TicketDerivado[];
  /** Equipos atendidos por camarista (baterías de chapa/control) revisados OK en un rondín. */
  equiposRevisados: string[];
}

const PRIORIDAD_EQUIPO: Partial<Record<string, Prioridad>> = {
  ac: "alta",
  refrigerador: "alta",
  alberca_privada: "alta",
  jacuzzi_privado: "media",
  chapa_bateria: "alta",
};

/**
 * Traduce las respuestas del checklist en movimientos de inventario, tickets de Mtto
 * y servicios de rondín, sin tocar la base de datos (función pura, testeable).
 */
export function derivarEfectos(
  items: ItemChecklist[],
  respuestas: Respuesta[],
  inventario: Map<string, InventarioItem>,
  equiposUnidad: Equipo[],
  tipoSesion: TipoLimpieza,
): EfectosChecklist {
  const res: EfectosChecklist = { movimientos: [], tickets: [], equiposRevisados: [] };
  const porItem = new Map(respuestas.map((r) => [r.itemId, r]));
  for (const it of items) {
    const r = porItem.get(it.id);
    if (!r) continue;
    const cant = Math.max(0, Math.floor(Number(r.cantidad_reportada) || 0));

    const inv = it.inventarioItemId ? inventario.get(it.inventarioItemId) : undefined;
    if (inv) {
      if (inv.categoria === "consumible") {
        if (cant > 0) res.movimientos.push({ itemChecklistId: it.id, inventarioItemId: inv.id, tipo: "reposicion_completa", cantidad: cant });
      } else if (r.estado === "faltante" && cant > 0) {
        res.movimientos.push({ itemChecklistId: it.id, inventarioItemId: inv.id, tipo: "faltante", cantidad: cant });
      } else if (r.estado === "dañado" && cant > 0) {
        res.movimientos.push({ itemChecklistId: it.id, inventarioItemId: inv.id, tipo: "roto", cantidad: cant });
      }
    }

    const equipos = it.equipoTipo ? equiposUnidad.filter((e) => e.tipo === it.equipoTipo && e.activo !== false) : [];
    if (r.estado !== "ok" && (it.equipoTipo || it.genera_ticket)) {
      res.tickets.push({
        itemChecklistId: it.id,
        equipoId: equipos[0]?.id ?? null,
        descripcion: `${it.descripcion} — reportado como ${r.estado}${r.nota ? `: ${r.nota}` : ""}`,
        fotoUrl: r.fotoUrl,
        prioridad: (it.equipoTipo && PRIORIDAD_EQUIPO[it.equipoTipo]) || "media",
      });
    }
    if (r.estado === "ok" && tipoSesion === "rondin") {
      for (const e of equipos) if (e.atendido_por === "camarista") res.equiposRevisados.push(e.id);
    }
  }
  return res;
}
