import type { EstanciaHuesped } from "../types";

// Formas mínimas de la Open API de Guesty que usamos.
// [No verificado] contra la cuenta real de MyPlace: validar nombres de campos con una respuesta real antes de producción.
export interface GuestyListing {
  _id: string;
  title?: string;
  nickname?: string;
  accommodates?: number;
  bedrooms?: number;
  address?: { full?: string; building?: string; unit?: string; city?: string };
  publicDescription?: { summary?: string };
  active?: boolean;
}

export interface GuestyReservation {
  _id: string;
  listingId: string;
  status?: string;
  checkIn?: string;
  checkOut?: string;
  guestsCount?: number;
  guest?: { fullName?: string; firstName?: string; lastName?: string };
}

export function mapearListing(l: GuestyListing) {
  return {
    guesty_listing_id: l._id,
    nombre: (l.nickname || l.title || l._id).trim(),
    capacidad_huespedes: Number(l.accommodates) || 0,
    torre: l.address?.building || undefined,
    descripcion: l.title || l.publicDescription?.summary?.slice(0, 300) || undefined,
  };
}

const CANCELADAS = new Set(["canceled", "cancelled", "declined", "expired", "closed"]);

/** Reservación de Guesty -> campos de estancias_huesped. Checkout/checkin real = programado hasta que haya captura manual. */
export function mapearReservacion(r: GuestyReservation): Partial<EstanciaHuesped> {
  const nombre = r.guest?.fullName || [r.guest?.firstName, r.guest?.lastName].filter(Boolean).join(" ") || undefined;
  const status = CANCELADAS.has((r.status || "").toLowerCase()) ? "cancelada" : "confirmada";
  return {
    guesty_reservation_id: r._id,
    huesped_nombre: nombre,
    huespedes: r.guestsCount,
    status,
    checkin_programado: r.checkIn ? new Date(r.checkIn).toISOString() : undefined,
    checkout_programado: r.checkOut ? new Date(r.checkOut).toISOString() : undefined,
  };
}

/** Empata listings sin mapear con unidades por nombre normalizado. */
export function normalizarNombre(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
