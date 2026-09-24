"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GeoPos } from "@/lib/types";
import { subirFoto, type FotoSubida } from "@/lib/cliente/fotos";

/**
 * Cámara EN VIVO (getUserMedia). No existe <input type="file">: no se puede elegir una foto de la galería.
 * Cada foto lleva sellados fecha/hora y coordenadas, y además se guardan como metadata.
 */
export function CameraCapture({ etiqueta, onListo, onCancelar }: { etiqueta: string; onListo: (f: FotoSubida) => void; onCancelar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [geo, setGeo] = useState<GeoPos | null>(null);
  const [preview, setPreview] = useState<{ blob: Blob; url: string; ts: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);

  const detener = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    let vivo = true;
    const conectar = async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Este navegador no permite usar la cámara. Usa Chrome o Safari actualizados.");
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } }, audio: false });
      if (!vivo) return s.getTracks().forEach((t) => t.stop());
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => undefined);
      }
    };
    conectar().catch((e: Error) => vivo && setError(e.name === "NotAllowedError" ? "Da permiso de cámara al navegador para continuar." : e.message));
    navigator.geolocation?.getCurrentPosition(
      (p) => vivo && setGeo({ lat: p.coords.latitude, lng: p.coords.longitude, precision_m: Math.round(p.coords.accuracy) }),
      () => vivo && setGeo(null),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
    return () => {
      vivo = false;
      detener();
    };
  }, [detener]);

  const capturar = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const escala = Math.min(1, 1600 / v.videoWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * escala);
    c.height = Math.round(v.videoHeight * escala);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    const ts = new Date().toISOString();
    const texto = [
      new Date(ts).toLocaleString("es-MX", { timeZone: "America/Mexico_City" }),
      geo ? `${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)} ±${geo.precision_m}m` : "sin GPS",
      etiqueta.slice(0, 60),
    ];
    const fs = Math.max(14, Math.round(c.width / 45));
    ctx.font = `bold ${fs}px sans-serif`;
    const alto = fs * 1.35 * texto.length + fs * 0.6;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, c.height - alto, c.width, alto);
    ctx.fillStyle = "#fff";
    texto.forEach((t, i) => ctx.fillText(t, fs * 0.6, c.height - alto + fs * 1.35 * (i + 1)));
    c.toBlob((b) => b && setPreview({ blob: b, url: URL.createObjectURL(b), ts }), "image/jpeg", 0.82);
  };

  const aceptar = async () => {
    if (!preview) return;
    setSubiendo(true);
    try {
      const f = await subirFoto(preview.blob, { geo, timestamp: preview.ts, etiqueta });
      detener();
      onListo(f);
    } catch (e) {
      setError(`No se pudo subir la foto: ${(e as Error).message}`);
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between p-3 text-sm">
        <span className="truncate pr-2">{etiqueta}</span>
        <span className={geo ? "text-green-400" : "text-yellow-400"}>{geo ? "GPS ✓" : "Buscando GPS…"}</span>
      </div>
      <div className="relative flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && <img src={preview.url} alt="Vista previa" className="h-full w-full object-contain" />}
        <video ref={video} playsInline muted autoPlay className={`h-full w-full object-cover ${preview ? "hidden" : ""}`} />
        {error && <div className="absolute inset-x-4 top-4 rounded bg-red-600 p-3 text-sm">{error}</div>}
      </div>
      <div className="flex gap-3 p-4">
        <button
          className="flex-1 rounded-lg bg-white/15 py-3"
          onClick={() => {
            detener();
            onCancelar();
          }}
        >
          Cancelar
        </button>
        {preview ? (
          <>
            <button className="flex-1 rounded-lg bg-white/15 py-3" onClick={() => setPreview(null)} disabled={subiendo}>
              Repetir
            </button>
            <button className="flex-1 rounded-lg bg-emerald-600 py-3 font-semibold" onClick={aceptar} disabled={subiendo}>
              {subiendo ? "Subiendo…" : "Usar foto"}
            </button>
          </>
        ) : (
          <button className="flex-[2] rounded-lg bg-emerald-600 py-3 font-semibold" onClick={capturar} disabled={!!error}>
            📷 Tomar foto
          </button>
        )}
      </div>
    </div>
  );
}

/** Botón que abre la cámara y muestra miniatura de la foto tomada. */
export function FotoBoton({ etiqueta, foto, onFoto, obligatoria }: { etiqueta: string; foto?: { url: string } | null; onFoto: (f: FotoSubida) => void; obligatoria?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierta(true)}
        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${foto ? "border-emerald-500 text-emerald-700" : obligatoria ? "border-red-400 text-red-700" : "border-slate-300 text-slate-700"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto ? <img src={foto.url} alt="" className="h-10 w-10 rounded object-cover" /> : <span>📷</span>}
        <span>{foto ? "Repetir foto" : obligatoria ? "Foto obligatoria" : "Tomar foto"}</span>
      </button>
      {abierta && (
        <CameraCapture
          etiqueta={etiqueta}
          onCancelar={() => setAbierta(false)}
          onListo={(f) => {
            setAbierta(false);
            onFoto(f);
          }}
        />
      )}
    </>
  );
}
