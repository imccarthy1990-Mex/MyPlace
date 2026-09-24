import { describe, expect, it } from "vitest";
import { calcularConsumo, detectarAnomalia } from "@/lib/domain/cfe";
import { clasificarVencimiento, debeEscalar, proximoServicio, transicionValida } from "@/lib/domain/mantenimiento";
import { parLevel } from "@/lib/domain/inventario";
import { fechaExpiracionFoto } from "@/lib/domain/retencion";
import { colorLimpieza, requiereRefresh } from "@/lib/domain/semaforo";
import { derivarEfectos, itemsParaUnidad, resolverPlantilla, validarCierre } from "@/lib/domain/checklist";
import { aCSV, calcularLineas, COLUMNAS_REPORTE } from "@/lib/domain/reporte";
import { rangoMes, sumarMeses } from "@/lib/domain/fechas";
import type { Equipo, InventarioItem, PlantillaChecklist, Respuesta } from "@/lib/types";

describe("CFE", () => {
  it("calcula kWh total y por día con los timestamps de las lecturas", () => {
    const r = calcularConsumo({ valor: 1000, timestamp: "2026-09-01T15:00:00Z" }, { valor: 1120, timestamp: "2026-09-05T15:00:00Z" });
    expect(r).toEqual({ total: 120, por_dia: 30, dias: 4 });
  });
  it("usa mínimo 1 día", () => {
    expect(calcularConsumo({ valor: 0, timestamp: "2026-09-01T10:00:00Z" }, { valor: 10, timestamp: "2026-09-01T12:00:00Z" }).por_dia).toBe(10);
  });
  it("rechaza lectura de salida menor", () => {
    expect(() => calcularConsumo({ valor: 50, timestamp: "2026-09-01" }, { valor: 40, timestamp: "2026-09-02" })).toThrow();
  });
  it("alerta sólo por encima del umbral relativo a la unidad", () => {
    expect(detectarAnomalia(13, [10, 10, 10], 35).alerta).toBe(false);
    const a = detectarAnomalia(14, [10, 10, 10], 30);
    expect(a.alerta).toBe(true);
    expect(a.desviacion_pct).toBe(40);
  });
  it("sin línea base suficiente no alerta", () => {
    expect(detectarAnomalia(100, [10, 10], 30)).toEqual({ linea_base: null, desviacion_pct: null, alerta: false });
  });
});

describe("Mantenimiento", () => {
  it("próximo servicio = último + intervalo, o instalación si no hay servicio", () => {
    expect(proximoServicio("2026-01-01", 180)).toBe("2026-06-30");
    expect(proximoServicio(null, 365, "2026-01-01")).toBe("2027-01-01");
    expect(proximoServicio(null, 180)).toBeNull();
  });
  it("clasifica vencimientos", () => {
    const hoy = new Date("2026-09-24T12:00:00Z");
    expect(clasificarVencimiento("2026-09-20", hoy)).toBe("vencido");
    expect(clasificarVencimiento("2026-09-24", hoy)).toBe("proximo_30");
    expect(clasificarVencimiento("2026-10-20", hoy)).toBe("proximo_30");
    expect(clasificarVencimiento("2026-12-20", hoy)).toBe("ok");
  });
  it("escala tickets sin movimiento", () => {
    const ahora = new Date("2026-09-24T12:00:00Z");
    expect(debeEscalar({ status: "abierto", fecha_ultimo_movimiento: "2026-09-23T10:00:00Z" }, 24, ahora)).toBe(true);
    expect(debeEscalar({ status: "en_proceso", fecha_ultimo_movimiento: "2026-09-24T00:00:00Z" }, 24, ahora)).toBe(false);
    expect(debeEscalar({ status: "resuelto", fecha_ultimo_movimiento: "2026-01-01T00:00:00Z" }, 24, ahora)).toBe(false);
  });
  it("transiciones", () => {
    expect(transicionValida("abierto", "en_proceso")).toBe(true);
    expect(transicionValida("resuelto", "en_proceso")).toBe(false);
  });
});

describe("Inventario / par level", () => {
  const copas = { par_level_por_capacidad: { "2": 4, "4": 6, "6": 8 } };
  it("toma el escalón más alto <= capacidad", () => {
    expect(parLevel(copas, 2)).toBe(4);
    expect(parLevel(copas, 5)).toBe(6);
    expect(parLevel(copas, 10)).toBe(8);
    expect(parLevel(copas, 1)).toBe(4);
  });
});

