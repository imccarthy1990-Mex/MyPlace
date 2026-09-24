// Datos semilla — PILOTO MyPlace Acapulco / Punta Marqués.
// Idempotente: IDs fijos y merge; se puede correr varias veces sin duplicar ni pisar fechas capturadas.
// Lo usan `npm run seed` (scripts/seed.ts) y el asistente web /setup.
//
// [No verificado] Nombres de unidades, capacidades y costos de reposición son PLACEHOLDERS para arrancar:
// corrígelos desde el panel (Admin → Unidades / Inventario) o sincroniza Guesty para traer las unidades reales.
import type { Firestore } from "firebase-admin/firestore";
import { CONFIG_DEFAULT, type Equipo, type InventarioItem, type ItemChecklist, type TipoEquipo, type TipoLimpieza } from "../types";
import { ATENDIDO_POR_DEFAULT, INTERVALO_DEFAULT_DIAS } from "../domain/mantenimiento";

export const PROPIEDAD_PILOTO = "punta-marques";
const PROP = PROPIEDAD_PILOTO;

const UNIDADES = [
  { id: "pm-gh01", nombre: "GH01 Bali", torre: "Punta Marqués", capacidad_huespedes: 6, tiene_alberca_privada: false, tiene_jacuzzi_privado: false },
  { id: "pm-gh02", nombre: "GH02 Bermuda", torre: "Punta Marqués", capacidad_huespedes: 6, tiene_alberca_privada: false, tiene_jacuzzi_privado: false },
  { id: "pm-gh03", nombre: "GH03 Bermuda", torre: "Punta Marqués", capacidad_huespedes: 6, tiene_alberca_privada: false, tiene_jacuzzi_privado: false },
];

// Costos en MXN — [Estimado], ajustar con facturas reales.
const INVENTARIO: (Omit<InventarioItem, "id"> & { id: string })[] = [
  { id: "copa-vino", categoria: "vajilla", nombre: "Copa de vino", costo_unitario_reposicion: 90, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "vaso", categoria: "vajilla", nombre: "Vaso", costo_unitario_reposicion: 45, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "plato-trinche", categoria: "vajilla", nombre: "Plato trinche", costo_unitario_reposicion: 110, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "plato-hondo", categoria: "vajilla", nombre: "Plato hondo", costo_unitario_reposicion: 95, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "taza", categoria: "vajilla", nombre: "Taza", costo_unitario_reposicion: 70, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "cubiertos", categoria: "vajilla", nombre: "Juego de cubiertos (tenedor, cuchillo, cuchara)", costo_unitario_reposicion: 120, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "toalla-bano", categoria: "blancos", nombre: "Toalla de baño", costo_unitario_reposicion: 320, par_level_por_capacidad: { "2": 2, "4": 4, "6": 6 } },
  { id: "toalla-mano", categoria: "blancos", nombre: "Toalla de mano", costo_unitario_reposicion: 140, par_level_por_capacidad: { "2": 2, "4": 3, "6": 4 } },
  { id: "toalla-alberca", categoria: "blancos", nombre: "Toalla de alberca", costo_unitario_reposicion: 380, par_level_por_capacidad: { "2": 2, "4": 4, "6": 6 } },
  { id: "juego-sabanas", categoria: "blancos", nombre: "Juego de sábanas", costo_unitario_reposicion: 950, par_level_por_capacidad: { "2": 1, "4": 2, "6": 3 } },
  { id: "funda-almohada", categoria: "blancos", nombre: "Funda de almohada", costo_unitario_reposicion: 150, par_level_por_capacidad: { "2": 2, "4": 4, "6": 6 } },
  { id: "papel-higienico", categoria: "consumible", nombre: "Papel higiénico (rollo)", costo_unitario_reposicion: 12, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "jabon-trastes", categoria: "consumible", nombre: "Jabón para trastes", costo_unitario_reposicion: 35, par_level_por_capacidad: { "2": 1 } },
  { id: "shampoo", categoria: "consumible", nombre: "Shampoo amenidad", costo_unitario_reposicion: 18, par_level_por_capacidad: { "2": 2, "4": 4, "6": 6 } },
  { id: "jabon-corporal", categoria: "consumible", nombre: "Jabón corporal amenidad", costo_unitario_reposicion: 15, par_level_por_capacidad: { "2": 2, "4": 4, "6": 6 } },
  { id: "bolsa-basura", categoria: "consumible", nombre: "Bolsa de basura", costo_unitario_reposicion: 4, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
  { id: "cafe", categoria: "consumible", nombre: "Café (sobre/cápsula)", costo_unitario_reposicion: 10, par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } },
];

