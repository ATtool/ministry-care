import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  ChurchManager,
  ManagerInvite,
  ManagerPermissions,
  ManagerRole,
} from '../types';
import { generateCode } from '../utils/helpers';

export async function createManagerInvite(params: {
  churchId: string;
  churchName: string;
  pastorUid: string;
  pastorName: string;
  invitedEmail: string;
  role: ManagerRole;
  permissions: ManagerPermissions;
}): Promise<ManagerInvite> {
  const code = generateCode(8);
  const invite: ManagerInvite = {
    invite_code: code,
    church_id: params.churchId,
    church_name: params.churchName,
    pastor_uid: params.pastorUid,
    pastor_name: params.pastorName,
    invited_email: params.invitedEmail.trim().toLowerCase(),
    role: params.role,
    permissions: params.permissions,
    status: 'pending',
    created_at: new Date().toISOString(),
  };

  await setDoc(doc(db, 'manager_invites', code), invite);
  return invite;
}

export async function fetchPendingInvitesForEmail(email: string): Promise<ManagerInvite[]> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];
  const q = query(
    collection(db, 'manager_invites'),
    where('invited_email', '==', normalized),
    where('status', '==', 'pending')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ManagerInvite);
}

export async function fetchChurchPendingInvites(churchId: string): Promise<ManagerInvite[]> {
  const q = query(
    collection(db, 'manager_invites'),
    where('church_id', '==', churchId),
    where('status', '==', 'pending')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ManagerInvite);
}

export async function revokeManagerInvite(inviteCode: string): Promise<void> {
  await updateDoc(doc(db, 'manager_invites', inviteCode), {
    status: 'revoked',
  });
}

export async function acceptManagerInvite(params: {
  inviteCode: string;
  userUid: string;
  userEmail: string;
  userName: string;
}): Promise<ManagerInvite> {
  const code = params.inviteCode.trim().toUpperCase();
  const inviteRef = doc(db, 'manager_invites', code);
  const inviteSnap = await getDoc(inviteRef);
  if (!inviteSnap.exists()) {
    throw new Error('Invite code not found.');
  }
  const invite = inviteSnap.data() as ManagerInvite;
  if (invite.status !== 'pending') {
    throw new Error('This invite is no longer active.');
  }
  if (invite.invited_email !== params.userEmail.trim().toLowerCase()) {
    throw new Error('This invite is addressed to a different Google email.');
  }

  const now = new Date().toISOString();
  const managerDoc: ChurchManager = {
    uid: params.userUid,
    email: params.userEmail.trim().toLowerCase(),
    display_name: params.userName,
    role: invite.role,
    permissions: invite.permissions,
    status: 'active',
    added_by_uid: invite.pastor_uid,
    added_at: now,
    invite_code: code,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'churches', invite.church_id, 'managers', params.userUid), managerDoc);
  batch.update(doc(db, 'churches', invite.church_id), {
    manager_uids: arrayUnion(params.userUid),
    last_invite_code: code,
    updated_at: now,
  });
  batch.update(inviteRef, { status: 'accepted' });
  await batch.commit();

  return invite;
}

export async function updateManagerRolePermissions(params: {
  churchId: string;
  managerUid: string;
  role: ManagerRole;
  permissions: ManagerPermissions;
}): Promise<void> {
  await updateDoc(doc(db, 'churches', params.churchId, 'managers', params.managerUid), {
    role: params.role,
    permissions: params.permissions,
  });
}

export async function removeChurchManager(churchId: string, managerUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'churches', churchId), {
    manager_uids: arrayRemove(managerUid),
    updated_at: new Date().toISOString(),
  });
  batch.update(doc(db, 'churches', churchId, 'managers', managerUid), {
    status: 'revoked',
  });
  await batch.commit();
}
