import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

let app: App | undefined;

/** Inicialización perezosa: el build de Vercel no necesita credenciales. */
function getApp(): App {
  if (app) return app;
  if (getApps().length) return (app = getApps()[0]);
  // Emuladores locales (desarrollo/pruebas): no requieren credenciales.
  if (process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_PROJECT_ID) {
    return (app = initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID, storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET }));
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Faltan FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY en variables de entorno.");
  }
  app = initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
  return app;
}

export const adminDb = () => getFirestore(getApp());
export const adminAuth = () => getAuth(getApp());
export const adminBucket = () => getStorage(getApp()).bucket();