describe("Retención de fotos", () => {
  it("6 meses por default", () => {
    expect(fechaExpiracionFoto("checklist", "2026-01-31T00:00:00Z").slice(0, 10)).toBe("2026-07-31");
  });
  it("servicio: garantía + 1 mes si es posterior", () => {
    expect(fechaExpiracionFoto("servicio", "2026-01-01T00:00:00Z", "2027-03-15").slice(0, 10)).toBe("2027-04-15");
    expect(fechaExpiracionFoto("servicio", "2026-01-01T00:00:00Z", "2026-02-01").slice(0, 10)).toBe("2026-07-01");
  });
  it("sumarMeses respeta fin de mes", () => {
    expect(sumarMeses("2026-08-31T00:00:00Z", 6).slice(0, 10)).toBe("2027-02-28");
  });
});

describe("Semáforo y refresh", () => {
  const ahora = new Date("2026-09-24T12:00:00Z");
  it("rojo si hubo checkout después de la última limpieza", () => {
    expect(colorLimpieza("2026-09-20T10:00:00Z", "2026-09-23T11:00:00Z", 72, ahora)).toBe("rojo");
    expect(colorLimpieza(null, null, 72, ahora)).toBe("rojo");
    expect(colorLimpieza("2026-09-24T08:00:00Z", "2026-09-23T11:00:00Z", 72, ahora)).toBe("verde");
    expect(colorLimpieza("2026-09-15T08:00:00Z", null, 72, ahora)).toBe("amarillo");
  });
  it("refresh: vacía > N días y llegada < 24h", () => {
    const base = { ultimaActividad: "2026-09-10T00:00:00Z", proximoCheckin: "2026-09-25T09:00:00Z", ocupadaAhora: false };
    expect(requiereRefresh(base, 7, 24, ahora)).toBe(true);
    expect(requiereRefresh({ ...base, proximoCheckin: "2026-09-27T09:00:00Z" }, 7, 24, ahora)).toBe(false);
    expect(requiereRefresh({ ...base, ultimaActividad: "2026-09-22T00:00:00Z" }, 7, 24, ahora)).toBe(false);
    expect(requiereRefresh({ ...base, ocupadaAhora: true }, 7, 24, ahora)).toBe(false);
  });
});

const plantilla = (over: Partial<PlantillaChecklist>): PlantillaChecklist => ({
  id: "p",
  nombre: "x",
  tipo: "turnover",
  version: 1,
  items: [],
  checkpoints_fotograficos: [],
  vigente_desde: "2026-01-01T00:00:00Z",
  ...over,
});

