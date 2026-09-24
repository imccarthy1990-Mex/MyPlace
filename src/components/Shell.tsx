"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Rol } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { Boton, Cargando } from "./ui";

const NAV: { href: string; label: string; roles: Rol[] }[] = [
  { href: "/dashboard", label: "Dashboard", roles: ["supervisor", "admin"] },
  { href: "/limpieza", label: "Limpieza", roles: ["camarista", "supervisor", "admin"] },
  { href: "/limpieza?modo=rondin", label: "Rondín", roles: ["mtto"] },
  { href: "/revisiones", label: "Revisiones", roles: ["supervisor", "admin"] },
  { href: "/mtto", label: "Tickets Mtto", roles: ["mtto", "supervisor", "admin"] },
  { href: "/equipos", label: "Equipos", roles: ["mtto", "supervisor", "admin"] },
  { href: "/cfe", label: "CFE", roles: ["camarista", "mtto", "supervisor", "admin"] },
  { href: "/inventario", label: "Inventario", roles: ["supervisor", "admin"] },
  { href: "/reportes", label: "Reportes", roles: ["supervisor", "admin"] },
  { href: "/reportar", label: "Reportar falla", roles: ["camarista", "mtto", "supervisor", "admin"] },
  { href: "/admin", label: "Admin", roles: ["admin"] },
];

export const INICIO_POR_ROL: Record<Rol, string> = {
  camarista: "/limpieza",
  mtto: "/mtto",
  supervisor: "/dashboard",
  admin: "/dashboard",
};

export function Shell({ children, roles }: { children: ReactNode; roles?: Rol[] }) {
  const { cargando, fbUser, perfil, error, salir } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (cargando) return;
    if (!fbUser) {
      const next = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    } else if (perfil?.debe_cambiar_password && path !== "/cambiar-password") {
      router.replace("/cambiar-password");
    }
  }, [cargando, fbUser, perfil, path, router]);

  if (cargando || !fbUser) return <Cargando />;
  if (!perfil)
    return (
      <div className="mx-auto max-w-md p-6 text-center">
        <p className="mb-4 text-sm text-red-700">{error ?? "No se pudo cargar tu perfil."}</p>
        <Boton onClick={salir}>Salir</Boton>
      </div>
    );
  if (roles && !roles.includes(perfil.rol))
    return (
      <div className="mx-auto max-w-md p-6 text-center text-sm text-slate-600">
        No tienes acceso a esta sección. <Link className="underline" href={INICIO_POR_ROL[perfil.rol]}>Ir a inicio</Link>
      </div>
    );

  const items = NAV.filter((n) => n.roles.includes(perfil.rol));
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href={INICIO_POR_ROL[perfil.rol]} className="font-bold text-slate-900">
            MyPlace <span className="font-normal text-slate-500">Ops</span>
          </Link>
          <nav className="hidden gap-1 md:flex">
            {items.map((n) => (
              <Link key={n.href} href={n.href} className={`rounded-md px-3 py-1.5 text-sm ${path === n.href.split("?")[0] ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-slate-500 sm:inline">
              {perfil.nombre} · {perfil.rol}
            </span>
            <button className="rounded-md border px-2 py-1 text-sm md:hidden" onClick={() => setMenu(!menu)} aria-label="Menú">
              ☰
            </button>
            <button className="hidden text-sm text-slate-600 underline md:inline" onClick={salir}>
              Salir
            </button>
          </div>
        </div>
        {menu && (
          <nav className="border-t border-slate-100 px-4 py-2 md:hidden">
            {items.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMenu(false)} className="block rounded px-2 py-2 text-sm text-slate-800 hover:bg-slate-100">
                {n.label}
              </Link>
            ))}
            <Link href="/cambiar-password" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm text-slate-600">
              Cambiar contraseña
            </Link>
            <button onClick={salir} className="block w-full px-2 py-2 text-left text-sm text-red-700">
              Salir
            </button>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5">{children}</main>
    </div>
  );
}
