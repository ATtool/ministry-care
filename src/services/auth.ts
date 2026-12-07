import {
  User,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import type { LanguageCode, ThemeMode, UserProfile } from '../types';

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      code === 'auth/unauthorized-domain'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function resolveGoogleRedirect(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  const now = new Date().toISOString();

  if (snap.exists()) {
    const data = snap.data() as UserProfile;
    const emailLower = (user.email || data.email || '').toLowerCase();
    const displayName = user.displayName || data.display_name || emailLower.split('@')[0] || 'Pastor';
    if (data.email !== emailLower || data.display_name !== displayName) {
      await updateDoc(ref, {
        email: emailLower,
        display_name: displayName,
        updated_at: now,
      });
    }
    return {
      ...data,
      email: emailLower,
      display_name: displayName,
    };
  }

  let savedTheme: ThemeMode = 'dark';
  let savedLang: LanguageCode = 'en';
  try {
    if (localStorage.getItem('theme') === 'light') savedTheme = 'light';
    if (localStorage.getItem('mc_language') === 'ta') savedLang = 'ta';
  } catch {
    // ignore storage errors
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: (user.email || '').toLowerCase(),
    display_name: user.displayName || (user.email ? user.email.split('@')[0] : 'Pastor'),
    language: savedLang,
    theme: savedTheme,
    privacy_hide_amounts: false,
    created_at: now,
    updated_at: now,
  };

  await setDoc(ref, profile);
  return profile;
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfile, 'language' | 'theme' | 'privacy_hide_amounts' | 'display_name'>>
): Promise<void> {
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, {
    ...updates,
    updated_at: new Date().toISOString(),
  });
}
