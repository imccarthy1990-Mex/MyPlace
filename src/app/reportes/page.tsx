"use client";
import { useState } from "react";
import type { Propiedad, ReporteMensual } from "@/lib/types";
import { api, descargar } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { usePerfil } from "@/components/AuthProvider";
import { useCarga } from "@/components/useCarga";
import { Boton, Card, Cargando, ErrorMsg, fmtMXN, Input, Select, Titulo, Vacio } from "@/components/ui";

const hoy = new Date();
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function Reportes() {
  const perfil = usePerfil();
  const props = useCarga<{ propiedades: Propiedad[] }>("/api/propiedades");
  const [propSel, setPropiedadId] = useState("");
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const propiedadId = propSel || props.data?.propiedades[0]?.id || "";
  const q = propiedadId ? `/api/reportes/mensual?propiedadId=${propiedadId}&anio=${anio}&mes=${mes}` : null;
  const { data, error, cargando, recargar } = useCarga<{ filas: ReporteMensual[] }>(q);
  const [err, setErr] = useState<string | null>(null);

  const guardarIngreso = async (f: ReporteMensual, v: string) => {
    try {
      await api("/api/reportes/mensual", { body: { unidadId: f.unidadId, propiedadId, anio, mes, ingresos_reservaciones: Number(v) } });
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  const exportar = async () => {
    setErr(null);
    try {
      await descargar(`${q}&formato=csv`, `gastos-operacion-${anio}-${String(mes).padStart(2, "0")}.csv`);
      recargar();
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  const total = (k: keyof ReporteMensual) => (data?.filas ?? []).reduce((a, f) => a + Number(f[k] ?? 0), 0);
  const COLS: [keyof ReporteMensual, string][] = [
    ["gastos_limpieza_mano_obra", "Mano de obra"],
    ["gastos_consumibles", "Consumibles"],
    ["gastos_vajilla_blancos_roto", "Vajilla/blancos"],
    ["gastos_mtto_reactivo", "Mtto reactivo"],
    ["gastos_mtto_preventivo", "Mtto preventivo"],
    ["gastos_operacion_total", "Gastos operación (D21)"],
  ];

  return (
    <>
      <Titulo accion={perfil.rol === "admin" && <Boton onClick={exportar} disabled={!data?.filas.length}>Exportar CSV</Boton>}>Reporte contable mensual</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">
        <Select className="!w-auto" value={propiedadId} onChange={(e) => setPropiedadId(e.target.value)}>
          {props.data?.propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </Select>
        <Select className="!w-auto" value={mes} onChange={(e) => setMes(Number(e.target.value))}>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </Select>
        <Input className="!w-28" type="number" value={anio} onChange={(e) => setAnio(Number(e.target.value))} />
      </div>
      <ErrorMsg error={error || err} />
      <Card className="overflow-x-auto">
        {cargando ? <Cargando /> : !data?.filas.length ? <Vacio>Sin unidades.</Vacio> : (
          <table className="w-full min-w-[900px] text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">Unidad</th>
                <th>Ingresos (manual)</th>
                {COLS.map(([, l]) => <th key={l} className="text-right">{l}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.filas.map((f) => (
                <tr key={f.id} className="border-t border-slate-100">
                  <td className="py-1 font-medium">{f.unidad_nombre}</td>
                  <td>
                    {perfil.rol === "admin" ? (
                      <Input className="!w-32" type="number" defaultValue={f.ingresos_reservaciones || ""} onBlur={(e) => guardarIngreso(f, e.target.value)} />
                    ) : fmtMXN(f.ingresos_reservaciones)}
                  </td>
                  {COLS.map(([k]) => <td key={k} className={`text-right ${k === "gastos_operacion_total" ? "font-bold" : ""}`}>{fmtMXN(Number(f[k]))}</td>)}
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-semibold">
                <td className="py-1">Total</td>
                <td>{fmtMXN(total("ingresos_reservaciones"))}</td>
                {COLS.map(([k]) => <td key={k} className="text-right">{fmtMXN(total(k))}</td>)}
              </tr>
            </tbody>
          </table>
        )}
      </Card>
      <p className="mt-2 text-xs text-slate-500">
        &quot;Gastos operación&quot; es el valor que hoy se escribe a mano en la celda D21 de cada tab mensual del Estado de Resultados. Mano de obra = minutos de limpieza × tarifa/hora del empleado (configurable en Admin → Usuarios; $0 si no se captura).
      </p>
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["supervisor", "admin"]}>
      <Reportes />
    </Shell>
  );
}
