import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBxl0ZT0FMm2LjsqupB8iAj2S0iZ1l2mbo",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "trainup-v2.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "trainup-v2",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "trainup-v2.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "690866150783",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:690866150783:web:0008239c2f331943b88e4a",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

