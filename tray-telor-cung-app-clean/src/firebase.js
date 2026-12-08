import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';

export const CLOUD_CONFIG_KEY = 'tray_telor_cung_firebase_config_v1';
export const DOC_PATH = ['app_state', 'tray_telor_cung'];

const ENV_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export function readSavedCloudConfig() {
  if (ENV_CONFIG.apiKey && ENV_CONFIG.projectId) {
    return ENV_CONFIG;
  }
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveCloudConfig(cfg) {
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cfg));
}

export function clearCloudConfig() {
  localStorage.removeItem(CLOUD_CONFIG_KEY);
}

const activeConfig = readSavedCloudConfig();

export const isCloudConfigured = Boolean(activeConfig && activeConfig.apiKey && activeConfig.projectId);

let appInstance = null;
let authInstance = null;
let dbInstance = null;

if (isCloudConfigured) {
  appInstance = getApps().length ? getApp() : initializeApp(activeConfig);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance);
}

export const auth = authInstance;
export const db = dbInstance;
export {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  doc,
  onSnapshot,
  setDoc,
};
