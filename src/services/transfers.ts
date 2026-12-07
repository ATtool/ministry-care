import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  AttendanceSession,
  Church,
  ChurchManager,
  ChurchTransfer,
  HouseVisit,
  Member,
  Offering,
  PastChurchArchive,
} from '../types';
import { generateCode } from '../utils/helpers';

export async function createChurchTransfer(params: {
  fromPastorUid: string;
  fromPastorEmail: string;
  fromPastorName: string;
  toPastorEmail: string;
  churches: Church[];
  keepManagers: boolean;
}): Promise<ChurchTransfer> {
  const code = generateCode(8);
  const toEmail = params.toPastorEmail.trim().toLowerCase();
  const now = new Date().toISOString();

  const transfer: ChurchTransfer = {
    transfer_code: code,
    from_pastor_uid: params.fromPastorUid,
    from_pastor_email: params.fromPastorEmail.toLowerCase(),
    from_pastor_name: params.fromPastorName,
    to_pastor_email: toEmail,
    church_ids: params.churches.map((c) => c.id),
    church_names: params.churches.map((c) => c.name),
    keep_managers: params.keepManagers,
    status: 'pending',
    created_at: now,
    completed_at: null,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'church_transfers', code), transfer);
  for (const ch of params.churches) {
    batch.update(doc(db, 'churches', ch.id), {
      pending_transfer_code: code,
      pending_transfer_to_email: toEmail,
      updated_at: now,
    });
  }
  await batch.commit();
  return transfer;
}

export async function cancelChurchTransfer(transfer: ChurchTransfer): Promise<void> {
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  batch.update(doc(db, 'church_transfers', transfer.transfer_code), {
    status: 'cancelled',
  });
  for (const chId of transfer.church_ids) {
    batch.update(doc(db, 'churches', chId), {
      pending_transfer_code: null,
      pending_transfer_to_email: null,
      updated_at: now,
    });
  }
  await batch.commit();
}

export async function fetchPendingOutgoingTransfers(uid: string): Promise<ChurchTransfer[]> {
  const q = query(
    collection(db, 'church_transfers'),
    where('from_pastor_uid', '==', uid),
    where('status', '==', 'pending')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ChurchTransfer);
}

export async function fetchPendingIncomingTransfers(email: string): Promise<ChurchTransfer[]> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];
  const q = query(
    collection(db, 'church_transfers'),
    where('to_pastor_email', '==', normalized),
    where('status', '==', 'pending')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ChurchTransfer);
}

export async function verifyTransferCode(
  code: string,
  userEmail: string
): Promise<ChurchTransfer> {
  const normalizedCode = code.trim().toUpperCase();
  const snap = await getDoc(doc(db, 'church_transfers', normalizedCode));
  if (!snap.exists()) {
    throw new Error('Transfer code not found.');
  }
  const transfer = snap.data() as ChurchTransfer;
  if (transfer.status !== 'pending') {
    throw new Error('This transfer code has already been used or cancelled.');
  }
  if (transfer.to_pastor_email !== userEmail.trim().toLowerCase()) {
    throw new Error('This transfer is addressed to a different Google account.');
  }
  return transfer;
}

export async function acceptAndImportTransfer(params: {
  transfer: ChurchTransfer;
  incomingUid: string;
  incomingEmail: string;
  incomingName: string;
}): Promise<void> {
  const { transfer, incomingUid, incomingEmail, incomingName } = params;
  const normalizedEmail = incomingEmail.trim().toLowerCase();
  const now = new Date().toISOString();

  // Read full church states and write frozen snapshots + update ownership
  const batch = writeBatch(db);

  for (const churchId of transfer.church_ids) {
    const churchRef = doc(db, 'churches', churchId);
    const churchSnap = await getDoc(churchRef);
    if (!churchSnap.exists()) continue;

    const church = { ...(churchSnap.data() as Church), id: churchSnap.id };

    const [membersSnap, visitsSnap, attendanceSnap, offeringsSnap, managersSnap] =
      await Promise.all([
        getDocs(collection(db, 'churches', churchId, 'members')),
        getDocs(collection(db, 'churches', churchId, 'house_visits')),
        getDocs(collection(db, 'churches', churchId, 'attendance_sessions')),
        getDocs(collection(db, 'churches', churchId, 'offerings')),
        getDocs(collection(db, 'churches', churchId, 'managers')),
      ]);

    const frozenMembers = membersSnap.docs.map((d) => d.data() as Member);
    const frozenVisits = visitsSnap.docs.map((d) => d.data() as HouseVisit);
    const frozenAttendance = attendanceSnap.docs.map((d) => d.data() as AttendanceSession);
    const frozenOfferings = offeringsSnap.docs.map((d) => d.data() as Offering);

    const archiveId = `${transfer.transfer_code}_${churchId}`;
    const archiveDoc: PastChurchArchive = {
      id: archiveId,
      transfer_code: transfer.transfer_code,
      original_church_id: churchId,
      church_name: church.name,
      address: church.address,
      maps_link: church.maps_link,
      main_worship: church.main_worship,
      other_worships: church.other_worships || [],
      transferred_to_email: normalizedEmail,
      transferred_at: now,
      frozen_summary: {
        ...church.summary_cache,
        total_members: frozenMembers.length,
        total_visits: frozenVisits.length,
        total_sessions: frozenAttendance.length,
      },
      frozen_members: frozenMembers,
      frozen_visits: frozenVisits,
      frozen_attendance: frozenAttendance,
      frozen_offerings: frozenOfferings,
    };

    batch.set(
      doc(db, 'users', transfer.from_pastor_uid, 'past_churches', archiveId),
      archiveDoc
    );

    const updatedHistory = [
      ...(church.transfer_history || []),
      {
        from_email: transfer.from_pastor_email,
        to_email: normalizedEmail,
        transferred_at: now,
      },
    ];

    const churchUpdate: Record<string, unknown> = {
      owner_uid: incomingUid,
      owner_email: normalizedEmail,
      owner_name: incomingName,
      transfer_history: updatedHistory,
      pending_transfer_code: null,
      pending_transfer_to_email: null,
      updated_at: now,
    };

    if (!transfer.keep_managers) {
      churchUpdate.manager_uids = [];
      for (const mDoc of managersSnap.docs) {
        const mData = mDoc.data() as ChurchManager;
        if (mData.status === 'active') {
          batch.update(mDoc.ref, { status: 'revoked' });
        }
      }
    }

    batch.update(churchRef, churchUpdate);
  }

  batch.update(doc(db, 'church_transfers', transfer.transfer_code), {
    status: 'completed',
    completed_at: now,
  });

  await batch.commit();
}

export async function fetchPastChurchArchives(uid: string): Promise<PastChurchArchive[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'past_churches'));
  return snap.docs
    .map((d) => ({ ...(d.data() as PastChurchArchive), id: d.id }))
    .sort((a, b) => b.transferred_at.localeCompare(a.transferred_at));
}