let n = 0;
const it = (categoria: string, descripcion: string, extra: Partial<ItemChecklist> = {}): ItemChecklist => ({ id: `i${String(++n).padStart(2, "0")}`, categoria, descripcion, requiere_foto: false, ...extra });
const reset = () => (n = 0);

function turnover(): ItemChecklist[] {
  reset();
  return [
    it("Recámaras", "Camas tendidas con blancos limpios", { requiere_foto: true }),
    it("Recámaras", "Juegos de sábanas en unidad", { inventarioItemId: "juego-sabanas" }),
    it("Recámaras", "Fundas de almohada", { inventarioItemId: "funda-almohada" }),
    it("Recámaras", "Buró, closets y cajones vacíos y limpios"),
    it("Recámaras", "Debajo de camas sin objetos/basura"),
    it("Baños", "Baño limpio: WC, lavabo, regadera, espejo", { requiere_foto: true }),
    it("Baños", "Toallas de baño", { inventarioItemId: "toalla-bano" }),
    it("Baños", "Toallas de mano", { inventarioItemId: "toalla-mano" }),
    it("Baños", "Papel higiénico repuesto", { inventarioItemId: "papel-higienico" }),
    it("Baños", "Shampoo repuesto", { inventarioItemId: "shampoo" }),
    it("Baños", "Jabón corporal repuesto", { inventarioItemId: "jabon-corporal" }),
    it("Baños", "Sin fugas en WC / regadera / lavabo", { genera_ticket: true }),
    it("Cocina", "Cocina limpia: tarja, estufa, barra", { requiere_foto: true }),
    it("Cocina", "Set completo de vajilla (foto de respaldo)", { requiere_foto: true }),
    it("Cocina", "Copas de vino", { inventarioItemId: "copa-vino" }),
    it("Cocina", "Vasos", { inventarioItemId: "vaso" }),
    it("Cocina", "Platos trinche", { inventarioItemId: "plato-trinche" }),
    it("Cocina", "Platos hondos", { inventarioItemId: "plato-hondo" }),
    it("Cocina", "Tazas", { inventarioItemId: "taza" }),
    it("Cocina", "Juegos de cubiertos", { inventarioItemId: "cubiertos" }),
    it("Cocina", "Jabón para trastes repuesto", { inventarioItemId: "jabon-trastes" }),
    it("Cocina", "Café repuesto", { inventarioItemId: "cafe" }),
    it("Cocina", "Refrigerador vacío, limpio y enfriando", { equipoTipo: "refrigerador" }),
    it("Cocina", "Filtro de agua funcionando", { equipoTipo: "filtro_agua" }),
    it("Estancia", "Sala y comedor limpios, cojines acomodados"),
    it("Estancia", "Pisos barridos y trapeados"),
    it("Estancia", "Controles de TV y A/C presentes"),
    it("Equipos", "A/C enciende y enfría en todas las áreas", { equipoTipo: "ac" }),
    it("Equipos", "Lavadora vacía y funcionando", { equipoTipo: "lavadora" }),
    it("Equipos", "Focos y apagadores funcionando", { genera_ticket: true }),
    it("Equipos", "Chapa electrónica abre/cierra", { equipoTipo: "chapa_bateria" }),
    it("Exteriores", "Balcón/terraza limpios y mobiliario en su lugar", { requiere_foto: true }),
    it("Exteriores", "Toallas de alberca", { inventarioItemId: "toalla-alberca" }),
    it("Cierre", "Bolsas de basura repuestas y basura retirada", { inventarioItemId: "bolsa-basura" }),
    it("Cierre", "Daños visibles en la unidad (paredes, muebles, vidrios)", { requiere_foto: true, genera_ticket: true }),
    it("Cierre", "Ventanas cerradas, A/C en modo de espera, luces apagadas"),
  ];
}

