import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDj06OOcgwug6XRX6t8PkwirVUGyXhHZc4",
  authDomain: "tray-telor-cung.firebaseapp.com",
  projectId: "tray-telor-cung",
  storageBucket: "tray-telor-cung.firebasestorage.app",
  messagingSenderId: "751138669094",
  appId: "1:751138669094:web:c420119c73eb2182bddce7",
  measurementId: "G-KP3WKEGSMV"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
