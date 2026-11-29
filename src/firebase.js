// Firebase setup for ArogyaDrill AI Tutor.
// The Firebase config is read from Vite env vars so no project secrets live in the repo.
// See README.md for how to fill these in for your own Firebase project.
import { initializeApp } from "firebase/app";
import { getAI, GoogleAIBackend } from "firebase/ai";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
};

let app = null;
let ai = null;

export function initFirebase() {
  if (ai) return ai;
  if (!firebaseConfig.projectId) {
    throw new Error(
      "Firebase config is missing. Copy .env.example to .env and fill it in from your Firebase project settings."
    );
  }
  app = initializeApp(firebaseConfig);
  // Firebase AI Logic with the Gemini Developer API backend.
  ai = getAI(app, { backend: new GoogleAIBackend() });
  return ai;
}

export { firebaseConfig };
