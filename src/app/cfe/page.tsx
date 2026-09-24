"use client";
import { useState } from "react";
import type { EstanciaHuesped, Unidad } from "@/lib/types";
import { api } from "@/lib/cliente/api";
import type { FotoSubida } from "@/lib/cliente/fotos";
import { Shell } from "@/components/Shell";
import { FotoBoton } from "@/components/CameraCapture";
import { useCarga } from "@/components/useCarga";
import { Badge, Boton, Campo, Card, Cargando, ErrorMsg, fmtFecha, Input, Select, Titulo, Vacio } from "@/components/ui";

type E = EstanciaHuesped & { unidad_nombre?: string };

function Lectura({ e, momento, onHecho }: { e: E; momento: "checkin" | "checkout"; onHecho: () => void }) {
  const [valor, setValor] = useState("");
  const [foto, setFoto] = useState<FotoSubida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const enviar = async () => {
    setError(null);
    try {
      await api(`/api/estancias/${e.id}/lectura`, { body: { momento, valor_kwh: Number(valor), foto: foto && { url: foto.url, path: foto.path } } });
      onHecho();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2">
      <Input type="number" inputMode="decimal" className="!w-40" placeholder="Lectura kWh" value={valor} onChange={(x) => setValor(x.target.value)} />
      <FotoBoton etiqueta={`Medidor CFE ${momento} · ${e.unidad_nombre}`} foto={foto} onFoto={setFoto} obligatoria />
      <Boton onClick={enviar} disabled={!valor || !foto}>
        Guardar {momento === "checkin" ? "entrada" : "salida"}
      </Boton>
      <ErrorMsg error={error} />
    </div>
  );
}

function NuevaEstancia({ unidades, onHecho }: { unidades: Unidad[]; onHecho: () => void }) {
  const [f, setF] = useState({ unidadId: "", huesped_nombre: "", checkin_programado: "", checkout_programado: "" });
  const [error, setError] = useState<string | null>(null);
  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    try {
      // datetime-local no trae zona horaria: se convierte con la hora local del celular (México).
      await api("/api/estancias", { body: { ...f, checkin_programado: new Date(f.checkin_programado).toISOString(), checkout_programado: new Date(f.checkout_programado).toISOString() } });
      onHecho();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <Card className="mb-4">
      <p className="mb-2 text-sm font-semibold">Estancia manual (sin reservación de Guesty)</p>
      <form onSubmit={enviar} className="grid gap-2 sm:grid-cols-5">
        <Select value={f.unidadId} onChange={(e) => setF({ ...f, unidadId: e.target.value })} required>
          <option value="">Unidad…</option>
          {unidades.map((u) => (
            <option key={u.id} value={u.id}>{u.nombre}</option>
          ))}
        </Select>
        <Input placeholder="Huésped" value={f.huesped_nombre} onChange={(e) => setF({ ...f, huesped_nombre: e.target.value })} />
        <Campo label="Entrada">
          <Input type="datetime-local" value={f.checkin_programado} onChange={(e) => setF({ ...f, checkin_programado: e.target.value })} required />
        </Campo>
        <Campo label="Salida">
          <Input type="datetime-local" value={f.checkout_programado} onChange={(e) => setF({ ...f, checkout_programado: e.target.value })} required />
        </Campo>
        <Boton className="self-end">Crear</Boton>
      </form>
      <ErrorMsg error={error} />
    </Card>
  );
}

function CFE() {
  const u = useCarga<{ unidades: Unidad[] }>("/api/unidades");
  const { data, error, cargando, recargar } = useCarga<{ estancias: E[] }>("/api/estancias");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [nueva, setNueva] = useState(false);
  return (
    <>
      <Titulo accion={<Boton variante="secundario" onClick={() => setNueva(!nueva)}>+ Estancia manual</Boton>}>Lecturas CFE</Titulo>
      {nueva && u.data && <NuevaEstancia unidades={u.data.unidades} onHecho={() => { setNueva(false); recargar(); }} />}
      <ErrorMsg error={error} />
      {cargando ? (
        <Cargando />
      ) : !data?.estancias.length ? (
        <Vacio>No hay estancias recientes o próximas.</Vacio>
      ) : (
        data.estancias.map((e) => {
          const momento = !e.lectura_cfe_checkin ? "checkin" : !e.lectura_cfe_checkout ? "checkout" : null;
          return (
            <Card key={e.id} className="mb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {e.unidad_nombre} · {e.huesped_nombre ?? "Huésped"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {fmtFecha(e.checkin_real ?? e.checkin_programado)} → {fmtFecha(e.checkout_real ?? e.checkout_programado)}
                    {e.guesty_reservation_id ? " · Guesty" : " · manual"}
                  </p>
                </div>
                <div className="text-right text-sm">
                  {e.kwh_total_estancia != null ? (
                    <>
                      <p>
                        {e.kwh_total_estancia} kWh · <b>{e.kwh_promedio_dia} kWh/día</b>
                      </p>
                      {e.alerta_anomalia ? (
                        <Badge color="rojo">+{e.desviacion_pct}% vs. promedio ({e.linea_base_kwh_dia})</Badge>
                      ) : e.linea_base_kwh_dia == null ? (
                        <Badge>sin línea base aún</Badge>
                      ) : (
                        <Badge color="verde">normal ({e.desviacion_pct}%)</Badge>
                      )}
                    </>
                  ) : e.lectura_cfe_checkin ? (
                    <p className="text-slate-600">Entrada: {e.lectura_cfe_checkin.valor_kwh} kWh</p>
                  ) : null}
                </div>
              </div>
              {momento && (
                <Boton variante="secundario" className="mt-2" onClick={() => setAbierta(abierta === e.id ? null : e.id)}>
                  Capturar lectura de {momento === "checkin" ? "entrada" : "salida"}
                </Boton>
              )}
              {abierta === e.id && momento && <Lectura e={e} momento={momento} onHecho={() => { setAbierta(null); recargar(); }} />}
            </Card>
          );
        })
      )}
    </>
  );
}

export default function Page() {
  return (
    <Shell roles={["camarista", "mtto", "supervisor", "admin"]}>
      <CFE />
    </Shell>
  );
}
