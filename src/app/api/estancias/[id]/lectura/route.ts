import type { EstanciaHuesped, LecturaMedidor } from "@/lib/types";
import { calcularConsumo, detectarAnomalia } from "@/lib/domain/cfe";
import { esFoto, registrarFoto } from "@/lib/server/fotos";
import { HttpError, leerJSON, requerir, ruta } from "@/lib/server/http";
import { ahoraISO, col, config, listar, obtenerOr404, unidadAccesible } from "@/lib/server/repo";

/**
 * Lectura del medidor CFE al check-in o checkout. Foto obligatoria (auditoría; sin OCR).
 * Al capturar el checkout se calcula kWh total / día y se compara contra el promedio histórico de la unidad.
 */
export const POST = ruta<{ id: string }>("todos", async ({ user, uid }, req, { id }) => {
  const e = await obtenerOr404<EstanciaHuesped>("estancias_huesped", id, "Estancia no encontrada");
  await unidadAccesible(user, e.unidadId);
  const b = await leerJSON<{ momento: "checkin" | "checkout"; valor_kwh: number; foto: unknown }>(req);
  requerir(b.momento === "checkin" || b.momento === "checkout", "Momento inválido");
  const valor = Number(b.valor_kwh);
  requerir(Number.isFinite(valor) && valor >= 0, "Lectura inválida");
  requerir(esFoto(b.foto), "La foto del medidor es obligatoria");
  await registrarFoto(uid, b.foto, "cfe");

  const ahora = ahoraISO();
  const lectura: LecturaMedidor = { valor_kwh: valor, fotoUrl: b.foto.url, fotoPath: b.foto.path, timestamp: ahora, capturado_por: user.id };
  const cambios: Record<string, unknown> = {};
  if (b.momento === "checkin") {
    cambios.lectura_cfe_checkin = lectura;
    cambios.checkin_real = e.checkin_real ?? ahora;
    cambios.status = "en_curso";
  } else {
    if (!e.lectura_cfe_checkin) throw new HttpError(400, "Primero captura la lectura de check-in");
    const c = calcularConsumo(
      { valor: e.lectura_cfe_checkin.valor_kwh, timestamp: e.lectura_cfe_checkin.timestamp },
      { valor, timestamp: ahora },
    );
    const cfg = await config();
    const historico = (await listar<EstanciaHuesped>(col("estancias_huesped").where("unidadId", "==", e.unidadId)))
      .filter((x) => x.id !== e.id && x.kwh_promedio_dia != null)
      .map((x) => x.kwh_promedio_dia!);
    const a = detectarAnomalia(c.por_dia, historico, cfg.umbral_cfe_pct, cfg.min_estancias_linea_base);
    Object.assign(cambios, {
      lectura_cfe_checkout: lectura,
      checkout_real: e.checkout_real ?? ahora,
      status: "terminada",
      kwh_total_estancia: c.total,
      kwh_promedio_dia: c.por_dia,
      linea_base_kwh_dia: a.linea_base,
      desviacion_pct: a.desviacion_pct,
      alerta_anomalia: a.alerta,
    });
    if (a.alerta) {
      await col("notificaciones").add({
        propiedadId: e.propiedadId,
        tipo: "cfe_anomalia",
        refId: e.id,
        mensaje: `Consumo CFE ${c.por_dia} kWh/día (+${a.desviacion_pct}% vs. promedio ${a.linea_base}) — ${e.huesped_nombre ?? "estancia"} `,
        fecha: ahora,
        leida: false,
      });
    }
  }
  await col("estancias_huesped").doc(id).update(cambios);
  return { ok: true, ...cambios };
});
