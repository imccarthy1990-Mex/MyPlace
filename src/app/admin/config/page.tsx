"use client";
import { useState } from "react";
import type { Configuracion } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import { Shell } from "@/components/Shell";
import { useCarga } from "@/components/useCarga";
import { Boton, Campo, Card, ErrorMsg, Input, Titulo } from "@/components/ui";

const CAMPOS: [keyof Configuracion, string, string][] = [
  ["umbral_cfe_pct", "Umbral alerta CFE (%)", "Alerta si kWh/día de la estancia supera el promedio histórico de la unidad en este %."],
  ["umbral_consumibles_pct", "Umbral alerta consumibles (%)", "Misma lógica, sobre el costo de consumibles por limpieza."],
  ["min_estancias_linea_base", "Mínimo de estancias para línea base", "Antes de este número no hay alertas (no hay promedio confiable)."],
  ["horas_escalado", "Horas para escalar ticket", "Ticket sin cambiar de status más de estas horas → escalado y alerta al supervisor."],
  ["dias_refresh", "Días vacía para refresh", "Unidad sin actividad más de N días…"],
  ["horas_refresh", "…y llegada en menos de (h)", "…con check-in próximo dentro de estas horas → 'requiere refresh'."],
  ["horas_limpieza_verde", "Horas en verde tras limpieza", "Después pasa a amarillo en el semáforo."],
  ["retencion_meses_fotos", "Retención de fotos (meses)", "Checklist y CFE. Fotos de servicio: garantía + 1 mes (o este plazo si es mayor)."],
];

function Config() {
  const { data } = useCarga<{ config: Configuracion }>("/api/config");
  return data ? <Form inicial={data.config} /> : null;
}

function Form({ inicial }: { inicial: Configuracion }) {
  const [f, setF] = useState<Partial<Configuracion>>(inicial);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const guardar = async () => {
    try {
      await api("/api/config", { method: "PUT", body: f });
      setMsg("Guardado.");
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo>Parámetros</Titulo>
      <Card className="space-y-3">
        {CAMPOS.map(([k, l, a]) => (
          <Campo key={k} label={l} ayuda={a}>
            <Input type="number" min={0} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} />
          </Campo>
        ))}
        <ErrorMsg error={error} />
        {msg && <p className="text-sm text-emerald-700">{msg}</p>}
        <Boton onClick={guardar}>Guardar</Boton>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <Shell roles={["admin"]}>
      <Config />
    </Shell>
  );
}
