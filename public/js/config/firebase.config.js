import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const defaultConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'eventora-dev.firebaseapp.com',
  projectId: 'eventora-dev',
  storageBucket: 'eventora-dev.appspot.com',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:demo',
};

let localConfig = null;
let useEmulators = true;

try {
  const local = await import('./firebase.config.local.js');
  localConfig = local.firebaseConfig;
  useEmulators = local.useEmulators ?? true;
} catch {
  // Use defaults for emulator-only development
}

export const firebaseConfig = localConfig ?? defaultConfig;
export const USE_EMULATORS = useEmulators;

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (USE_EMULATORS && typeof window !== 'undefined') {
  const host = window.location.hostname;
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
}
