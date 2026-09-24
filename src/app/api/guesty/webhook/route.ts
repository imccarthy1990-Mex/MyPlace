import { NextResponse } from "next/server";
import type { EstanciaHuesped, Unidad } from "@/lib/types";
import { mapearReservacion, type GuestyReservation } from "@/lib/domain/guesty";
import { errorResponse } from "@/lib/server/http";
import { col, limpio, listar } from "@/lib/server/repo";
import { timingSafeEqual } from "node:crypto";

/**
 * Webhook de reservaciones de Guesty (reservation.new / reservation.updated).
 * Se registra en Guesty como: https://<tu-dominio>/api/guesty/webhook?token=<GUESTY_WEBHOOK_TOKEN>
 * [No verificado] Guesty también firma los webhooks; cuando se confirme el esquema de firma de la cuenta,
 * agregar la verificación aquí además del token.
 */
export async function POST(req: Request) {
  const esperado = process.env.GUESTY_WEBHOOK_TOKEN ?? "";
  const recibido = new URL(req.url).searchParams.get("token") ?? "";
  if (!esperado || recibido.length !== esperado.length || !timingSafeEqual(Buffer.from(recibido), Buffer.from(esperado))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { event?: string; reservation?: GuestyReservation };
    const r = body.reservation;
    if (!r?._id || !r.listingId) return NextResponse.json({ ok: true, ignorado: "sin reservación" });

    const [unidad] = await listar<Unidad>(col("unidades").where("guesty_listing_id", "==", r.listingId).limit(1));
    if (!unidad) return NextResponse.json({ ok: true, ignorado: `listing ${r.listingId} sin unidad ligada` });

    const datos = limpio({ ...mapearReservacion(r), unidadId: unidad.id, propiedadId: unidad.propiedadId });
    const [existente] = await listar<EstanciaHuesped>(col("estancias_huesped").where("guesty_reservation_id", "==", r._id).limit(1));
    if (existente) {
      // No pisar status en_curso/terminada que viene de las lecturas CFE capturadas en sitio.
      if (existente.status === "en_curso" || existente.status === "terminada") delete datos.status;
      await col("estancias_huesped").doc(existente.id).update(datos);
    } else {
      await col("estancias_huesped").add(datos);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