function stayOver(): ItemChecklist[] {
  reset();
  return [
    it("Recámaras", "Camas tendidas", { requiere_foto: true }),
    it("Baños", "Baños limpios", { requiere_foto: true }),
    it("Baños", "Toallas cambiadas (si el huésped lo pidió)"),
    it("Baños", "Papel higiénico repuesto", { inventarioItemId: "papel-higienico" }),
    it("Baños", "Amenidades repuestas (shampoo)", { inventarioItemId: "shampoo" }),
    it("Cocina", "Trastes lavados / tarja limpia"),
    it("Cocina", "Café repuesto", { inventarioItemId: "cafe" }),
    it("Estancia", "Pisos barridos"),
    it("Cierre", "Basura retirada y bolsas repuestas", { inventarioItemId: "bolsa-basura" }),
    it("Cierre", "Daños o faltantes visibles", { requiere_foto: true, genera_ticket: true }),
  ];
}

function deepClean(): ItemChecklist[] {
  reset();
  return [
    it("Recámaras", "Colchones volteados/aspirados, protectores lavados", { requiere_foto: true }),
    it("Recámaras", "Cortinas y persianas limpias"),
    it("Recámaras", "Closets: interior limpio, ganchos completos"),
    it("Baños", "Juntas y azulejo desincrustados", { requiere_foto: true }),
    it("Baños", "Coladeras limpias sin cabello"),
    it("Baños", "Cancel de regadera sin sarro"),
    it("Cocina", "Interior de horno y microondas limpios", { requiere_foto: true }),
    it("Cocina", "Refrigerador descongelado y desinfectado", { equipoTipo: "refrigerador" }),
    it("Cocina", "Gabinetes por dentro limpios"),
    it("Cocina", "Inventario completo de vajilla (foto)", { requiere_foto: true }),
    it("Estancia", "Sillones aspirados / lavados"),
    it("Estancia", "Zoclos, puertas y marcos lavados"),
    it("Estancia", "Vidrios interiores y exteriores"),
    it("Equipos", "Filtros de A/C lavados", { equipoTipo: "ac", requiere_foto: true }),
    it("Equipos", "Filtro de lavadora limpio", { equipoTipo: "lavadora" }),
    it("Exteriores", "Terraza lavada, mobiliario desmanchado", { requiere_foto: true }),
    it("Cierre", "Daños detectados", { genera_ticket: true }),
  ];
}

function rondin(): ItemChecklist[] {
  reset();
  return [
    it("Acceso", "Batería de chapa electrónica OK (sin alerta de batería baja)", { equipoTipo: "chapa_bateria" }),
    it("Acceso", "Batería de controles (TV / A/C) OK", { equipoTipo: "control_bateria" }),
    it("Unidad", "Sin fugas / humedad / olores", { genera_ticket: true }),
    it("Unidad", "Polvo y limpieza general (refresh)", { requiere_foto: true }),
    it("Unidad", "A/C enciende (prueba 2 min) y queda apagado", { equipoTipo: "ac" }),
    it("Unidad", "Refrigerador encendido y cerrado", { equipoTipo: "refrigerador" }),
    it("Unidad", "Ventanas y puertas cerradas"),
    it("Alberca/Jacuzzi privado", "Agua clara y nivel correcto (si aplica)", { equipoTipo: "alberca_privada" }),
    it("Cierre", "Daños visibles", { requiere_foto: true, genera_ticket: true }),
  ];
}

