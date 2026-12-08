import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  Church,
  ChurchSummaryCache,
  WorshipSchedule,
} from '../types';

export interface ChurchFormInput {
  name: string;
  address: string;
  maps_link: string;
  photo_url?: string;
  main_worship: WorshipSchedule;
  other_worships: WorshipSchedule[];
}

export const EMPTY_SUMMARY_CACHE: ChurchSummaryCache = {
  regular_count: 0,
  last_main_attendance: 0,
  last_main_absent_count: 0,
  yellow_alerts: 0,
  red_alerts: 0,
  overdue_visits: 0,
  due_soon_visits: 0,
  pending_approvals_count: 0,
};

export async function createChurch(
  input: ChurchFormInput,
  ownerUid: string,
  ownerEmail: string,
  ownerName: string
): Promise<Church> {
  const ref = doc(collection(db, 'churches'));
  const now = new Date().toISOString();
  const church: Church = {
    id: ref.id,
    name: input.name.trim(),
    address: input.address.trim(),
    maps_link: input.maps_link.trim(),
    photo_url: input.photo_url ?? '',
    main_worship: {
      id: 'main',
      name: input.main_worship.name.trim() || 'Main Worship',
      day: input.main_worship.day,
      time: input.main_worship.time,
    },
    other_worships: input.other_worships.map((w) => ({
      id: w.id || crypto.randomUUID(),
      name: w.name.trim(),
      day: w.day,
      time: w.time,
    })),
    owner_uid: ownerUid,
    owner_email: ownerEmail.toLowerCase(),
    owner_name: ownerName,
    manager_uids: [],
    currency_symbol: '₹',
    transfer_history: [],
    summary_cache: { ...EMPTY_SUMMARY_CACHE },
    pending_transfer_code: null,
    pending_transfer_to_email: null,
    created_at: now,
    updated_at: now,
  };

  await setDoc(ref, church);
  return church;
}

export async function updateChurch(churchId: string, input: ChurchFormInput): Promise<void> {
  const ref = doc(db, 'churches', churchId);
  await updateDoc(ref, {
    name: input.name.trim(),
    address: input.address.trim(),
    maps_link: input.maps_link.trim(),
    photo_url: input.photo_url ?? '',
    main_worship: {
      id: 'main',
      name: input.main_worship.name.trim() || 'Main Worship',
      day: input.main_worship.day,
      time: input.main_worship.time,
    },
    other_worships: input.other_worships.map((w) => ({
      id: w.id || crypto.randomUUID(),
      name: w.name.trim(),
      day: w.day,
      time: w.time,
    })),
    updated_at: new Date().toISOString(),
  });
}

export async function deleteChurchCascade(churchId: string): Promise<void> {
  const subcollections = [
    'members',
    'house_visits',
    'attendance_sessions',
    'managers',
    'pending_changes',
  ];

  for (const sub of subcollections) {
    const snap = await getDocs(collection(db, 'churches', churchId, sub));
    if (!snap.empty) {
      let batch = writeBatch(db);
      let count = 0;
      for (const d of snap.docs) {
        batch.delete(d.ref);
        count++;
        if (count >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }
      if (count > 0) await batch.commit();
    }
  }

  await deleteDoc(doc(db, 'churches', churchId));
}

export async function fetchUserChurches(uid: string): Promise<Church[]> {
  const ownedQ = query(collection(db, 'churches'), where('owner_uid', '==', uid));
  const managedQ = query(collection(db, 'churches'), where('manager_uids', 'array-contains', uid));

  const [ownedSnap, managedSnap] = await Promise.all([getDocs(ownedQ), getDocs(managedQ)]);
  const map = new Map<string, Church>();
  for (const d of ownedSnap.docs) {
    map.set(d.id, { ...(d.data() as Church), id: d.id });
  }
  for (const d of managedSnap.docs) {
    if (!map.has(d.id)) {
      map.set(d.id, { ...(d.data() as Church), id: d.id });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function updateChurchSummaryCache(
  churchId: string,
  summaryCache: ChurchSummaryCache
): Promise<void> {
  await updateDoc(doc(db, 'churches', churchId), {
    summary_cache: summaryCache,
    updated_at: new Date().toISOString(),
  });
}
