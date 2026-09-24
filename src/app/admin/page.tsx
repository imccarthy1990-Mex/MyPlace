"use client";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Card, Titulo } from "@/components/ui";

const SECCIONES = [
  { href: "/admin/usuarios", t: "Usuarios", d: "Alta de camaristas, Mtto y supervisores; username/contraseña, propiedades y tarifa/hora." },
  { href: "/admin/unidades", t: "Propiedades, unidades y NFC", d: "Catálogo multi-propiedad, capacidad, alberca/jacuzzi y ligas NFC de rondín." },
  { href: "/admin/plantillas", t: "Plantillas de checklist", d: "Items por tipo de limpieza, versiones y checkpoints fotográficos (máx. 8)." },
  { href: "/equipos", t: "Equipos", d: "Catálogo por unidad e intervalos de servicio." },
  { href: "/inventario", t: "Inventario", d: "Costo de reposición y par level por capacidad." },
  { href: "/admin/config", t: "Parámetros", d: "Umbrales de alerta CFE/consumibles, horas de escalado, regla de refresh." },
  { href: "/admin/guesty", t: "Guesty", d: "Sincronizar listings y configurar el webhook de reservaciones." },
];

export default function Page() {
  return (
    <Shell roles={["admin"]}>
      <Titulo>Administración</Titulo>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SECCIONES.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="h-full hover:border-slate-400">
              <p className="font-semibold">{s.t}</p>
              <p className="text-sm text-slate-600">{s.d}</p>
            </Card>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
