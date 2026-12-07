import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  onSnapshotsInSync,
  query,
  where,
} from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { auth, db } from '../services/firebase';
import {
  ensureUserProfile,
  resolveGoogleRedirect,
  signInWithGoogle,
  signOutUser,
  updateUserPreferences,
} from '../services/auth';
import { fetchPendingInvitesForEmail } from '../services/managers';
import { fetchPendingIncomingTransfers } from '../services/transfers';
import type {
  AttendanceSession,
  Church,
  ChurchDataBundle,
  ChurchManager,
  ChurchTransfer,
  HouseVisit,
  LanguageCode,
  ManagerInvite,
  ManagerPermissions,
  Member,
  Offering,
  PendingChange,
  ThemeMode,
  UserProfile,
} from '../types';
import { OWNER_PERMISSIONS } from '../utils/helpers';

export type SyncStatus = 'synced' | 'offline' | 'syncing';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  churchesLoading: boolean;
  churches: Church[];
  bundles: ChurchDataBundle[];
  selectedChurchId: string;
  setSelectedChurchId: (id: string) => void;
  activeBundle: ChurchDataBundle | null;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => Promise<void>;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  hideAmounts: boolean;
  setHideAmounts: (hide: boolean) => Promise<void>;
  syncStatus: SyncStatus;
  pendingInvites: ManagerInvite[];
  pendingIncomingTransfers: ChurchTransfer[];
  refreshIncomingInvites: () => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const EMPTY_PERMS: ManagerPermissions = {
  can_view_members: false,
  can_propose_member_edits: false,
  can_submit_attendance: false,
  can_submit_offerings: false,
  can_view_offerings: false,
  can_view_visits: false,
  direct_submit_routine_attendance: false,
  direct_submit_routine_offerings: false,
};

