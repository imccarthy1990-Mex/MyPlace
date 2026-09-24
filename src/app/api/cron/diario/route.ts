import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/http";
import { aplicarRetencion, generarPreventivos, procesarEscalados } from "@/lib/server/servicios";

export const maxDuration = 60;

/** Vercel Cron (ver vercel.json). Protegido con CRON_SECRET: Vercel envía "Authorization: Bearer <CRON_SECRET>". */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const preventivos = await generarPreventivos();
    const escalados = await procesarEscalados();
    const fotos_borradas = await aplicarRetencion();
    return NextResponse.json({ ok: true, preventivos, escalados, fotos_borradas });
  } catch (e) {
    return errorResponse(e);
  }
}
