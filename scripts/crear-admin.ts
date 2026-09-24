// Crea el PRIMER usuario Admin (después, el Admin da de alta a todos desde el panel).
// Uso: npm run crear-admin -- --username ian --nombre "Ian McCarthy" --password "Contraseña-segura-123"
import { auth, db } from "./_admin";
import { usernameAEmail, usernameValido, normalizarUsername } from "../src/lib/usernames";

const args = Object.fromEntries(
  process.argv.slice(2).reduce<string[][]>((acc, a, i, arr) => (a.startsWith("--") ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
const { username, nombre, password } = args as Record<string, string>;
if (!username || !nombre || !password || !usernameValido(username) || password.length < 8) {
  console.error('Uso: npm run crear-admin -- --username ian --nombre "Ian McCarthy" --password "mínimo-8-caracteres"');
  process.exit(1);
}

async function main() {
  const u = normalizarUsername(username);
  let uid: string;
  try {
    uid = (await auth.getUserByEmail(usernameAEmail(u))).uid;
    await auth.updateUser(uid, { password, disabled: false });
    console.log("El usuario ya existía: se actualizó la contraseña.");
  } catch {
    uid = (await auth.createUser({ email: usernameAEmail(u), password, displayName: nombre })).uid;
  }
  const props = (await db.collection("propiedades").get()).docs.map((d) => d.id);
  await db.collection("usuarios").doc(uid).set({ nombre, username: u, rol: "admin", propiedadesAsignadas: props, unidadesAsignadas: [], activo: true, tarifa_hora_mxn: 0, debe_cambiar_password: false });
  console.log(`✅ Admin listo. Entra con usuario "${u}".`);
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
