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
import {
  AUTO_TIME_ZONE,
  clampSpecialDaysWindow,
} from '../utils/helpers';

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
    const displayName =
      data.display_name || user.displayName || emailLower.split('@')[0] || 'Pastor';
    const googlePhotoUrl = user.photoURL || data.google_photo_url || '';
    const hasStoredPhoto = typeof data.photo_url === 'string';
    const photoUrl = hasStoredPhoto ? data.photo_url : googlePhotoUrl;

    const patch: Record<string, string> = {};
    if (data.email !== emailLower) patch.email = emailLower;
    if (data.display_name !== displayName) patch.display_name = displayName;
    if (!hasStoredPhoto && googlePhotoUrl) patch.photo_url = googlePhotoUrl;
    if (googlePhotoUrl && data.google_photo_url !== googlePhotoUrl) {
      patch.google_photo_url = googlePhotoUrl;
    }

    if (Object.keys(patch).length > 0) {
      await updateDoc(ref, {
        ...patch,
        updated_at: now,
      });
    }
    return {
      ...data,
      email: emailLower,
      display_name: displayName,
      photo_url: photoUrl,
      google_photo_url: googlePhotoUrl,
    };
  }

  let savedTheme: ThemeMode = 'dark';
  let savedLang: LanguageCode = 'en';
  let savedTimeZone = AUTO_TIME_ZONE;
  let savedSpecialDaysWindow = 7;
  try {
    if (localStorage.getItem('theme') === 'light') savedTheme = 'light';
    if (localStorage.getItem('mc_language') === 'ta') savedLang = 'ta';
    savedTimeZone = localStorage.getItem('mc_timezone') || AUTO_TIME_ZONE;
    savedSpecialDaysWindow = clampSpecialDaysWindow(
      localStorage.getItem('mc_special_days_window') ?? 7
    );
  } catch {
    // ignore storage errors
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: (user.email || '').toLowerCase(),
    display_name: user.displayName || (user.email ? user.email.split('@')[0] : 'Pastor'),
    photo_url: user.photoURL || '',
    google_photo_url: user.photoURL || '',
    language: savedLang,
    theme: savedTheme,
    timezone: savedTimeZone,
    special_days_window: savedSpecialDaysWindow,
    created_at: now,
    updated_at: now,
  };

  await setDoc(ref, profile);
  return profile;
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'language'
      | 'theme'
      | 'display_name'
      | 'photo_url'
      | 'google_photo_url'
      | 'timezone'
      | 'special_days_window'
    >
  >
): Promise<void> {
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, {
    ...updates,
    updated_at: new Date().toISOString(),
  });
}
