// Inicializa firebase-admin para scripts de línea de comandos (lee .env.local vía `node --env-file`).
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, FIRESTORE_EMULATOR_HOST } = process.env;
if (FIRESTORE_EMULATOR_HOST && FIREBASE_PROJECT_ID) {
  if (!getApps().length) initializeApp({ projectId: FIREBASE_PROJECT_ID });
} else if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
  console.error("Faltan FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY en .env.local");
  process.exit(1);
} else if (!getApps().length) {
  initializeApp({ credential: cert({ projectId: FIREBASE_PROJECT_ID, clientEmail: FIREBASE_CLIENT_EMAIL, privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n") }) });
}
export const db = getFirestore();
export const auth = getAuth();
