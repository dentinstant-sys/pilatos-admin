import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Config web de Firebase (proyecto pilatos-28). No es secreta: la protección real son las reglas de Firestore.
// Las variables NEXT_PUBLIC_FIREBASE_* de .env.local, si existen, tienen prioridad.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAvh6msANNC1vrC_k-z8NC7-c_oG-R8pCQ",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "pilatos-28.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "pilatos-28",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "pilatos-28.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "827023292136",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:827023292136:web:0f66758de64953b7adbb5d",
};

const app = getApps().length ? getApp() : initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Solo sirve para ocultar la interfaz; quien realmente protege los datos son las reglas de Firestore
export const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
