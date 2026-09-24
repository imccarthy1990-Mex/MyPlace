import "server-only";
import type { GuestyListing } from "../domain/guesty";
import { HttpError } from "./http";
import { col } from "./repo";

const BASE = "https://open-api.guesty.com";

/**
 * Token OAuth (client_credentials). Guesty limita la emisión de tokens (≈5 por 24 h) y cada token dura 24 h,
 * así que se guarda en Firestore (colección `sistema`, inaccesible al cliente) y se reutiliza.
 * Las credenciales viven SOLO en variables de entorno: GUESTY_CLIENT_ID / GUESTY_CLIENT_SECRET.
 */
async function token(): Promise<string> {
  const ref = col("sistema").doc("guesty_token");
  const s = await ref.get();
  const cache = s.data() as { access_token?: string; expires_at?: number } | undefined;
  if (cache?.access_token && (cache.expires_at ?? 0) > Date.now() + 5 * 60_000) return cache.access_token;

  const id = process.env.GUESTY_CLIENT_ID;
  const secret = process.env.GUESTY_CLIENT_SECRET;
  if (!id || !secret) throw new HttpError(503, "Guesty no configurado: faltan GUESTY_CLIENT_ID / GUESTY_CLIENT_SECRET en Vercel.");
  const res = await fetch(`${BASE}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ grant_type: "client_credentials", scope: "open-api", client_id: id, client_secret: secret }),
  });
  if (!res.ok) throw new HttpError(502, `Guesty rechazó las credenciales (${res.status}). Revisa/regenera el Client Secret.`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  await ref.set({ access_token: j.access_token, expires_at: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

export async function guestyGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${await token()}`, Accept: "application/json" } });
  if (!res.ok) throw new HttpError(502, `Guesty ${path} respondió ${res.status}`);
  return (await res.json()) as T;
}

export async function listarListings(): Promise<GuestyListing[]> {
  const out: GuestyListing[] = [];
  const fields = encodeURIComponent("_id title nickname accommodates bedrooms address active");
  for (let skip = 0; skip < 5000; skip += 100) {
    const j = await guestyGet<{ results: GuestyListing[]; count?: number }>(`/v1/listings?limit=100&skip=${skip}&fields=${fields}`);
    out.push(...(j.results ?? []));
    if (!j.results?.length || j.results.length < 100) break;
  }
  return out;
}
