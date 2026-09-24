"use client";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, storage } from "./firebase";
import type { GeoPos } from "../types";

export interface FotoSubida {
  url: string;
  path: string;
  geo: GeoPos | null;
  timestamp: string;
}

export async function subirFoto(blob: Blob, meta: { geo: GeoPos | null; timestamp: string; etiqueta: string }): Promise<FotoSubida> {
  const uid = auth().currentUser?.uid;
  if (!uid) throw new Error("Sesión expirada");
  const mes = meta.timestamp.slice(0, 7);
  const path = `fotos/${uid}/${mes}/${crypto.randomUUID()}.jpg`;
  const r = ref(storage(), path);
  await uploadBytes(r, blob, {
    contentType: "image/jpeg",
    customMetadata: {
      capturada: meta.timestamp,
      etiqueta: meta.etiqueta.slice(0, 100),
      ...(meta.geo ? { lat: String(meta.geo.lat), lng: String(meta.geo.lng), precision_m: String(meta.geo.precision_m ?? "") } : {}),
    },
  });
  return { url: await getDownloadURL(r), path, geo: meta.geo, timestamp: meta.timestamp };
}
