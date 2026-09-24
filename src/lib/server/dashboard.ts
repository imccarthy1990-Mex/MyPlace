import "server-only";
import type {
  Equipo,
  EstanciaHuesped,
  InventarioMovimiento,
  Notificacion,
  SesionLimpieza,
  TicketMantenimiento,
  Usuario,
} from "../types";
import { colorLimpieza, requiereRefresh } from "../domain/semaforo";
import { clasificarVencimiento } from "../domain/mantenimiento";
import { detectarAnomalia, round2 } from "../domain/cfe";
import { sumarDias } from "../domain/fechas";
import { filtrarPorAlcance } from "./http";
import { col, config, listar, listarPorPropiedades, propiedadesDe, unidadesVisibles } from "./repo";

const fin = (e: EstanciaHuesped) => e.checkout_real ?? e.checkout_programado;
const ini = (e: EstanciaHuesped) => e.checkin_real ?? e.checkin_programado;

export async function calcularDashboard(user: Usuario, propiedadId?: string) {
  const cfg = await config();
  const ahora = new Date();
  const now = ahora.toISOString();
  const hace30 = sumarDias(ahora, -30);
  const hace90 = sumarDias(ahora, -90);
  const inicioMes = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), 1, 6)).toISOString();
  const props = propiedadId ? [propiedadId] : propiedadesDe(user);
  const enAlcance = <T extends { propiedadId: string }>(xs: T[]) =>
    filtrarPorAlcance(user, xs).filter((x) => !propiedadId || x.propiedadId === propiedadId);

  const [unidades, sesiones, ticketsAbiertos, ticketsRecientes, equipos, estancias, movs, notifs] = await Promise.all([
    unidadesVisibles(user).then((us) => us.filter((u) => !propiedadId || u.propiedadId === propiedadId)),
    listar<SesionLimpieza>(col("sesiones_limpieza").where("fecha_inicio", ">=", hace90)).then(enAlcance),
    listar<TicketMantenimiento>(col("tickets_mantenimiento").where("status", "in", ["abierto", "en_proceso"])).then(enAlcance),
    listar<TicketMantenimiento>(col("tickets_mantenimiento").where("fecha_apertura", ">=", hace90)).then(enAlcance),
    listarPorPropiedades<Equipo>("equipos", props),
    listarPorPropiedades<EstanciaHuesped>("estancias_huesped", props),
    listar<InventarioMovimiento>(col("inventario_movimientos").where("fecha", ">=", hace90)).then(enAlcance),
    listar<Notificacion>(col("notificaciones").where("leida", "==", false)).then(enAlcance),
  ]);

  const filas = unidades.map((u) => {
    const ses = sesiones.filter((s) => s.unidadId === u.id && s.fecha_fin && s.status !== "rechazado");
    const ultimaLimpieza = ses.map((s) => s.fecha_fin!).sort().at(-1) ?? null;
    const est = estancias.filter((e) => e.unidadId === u.id && e.status !== "cancelada");
    const ultimoCheckout = est.map(fin).filter((f): f is string => !!f && f <= now).sort().at(-1) ?? null;
    const ocupada = est.some((e) => (ini(e) ?? "") <= now && (fin(e) ?? "") > now);
    const proximoCheckin = est.map(ini).filter((f): f is string => !!f && f > now).sort()[0] ?? null;
    const ultimaActividad = [ultimaLimpieza, ultimoCheckout].filter(Boolean).sort().at(-1) ?? null;
    const conCfe = est.filter((e) => e.kwh_promedio_dia != null).sort((a, b) => (fin(b) ?? "").localeCompare(fin(a) ?? ""));
    const eqs = equipos.filter((e) => e.unidadId === u.id && e.activo !== false);

    // Consumibles: costo promedio por sesión últimos 30 días vs. sesiones de 31–90 días.
    const consumo = new Map<string, number>();
    for (const m of movs) if (m.unidadId === u.id && m.categoria === "consumible" && m.sesionId)
      consumo.set(m.sesionId, (consumo.get(m.sesionId) ?? 0) + m.costo_total);
    const sesConsumo = ses.filter((s) => consumo.has(s.id));
    const recientes = sesConsumo.filter((s) => s.fecha_inicio >= hace30).map((s) => consumo.get(s.id)!);
    const previas = sesConsumo.filter((s) => s.fecha_inicio < hace30).map((s) => consumo.get(s.id)!);
    const anomConsumibles = recientes.length
      ? detectarAnomalia(recientes.reduce((a, b) => a + b, 0) / recientes.length, previas, cfg.umbral_consumibles_pct, cfg.min_estancias_linea_base)
      : { alerta: false, desviacion_pct: null, linea_base: null };

    return {
      unidadId: u.id,
      nombre: u.nombre,
      torre: u.torre ?? null,
      propiedadId: u.propiedadId,
      limpieza: colorLimpieza(ultimaLimpieza, ultimoCheckout, cfg.horas_limpieza_verde, ahora),
      ultimaLimpieza,
      ultimoCheckout,
      ocupada,
      proximoCheckin,
      requiere_refresh: requiereRefresh({ ultimaActividad, proximoCheckin, ocupadaAhora: ocupada }, cfg.dias_refresh, cfg.horas_refresh, ahora),
      tickets_abiertos: ticketsAbiertos.filter((t) => t.unidadId === u.id).length,
      tickets_escalados: ticketsAbiertos.filter((t) => t.unidadId === u.id && t.escalado).length,
      cfe_alerta: conCfe[0]?.alerta_anomalia ?? false,
      cfe_ultimo_kwh_dia: conCfe[0]?.kwh_promedio_dia ?? null,
      consumibles_alerta: anomConsumibles.alerta,
      preventivo_vencidos: eqs.filter((e) => clasificarVencimiento(e.fecha_proximo_servicio, ahora) === "vencido").length,
      preventivo_proximos: eqs.filter((e) => clasificarVencimiento(e.fecha_proximo_servicio, ahora) === "proximo_30").length,
    };
  });

  // Minutos promedio por limpieza por camarista (30 días)
  const porCamarista = new Map<string, { nombre: string; n: number; min: number }>();
  for (const s of sesiones)
    if (s.fecha_inicio >= hace30 && s.duracion_min && s.tipo !== "rondin") {
      const x = porCamarista.get(s.camaristaId) ?? { nombre: s.camarista_nombre, n: 0, min: 0 };
      x.n++;
      x.min += s.duracion_min;
      porCamarista.set(s.camaristaId, x);
    }

  // Costo de rotura del mes por propiedad
  const roturaMes = new Map<string, number>();
  for (const m of movs)
    if (m.fecha >= inicioMes && (m.tipo === "roto" || m.tipo === "faltante"))
      roturaMes.set(m.propiedadId, round2((roturaMes.get(m.propiedadId) ?? 0) + m.costo_total));

  // Ranking de incidencias de daño (90 días)
  const incid = new Map<string, number>();
  for (const m of movs) if (m.tipo !== "reposicion_completa") incid.set(m.unidadId, (incid.get(m.unidadId) ?? 0) + 1);
  for (const t of ticketsRecientes) if (t.origen === "checklist") incid.set(t.unidadId, (incid.get(t.unidadId) ?? 0) + 1);
  const nombreUnidad = new Map(unidades.map((u) => [u.id, u.nombre]));

  const eqVisibles = equipos.filter((e) => e.activo !== false && nombreUnidad.has(e.unidadId));
  const prev = (estado: string) =>
    eqVisibles
      .filter((e) => clasificarVencimiento(e.fecha_proximo_servicio, ahora) === estado)
      .map((e) => ({ ...e, unidad_nombre: nombreUnidad.get(e.unidadId) }))
      .sort((a, b) => (a.fecha_proximo_servicio ?? "").localeCompare(b.fecha_proximo_servicio ?? ""));

  return {
    config: cfg,
    unidades: filas,
    pendientes_aprobacion: sesiones.filter((s) => s.status === "completado").length,
    tickets_escalados: ticketsAbiertos.filter((t) => t.escalado).map((t) => ({ ...t, unidad_nombre: nombreUnidad.get(t.unidadId) })),
    minutos_por_camarista: [...porCamarista.entries()].map(([id, x]) => ({
      camaristaId: id,
      nombre: x.nombre,
      sesiones: x.n,
      minutos_promedio: Math.round(x.min / x.n),
    })),
    rotura_mes_por_propiedad: Object.fromEntries(roturaMes),
    ranking_incidencias: [...incid.entries()]
      .filter(([id]) => nombreUnidad.has(id))
      .map(([id, n]) => ({ unidadId: id, nombre: nombreUnidad.get(id), incidencias: n }))
      .sort((a, b) => b.incidencias - a.incidencias)
      .slice(0, 10),
    preventivo_vencidos: prev("vencido"),
    preventivo_proximos_30: prev("proximo_30"),
    notificaciones: notifs.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 30),
  };
}