const PLANTILLAS: { id: string; nombre: string; tipo: TipoLimpieza; items: ItemChecklist[] }[] = [
  { id: "pm-turnover-v1", nombre: "Turnover Punta Marqués", tipo: "turnover", items: turnover() },
  { id: "pm-stayover-v1", nombre: "Stay-over Punta Marqués", tipo: "stay_over", items: stayOver() },
  { id: "pm-deepclean-v1", nombre: "Limpieza profunda Punta Marqués", tipo: "deep_clean", items: deepClean() },
  { id: "pm-rondin-v1", nombre: "Rondín Punta Marqués", tipo: "rondin", items: rondin() },
];

const EQUIPOS_POR_UNIDAD: { tipo: TipoEquipo; nombre: string }[] = [
  { tipo: "ac", nombre: "A/C recámara principal" },
  { tipo: "ac", nombre: "A/C sala" },
  { tipo: "lavadora", nombre: "Lavadora" },
  { tipo: "refrigerador", nombre: "Refrigerador" },
  { tipo: "filtro_agua", nombre: "Filtro de agua (Bebbia/Eco)" },
  { tipo: "chapa_bateria", nombre: "Chapa electrónica" },
  { tipo: "control_bateria", nombre: "Controles TV / A/C" },
];

export async function sembrarPiloto(db: Firestore) {
  const b = db.batch();
  b.set(db.collection("propiedades").doc(PROP), { nombre: "Punta Marqués", ciudad: "Acapulco" }, { merge: true });
  for (const u of UNIDADES) {
    const { id, ...d } = u;
    b.set(db.collection("unidades").doc(id), { ...d, propiedadId: PROP, guesty_listing_id: "", activo: true }, { merge: true });
    EQUIPOS_POR_UNIDAD.forEach((e, i) => {
      const eq: Omit<Equipo, "id"> = {
        unidadId: id,
        propiedadId: PROP,
        tipo: e.tipo,
        nombre: e.nombre,
        atendido_por: ATENDIDO_POR_DEFAULT[e.tipo],
        intervalo_servicio_dias: INTERVALO_DEFAULT_DIAS[e.tipo],
        garantia_vence: null,
        fecha_ultimo_servicio: null,
        fecha_proximo_servicio: null,
        activo: true,
      };
      // merge: no pisa fechas reales que ya se hayan capturado
      b.set(db.collection("equipos").doc(`${id}-${e.tipo}-${i}`), eq, { mergeFields: ["unidadId", "propiedadId", "tipo", "nombre", "atendido_por", "activo"] });
    });
  }
  for (const i of INVENTARIO) {
    const { id, ...d } = i;
    b.set(db.collection("inventario_items").doc(id), d, { merge: true });
  }
  for (const p of PLANTILLAS) {
    const { id, ...d } = p;
    const checkpoints = d.items.filter((x) => x.requiere_foto).map((x) => x.id);
    if (checkpoints.length > 8) throw new Error(`${p.nombre}: más de 8 checkpoints`);
    const ref = db.collection("plantillas_checklist").doc(id);
    if (!(await ref.get()).exists) {
      b.set(ref, { ...d, unidadId: null, propiedadId: PROP, version: 1, checkpoints_fotograficos: checkpoints, vigente_desde: "2026-01-01T00:00:00.000Z", creado_por: "seed" });
    }
  }
  const cfg = db.collection("configuracion").doc("general");
  if (!(await cfg.get()).exists) b.set(cfg, CONFIG_DEFAULT);
  await b.commit();
  return `1 propiedad, ${UNIDADES.length} unidades, ${UNIDADES.length * EQUIPOS_POR_UNIDAD.length} equipos, ${INVENTARIO.length} items de inventario, ${PLANTILLAS.length} plantillas`;
}