function applyThemeToDOM(theme: ThemeMode) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // ignore
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0B1120' : '#F8FAFC');
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { i18n } = useTranslation();

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      return localStorage.getItem('mc_language') === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });
  const [hideAmounts, setHideAmountsState] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [hasPendingWrites, setHasPendingWrites] = useState(false);

  const [ownedChurches, setOwnedChurches] = useState<Church[]>([]);
  const [managedChurches, setManagedChurches] = useState<Church[]>([]);
  const [churchesLoading, setChurchesLoading] = useState(true);

  const [bundleMap, setBundleMap] = useState<Record<string, ChurchDataBundle>>({});
  const [selectedChurchId, setSelectedChurchIdState] = useState<string>(() => {
    try {
      return localStorage.getItem('mc_selected_church') || 'all';
    } catch {
      return 'all';
    }
  });

  const [pendingInvites, setPendingInvites] = useState<ManagerInvite[]>([]);
  const [pendingIncomingTransfers, setPendingIncomingTransfers] = useState<ChurchTransfer[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Online/offline listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubSync = onSnapshotsInSync(db, () => {
      setHasPendingWrites(false);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubSync();
    };
  }, []);

  // Apply initial DOM theme
  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  const refreshIncomingInvites = useCallback(async () => {
    const email = firebaseUser?.email;
    if (!email) {
      setPendingInvites([]);
      setPendingIncomingTransfers([]);
      return;
    }
    try {
      const [invites, transfers] = await Promise.all([
        fetchPendingInvitesForEmail(email),
        fetchPendingIncomingTransfers(email),
      ]);
      setPendingInvites(invites);
      setPendingIncomingTransfers(transfers);
    } catch {
      // Offline or unauthenticated
    }
  }, [firebaseUser?.email]);

  // Auth listener + redirect resolution
  useEffect(() => {
    resolveGoogleRedirect().catch(() => {});
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const prof = await ensureUserProfile(user);
          setProfile(prof);
          setThemeState(prof.theme || 'dark');
          applyThemeToDOM(prof.theme || 'dark');
          setLanguageState(prof.language || 'en');
          i18n.changeLanguage(prof.language || 'en');
          try {
            localStorage.setItem('mc_language', prof.language || 'en');
          } catch {
            // ignore
          }
          setHideAmountsState(Boolean(prof.privacy_hide_amounts));
        } catch {
          // Offline fallback
        }
      } else {
        setProfile(null);
        setOwnedChurches([]);
        setManagedChurches([]);
        setBundleMap({});
        setPendingInvites([]);
        setPendingIncomingTransfers([]);
        setChurchesLoading(false);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [i18n]);

  useEffect(() => {
    if (firebaseUser?.email) {
      refreshIncomingInvites();
    }
  }, [firebaseUser?.email, refreshIncomingInvites]);

  // Subscribe to owned & managed churches
  useEffect(() => {
    if (!firebaseUser) return;
    setChurchesLoading(true);
    let ownedReady = false;
    let managedReady = false;

    const checkReady = () => {
      if (ownedReady && managedReady) setChurchesLoading(false);
    };

    const ownedQ = query(
      collection(db, 'churches'),
      where('owner_uid', '==', firebaseUser.uid)
    );
    const managedQ = query(
      collection(db, 'churches'),
      where('manager_uids', 'array-contains', firebaseUser.uid)
    );

    const unsubOwned = onSnapshot(
      ownedQ,
      (snap) => {
        setOwnedChurches(
          snap.docs.map((d) => ({ ...(d.data() as Church), id: d.id }))
        );
        if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
        ownedReady = true;
        checkReady();
      },
      () => {
        ownedReady = true;
        checkReady();
      }
    );

    const unsubManaged = onSnapshot(
      managedQ,
      (snap) => {
        setManagedChurches(
          snap.docs.map((d) => ({ ...(d.data() as Church), id: d.id }))
        );
        if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
        managedReady = true;
        checkReady();
      },
      () => {
        managedReady = true;
        checkReady();
      }
    );

    return () => {
      unsubOwned();
      unsubManaged();
    };
  }, [firebaseUser]);

  const churches = useMemo(() => {
    const map = new Map<string, Church>();
    for (const c of ownedChurches) map.set(c.id, c);
    for (const c of managedChurches) if (!map.has(c.id)) map.set(c.id, c);
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [ownedChurches, managedChurches]);

  // Keep selectedChurchId valid
  useEffect(() => {
    if (churches.length === 0) return;
    if (churches.length === 1) {
      setSelectedChurchIdState(churches[0].id);
      return;
    }
    if (
      selectedChurchId !== 'all' &&
      !churches.some((c) => c.id === selectedChurchId)
    ) {
      setSelectedChurchIdState('all');
    }
  }, [churches, selectedChurchId]);

  const setSelectedChurchId = useCallback((id: string) => {
    setSelectedChurchIdState(id);
    try {
      localStorage.setItem('mc_selected_church', id);
    } catch {
      // ignore
    }
  }, []);

  // Subcollection subscriptions per church
  const activeChurchSubsRef = useRef<Record<string, () => void>>({});

  useEffect(() => {
    if (!firebaseUser) return;

    const currentIds = new Set(churches.map((c) => c.id));
    // Clean up removed churches
    for (const existingId of Object.keys(activeChurchSubsRef.current)) {
      if (!currentIds.has(existingId)) {
        activeChurchSubsRef.current[existingId]();
        delete activeChurchSubsRef.current[existingId];
        setBundleMap((prev) => {
          const next = { ...prev };
          delete next[existingId];
          return next;
        });
      }
    }

    // Update church metadata in existing bundles
    setBundleMap((prev) => {
      const next = { ...prev };
      for (const ch of churches) {
        if (next[ch.id]) {
          next[ch.id] = { ...next[ch.id], church: ch };
        }
      }
      return next;
    });

    // Subscribe to newly added churches
    for (const ch of churches) {
      if (activeChurchSubsRef.current[ch.id]) continue;

      const isOwner = ch.owner_uid === firebaseUser.uid;
      const unsubs: (() => void)[] = [];
      let subUnsubs: (() => void)[] = [];

      const updateBundle = (patch: Partial<ChurchDataBundle>) => {
        setBundleMap((prev) => {
          const current: ChurchDataBundle = prev[ch.id] || {
            church: ch,
            members: [],
            visits: [],
            sessions: [],
            offerings: [],
            managers: [],
            pendingChanges: [],
            myRole: isOwner ? 'Owner' : 'Custom',
            myPermissions: isOwner ? OWNER_PERMISSIONS : EMPTY_PERMS,
          };
          return {
            ...prev,
            [ch.id]: { ...current, ...patch },
          };
        });
      };

      const subscribeScopedCollections = (perms: ManagerPermissions, ownerMode: boolean) => {
        subUnsubs.forEach((u) => u());
        subUnsubs = [];

        if (
          ownerMode ||
          perms.can_view_members ||
          perms.can_submit_attendance ||
          perms.can_view_visits
        ) {
          subUnsubs.push(
            onSnapshot(
              collection(db, 'churches', ch.id, 'members'),
              (snap) => {
                if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
                const members = snap.docs
                  .map((d) => ({ ...(d.data() as Member), id: d.id }))
                  .sort((a, b) => a.name.localeCompare(b.name));
                updateBundle({ members });
              },
              () => {}
            )
          );
        }

        if (ownerMode || perms.can_view_visits) {
          subUnsubs.push(
            onSnapshot(
              collection(db, 'churches', ch.id, 'house_visits'),
              (snap) => {
                if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
                const visits = snap.docs
                  .map((d) => ({ ...(d.data() as HouseVisit), id: d.id }))
                  .sort((a, b) => b.visit_date.localeCompare(a.visit_date));
                updateBundle({ visits });
              },
              () => {}
            )
          );
        }

        if (ownerMode || perms.can_submit_attendance || perms.can_view_members) {
          subUnsubs.push(
            onSnapshot(
              collection(db, 'churches', ch.id, 'attendance_sessions'),
              (snap) => {
                if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
                const sessions = snap.docs
                  .map((d) => ({ ...(d.data() as AttendanceSession), id: d.id }))
                  .sort((a, b) => b.date.localeCompare(a.date));
                updateBundle({ sessions });
              },
              () => {}
            )
          );
        }

        if (ownerMode || perms.can_view_offerings || perms.can_submit_offerings) {
          subUnsubs.push(
            onSnapshot(
              collection(db, 'churches', ch.id, 'offerings'),
              (snap) => {
                if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
                const offerings = snap.docs
                  .map((d) => ({ ...(d.data() as Offering), id: d.id }))
                  .sort((a, b) => b.date.localeCompare(a.date));
                updateBundle({ offerings });
              },
              () => {}
            )
          );
        }

        const pendingQ = ownerMode
          ? collection(db, 'churches', ch.id, 'pending_changes')
          : query(
              collection(db, 'churches', ch.id, 'pending_changes'),
              where('submitted_by_uid', '==', firebaseUser.uid)
            );

        subUnsubs.push(
          onSnapshot(
            pendingQ,
            (snap) => {
              if (snap.metadata.hasPendingWrites) setHasPendingWrites(true);
              const pendingChanges = snap.docs
                .map((d) => ({
                  ...(d.data() as PendingChange),
                  id: d.id,
                  church_id: ch.id,
                  church_name: ch.name,
                }))
                .sort((a, b) => b.created_at.localeCompare(a.created_at));
              updateBundle({ pendingChanges });
            },
            () => {}
          )
        );
      };

      if (isOwner) {
        updateBundle({ myRole: 'Owner', myPermissions: OWNER_PERMISSIONS });
        unsubs.push(
          onSnapshot(
            collection(db, 'churches', ch.id, 'managers'),
            (snap) => {
              const managers = snap.docs.map((d) => ({
                ...(d.data() as ChurchManager),
                uid: d.id,
              }));
              updateBundle({ managers });
            },
            () => {}
          )
        );
        subscribeScopedCollections(OWNER_PERMISSIONS, true);
      } else {
        unsubs.push(
          onSnapshot(
            doc(db, 'churches', ch.id, 'managers', firebaseUser.uid),
            (snap) => {
              if (!snap.exists()) return;
              const mgr = snap.data() as ChurchManager;
              if (mgr.status !== 'active') return;
              updateBundle({
                myRole: mgr.role,
                myPermissions: mgr.permissions,
                managers: [mgr],
              });
              subscribeScopedCollections(mgr.permissions, false);
            },
            () => {}
          )
        );
      }

      activeChurchSubsRef.current[ch.id] = () => {
        unsubs.forEach((u) => u());
        subUnsubs.forEach((u) => u());
      };
    }
  }, [churches, firebaseUser]);

  // Cleanup all subscriptions on unmount
  useEffect(() => {
    return () => {
      Object.values(activeChurchSubsRef.current).forEach((u) => u());
      activeChurchSubsRef.current = {};
    };
  }, []);

  const bundles = useMemo(() => {
    return churches.map(
      (ch) =>
        bundleMap[ch.id] || {
          church: ch,
          members: [],
          visits: [],
          sessions: [],
          offerings: [],
          managers: [],
          pendingChanges: [],
          myRole:
            firebaseUser && ch.owner_uid === firebaseUser.uid ? 'Owner' : 'Custom',
          myPermissions:
            firebaseUser && ch.owner_uid === firebaseUser.uid
              ? OWNER_PERMISSIONS
              : EMPTY_PERMS,
        }
    );
  }, [churches, bundleMap, firebaseUser]);

  const activeBundle = useMemo(() => {
    if (selectedChurchId === 'all') return null;
    return bundles.find((b) => b.church.id === selectedChurchId) || null;
  }, [bundles, selectedChurchId]);

  const setTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      setThemeState(nextTheme);
      applyThemeToDOM(nextTheme);
      if (firebaseUser) {
        try {
          await updateUserPreferences(firebaseUser.uid, { theme: nextTheme });
        } catch {
          // persisted offline via Firestore or localStorage
        }
      }
    },
    [firebaseUser]
  );

  const setLanguage = useCallback(
    async (nextLang: LanguageCode) => {
      setLanguageState(nextLang);
      await i18n.changeLanguage(nextLang);
      try {
        localStorage.setItem('mc_language', nextLang);
      } catch {
        // ignore
      }
      if (firebaseUser) {
        try {
          await updateUserPreferences(firebaseUser.uid, { language: nextLang });
        } catch {
          // ignore
        }
      }
    },
    [firebaseUser, i18n]
  );

  const setHideAmounts = useCallback(
    async (hide: boolean) => {
      setHideAmountsState(hide);
      if (firebaseUser) {
        try {
          await updateUserPreferences(firebaseUser.uid, {
            privacy_hide_amounts: hide,
          });
        } catch {
          // ignore
        }
      }
    },
    [firebaseUser]
  );

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signOut = useCallback(async () => {
    Object.values(activeChurchSubsRef.current).forEach((u) => u());
    activeChurchSubsRef.current = {};
    await signOutUser();
  }, []);

  const syncStatus: SyncStatus = !isOnline
    ? 'offline'
    : hasPendingWrites
      ? 'syncing'
      : 'synced';

  const value: AppContextValue = {
    firebaseUser,
    profile,
    authLoading,
    churchesLoading,
    churches,
    bundles,
    selectedChurchId,
    setSelectedChurchId,
    activeBundle,
    theme,
    setTheme,
    language,
    setLanguage,
    hideAmounts,
    setHideAmounts,
    syncStatus,
    pendingInvites,
    pendingIncomingTransfers,
    refreshIncomingInvites,
    signIn,
    signOut,
    toasts,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
