// Firebase Auth requiere email; los empleados entran con username.
// Se mapea a un email sintético que nunca recibe correo.
export const DOMINIO_USUARIOS = "usuarios.myplace-ops.local";

export function normalizarUsername(u: string): string {
  return u.trim().toLowerCase();
}

export function usernameValido(u: string): boolean {
  return /^[a-z0-9._-]{3,32}$/.test(normalizarUsername(u));
}

export function usernameAEmail(u: string): string {
  return `${normalizarUsername(u)}@${DOMINIO_USUARIOS}`;
}
