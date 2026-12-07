import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB4tJX-oVgxooi8xrcEyUPikNrrTO0vwq0',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'ministry-care-007.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'ministry-care-007',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'ministry-care-007.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '737186221024',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:737186221024:web:969b300c72050212e6b985',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-S02FMR5BW4',
};

export const app = initializeApp(firebaseConfig);
isSupported()
  .then((supported) => {
    if (supported) getAnalytics(app);
  })
  .catch(() => {});
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});
