import { HttpError, puedeVerPropiedad, ruta } from "@/lib/server/http";
import { calcularDashboard } from "@/lib/server/dashboard";
import { procesarEscalados } from "@/lib/server/servicios";

export const GET = ruta(["supervisor", "admin"], async ({ user }, req) => {
  const propiedadId = new URL(req.url).searchParams.get("propiedadId") || undefined;
  if (propiedadId && !puedeVerPropiedad(user, propiedadId)) throw new HttpError(403, "Fuera de tu alcance");
  // El cron de Vercel Hobby corre 1 vez al día; revisar escalados al abrir el panel reduce la latencia.
  await procesarEscalados().catch((e) => console.error("escalados", e));
  return await calcularDashboard(user, propiedadId);
});
