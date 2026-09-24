"use client";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";

let app: FirebaseApp | undefined;

function firebaseApp(): FirebaseApp {
  if (app) return app;
  app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      });
  return app;
}

// Desarrollo local con emuladores: NEXT_PUBLIC_USE_FIREBASE_EMULATORS=1
const EMU = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "1";
let _auth: Auth | undefined;
let _storage: FirebaseStorage | undefined;

export function auth(): Auth {
  if (_auth) return _auth;
  _auth = getAuth(firebaseApp());
  if (EMU) connectAuthEmulator(_auth, "http://127.0.0.1:9099", { disableWarnings: true });
  return _auth;
}

export function storage(): FirebaseStorage {
  if (_storage) return _storage;
  _storage = getStorage(firebaseApp());
  if (EMU) connectStorageEmulator(_storage, "127.0.0.1", 9199);
  return _storage;
}
