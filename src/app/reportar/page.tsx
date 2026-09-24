"use client";
import { useState } from "react";
import type { Equipo, Prioridad, Unidad } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import type { FotoSubida } from "@/lib/cliente/fotos";
import { Shell } from "@/components/Shell";
import { FotoBoton } from "@/components/CameraCapture";
import { useCarga } from "@/components/useCarga";
import { Boton, Campo, Card, ErrorMsg, ETIQUETA_EQUIPO, Input, Select, Titulo } from "@/components/ui";

function Reportar() {
  const u = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const [unidadId, setUnidadId] = useState("");
  const eq = useCarga<{ equipos: Equipo[] }>(unidadId ? `/api/equipos?unidadId=${unidadId}` : null);
  const [equipoId, setEquipoId] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [prioridad, setPrioridad] = useState<Prioridad>("media");
  const [foto, setFoto] = useState<FotoSubida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api("/api/tickets", { body: { unidadId, equipoId: equipoId || undefined, descripcion, prioridad, foto: foto && { url: foto.url, path: foto.path } } });
      setOk(true);
      setDescripcion("");
      setFoto(null);
      setEquipoId("");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <Titulo>Reportar falla</Titulo>
      <Card>
        <form onSubmit={enviar} className="space-y-3">
          <Campo label="Unidad">
            <Select value={unidadId} onChange={(e) => { setUnidadId(e.target.value); setEquipoId(""); setOk(false); }} required>
              <option value="">Selecciona…</option>
              {u.data?.unidades.map((x) => (
                <option key={x.id} value={x.id}>{x.nombre}</option>
              ))}
            </Select>
          </Campo>
          {!!eq.data?.equipos.length && (
            <Campo label="Equipo (opcional)">
              <Select value={equipoId} onChange={(e) => setEquipoId(e.target.value)}>
                <option value="">— Instalación general —</option>
                {eq.data.equipos.map((x) => (
                  <option key={x.id} value={x.id}>{x.nombre || ETIQUETA_EQUIPO[x.tipo]} {x.marca_modelo ? `(${x.marca_modelo})` : ""}</option>
                ))}
              </Select>
            </Campo>
          )}
          <Campo label="¿Qué pasa?">
            <Input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required placeholder="Ej. A/C de recámara no enfría" />
          </Campo>
          <Campo label="Prioridad">
            <Select value={prioridad} onChange={(e) => setPrioridad(e.target.value as Prioridad)}>
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
              <option value="critica">Crítica (afecta al huésped)</option>
            </Select>
          </Campo>
          <FotoBoton etiqueta={descripcion || "Reporte de falla"} foto={foto} onFoto={setFoto} />
          <ErrorMsg error={error} />
          {ok && <p className="text-sm text-emerald-700">Reporte enviado a Mantenimiento.</p>}
          <Boton className="w-full">Enviar reporte</Boton>
        </form>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Reportar />
    </Shell>
  );
}