describe("Checklist", () => {
  const unidad = { id: "u1", propiedadId: "pm", capacidad_huespedes: 6 };
  it("resuelve plantilla por alcance y versión", () => {
    const ps = [
      plantilla({ id: "global", version: 5 }),
      plantilla({ id: "prop-v1", propiedadId: "pm", version: 1 }),
      plantilla({ id: "prop-v2", propiedadId: "pm", version: 2 }),
      plantilla({ id: "prop-futura", propiedadId: "pm", version: 3, vigente_desde: "2030-01-01T00:00:00Z" }),
      plantilla({ id: "otra-prop", propiedadId: "cdmx", version: 9 }),
      plantilla({ id: "rondin", tipo: "rondin", propiedadId: "pm" }),
    ];
    expect(resolverPlantilla(ps, unidad, "turnover", new Date("2026-09-24"))?.id).toBe("prop-v2");
    expect(resolverPlantilla([...ps, plantilla({ id: "unidad", unidadId: "u1" })], unidad, "turnover", new Date("2026-09-24"))?.id).toBe("unidad");
    expect(resolverPlantilla(ps, { id: "u9", propiedadId: "cabos" }, "turnover")?.id).toBe("global");
    expect(resolverPlantilla(ps, unidad, "deep_clean")).toBeNull();
  });

  const inv = new Map<string, InventarioItem>([
    ["copa", { id: "copa", categoria: "vajilla", nombre: "Copa", costo_unitario_reposicion: 80, par_level_por_capacidad: { "2": 4, "6": 8 } }],
    ["papel", { id: "papel", categoria: "consumible", nombre: "Papel", costo_unitario_reposicion: 12, par_level_por_capacidad: { "2": 4 } }],
  ]);
  const items = itemsParaUnidad(
    plantilla({
      items: [
        { id: "cama", categoria: "Recámara", descripcion: "Cama tendida", requiere_foto: true },
        { id: "copas", categoria: "Cocina", descripcion: "Copas", requiere_foto: false, inventarioItemId: "copa" },
        { id: "papel", categoria: "Baño", descripcion: "Papel higiénico", requiere_foto: false, inventarioItemId: "papel" },
        { id: "ac", categoria: "Equipos", descripcion: "A/C enfría", requiere_foto: false, equipoTipo: "ac" },
        { id: "chapa", categoria: "Equipos", descripcion: "Batería chapa", requiere_foto: false, equipoTipo: "chapa_bateria" },
      ],
      checkpoints_fotograficos: ["copas"],
    }),
    unidad,
    inv,
  );
  const r = (itemId: string, estado: Respuesta["estado"], extra: Partial<Respuesta> = {}): Respuesta => ({ itemId, estado, timestamp: "t", ...extra });

  it("omite alberca/jacuzzi en unidades sin ellos", () => {
    const p = plantilla({ items: [{ id: "a", categoria: "x", descripcion: "Alberca", requiere_foto: false, equipoTipo: "alberca_privada" }] });
    expect(itemsParaUnidad(p, { capacidad_huespedes: 2 }, inv)).toHaveLength(0);
    expect(itemsParaUnidad(p, { capacidad_huespedes: 2, tiene_alberca_privada: true }, inv)).toHaveLength(1);
  });

  it("completa cantidades con par level", () => {
    expect(items.find((i) => i.id === "copas")?.cantidad_esperada).toBe(8);
  });

  it("no permite cerrar sin fotos de checkpoints", () => {
    const errs = validarCierre(items, ["copas"], [r("cama", "ok"), r("copas", "ok"), r("papel", "ok"), r("ac", "ok"), r("chapa", "ok")]);
    expect(errs).toHaveLength(2);
    const ok = validarCierre(items, ["copas"], [r("cama", "ok", { fotoUrl: "x" }), r("copas", "ok", { fotoUrl: "y" }), r("papel", "ok"), r("ac", "ok"), r("chapa", "ok")]);
    expect(ok).toEqual([]);
  });

  it("exige cantidad en faltantes de inventario", () => {
    const errs = validarCierre(items, [], [r("cama", "ok", { fotoUrl: "x" }), r("copas", "faltante"), r("papel", "ok"), r("ac", "ok"), r("chapa", "ok")]);
    expect(errs.some((e) => e.includes("cuántas"))).toBe(true);
  });

  it("deriva movimientos, tickets y revisiones de rondín", () => {
    const equipos = [
      { id: "eq-ac", tipo: "ac", atendido_por: "mtto" },
      { id: "eq-chapa", tipo: "chapa_bateria", atendido_por: "camarista" },
    ] as Equipo[];
    const e = derivarEfectos(
      items,
      [r("copas", "dañado", { cantidad_reportada: 2 }), r("papel", "ok", { cantidad_reportada: 3 }), r("ac", "dañado", { fotoUrl: "f" }), r("chapa", "ok")],
      inv,
      equipos,
      "rondin",
    );
    expect(e.movimientos).toEqual([
      { itemChecklistId: "copas", inventarioItemId: "copa", tipo: "roto", cantidad: 2 },
      { itemChecklistId: "papel", inventarioItemId: "papel", tipo: "reposicion_completa", cantidad: 3 },
    ]);
    expect(e.tickets).toHaveLength(1);
    expect(e.tickets[0]).toMatchObject({ equipoId: "eq-ac", prioridad: "alta", fotoUrl: "f" });
    expect(e.equiposRevisados).toEqual(["eq-chapa"]);
  });
});

describe("Reporte mensual", () => {
  it("suma las 5 líneas del mes y excluye fuera de rango", () => {
    const { inicio, fin } = rangoMes(2026, 9);
    const lineas = calcularLineas(
      inicio,
      fin,
      [
        { status: "aprobado", fecha_inicio: "2026-09-10T15:00:00Z", duracion_min: 90, tarifa_hora_mxn: 60 },
        { status: "en_progreso", fecha_inicio: "2026-09-10T15:00:00Z", duracion_min: 90, tarifa_hora_mxn: 60 },
        { status: "completado", fecha_inicio: "2026-10-02T15:00:00Z", duracion_min: 90, tarifa_hora_mxn: 60 },
      ] as never,
      [
        { tipo: "reposicion_completa", costo_total: 100, fecha: "2026-09-10T15:00:00Z" },
        { tipo: "roto", costo_total: 160, fecha: "2026-09-11T15:00:00Z" },
        { tipo: "faltante", costo_total: 40, fecha: "2026-09-12T15:00:00Z" },
      ] as never,
      [
        { tipo: "reactivo", costo: 1500, fecha: "2026-09-15T15:00:00Z" },
        { tipo: "preventivo", costo: 900, fecha: "2026-09-16T15:00:00Z" },
        { tipo: "preventivo", costo: 900, fecha: "2026-08-16T15:00:00Z" },
      ] as never,
    );
    expect(lineas).toEqual({
      gastos_limpieza_mano_obra: 90,
      gastos_consumibles: 100,
      gastos_vajilla_blancos_roto: 200,
      gastos_mtto_reactivo: 1500,
      gastos_mtto_preventivo: 900,
      gastos_operacion_total: 2790,
    });
  });
  it("CSV con BOM y escape", () => {
    const csv = aCSV([{ unidad: 'Bali, "GH01"', mes: 9 }], COLUMNAS_REPORTE);
    expect(csv.startsWith("﻿unidad,mes")).toBe(true);
    expect(csv).toContain('"Bali, ""GH01"""');
  });
});
