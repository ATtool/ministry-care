import {
  collection,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  AttendanceCategory,
  BaptismStatus,
  FamilyRole,
  Gender,
  MaritalStatus,
  Member,
  PendingChange,
} from '../types';
import { computeChangedFields } from '../utils/helpers';

export interface MemberFormInput {
  family_id?: string;
  family_role?: FamilyRole;
  family_head: string;
  name: string;
  gender?: Gender;
  phone: string;
  whatsapp: string;
  address: string;
  village: string;
  maps_link?: string;
  birth_date: string;
  marital_status?: MaritalStatus;
  marriage_date?: string;
  anniversary_date: string;
  baptism_status?: BaptismStatus;
  baptism_date: string;
  blood_group: string;
  attendance_category: AttendanceCategory;
  last_visit_date: string;
  notes: string;
}

function normalizeMemberRecord(
  id: string,
  input: MemberFormInput,
  now: string,
  familyIdOverride?: string
): { member: Member; firestoreDoc: Record<string, unknown> } {
  const mapsLink = (input.maps_link ?? input.village ?? '').trim();
  const maritalStatus: MaritalStatus = input.marital_status || 'Single';
  const marriageDate =
    maritalStatus === 'Single'
      ? ''
      : (input.marriage_date || input.anniversary_date || '').trim();
  const anniversaryDate =
    maritalStatus === 'Married' ? marriageDate : '';
  const baptismStatus: BaptismStatus =
    input.baptism_status || (input.baptism_date ? 'Baptized' : 'Unbaptized');
  const baptismDate =
    baptismStatus === 'Baptized' ? (input.baptism_date || '').trim() : '';
  const familyId = (familyIdOverride ?? input.family_id ?? '').trim();

  const member: Member = {
    id,
    family_id: familyId || undefined,
    family_role: input.family_role || 'Head',
    family_head: input.family_head.trim() || input.name.trim(),
    name: input.name.trim(),
    gender: input.gender || 'Male',
    phone: input.phone.trim(),
    whatsapp: input.whatsapp.trim(),
    address: input.address.trim(),
    village: mapsLink,
    maps_link: mapsLink,
    birth_date: (input.birth_date || '').trim(),
    marital_status: maritalStatus,
    marriage_date: marriageDate,
    anniversary_date: anniversaryDate,
    baptism_status: baptismStatus,
    baptism_date: baptismDate,
    blood_group: (input.blood_group || '').trim(),
    attendance_category: input.attendance_category || 'Regular',
    last_visit_date: (input.last_visit_date || '').trim(),
    notes: (input.notes || '').trim(),
    created_at: now,
    updated_at: now,
  };

  // Firestore rules require baptism_date to be null or non-empty string if present
  const firestoreDoc: Record<string, unknown> = {
    ...member,
    family_id: familyId || null,
    baptism_date: baptismDate || null,
  };

  return { member, firestoreDoc };
}

export async function saveMemberDirect(
  churchId: string,
  input: MemberFormInput,
  existingId?: string
): Promise<Member> {
  const now = new Date().toISOString();
  const ref = existingId
    ? doc(db, 'churches', churchId, 'members', existingId)
    : doc(collection(db, 'churches', churchId, 'members'));

  const { member, firestoreDoc } = normalizeMemberRecord(ref.id, input, now);

  if (existingId) {
    const { created_at: _c, ...updateFields } = firestoreDoc;
    await updateDoc(ref, updateFields);
  } else {
    await setDoc(ref, firestoreDoc);
  }
  return member;
}

export async function saveFamilyDirect(
  churchId: string,
  membersInputs: MemberFormInput[],
  sharedFamilyId?: string
): Promise<Member[]> {
  if (membersInputs.length === 0) return [];
  const now = new Date().toISOString();
  const familyId =
    sharedFamilyId?.trim() ||
    membersInputs[0]?.family_id?.trim() ||
    crypto.randomUUID();

  const batch = writeBatch(db);
  const saved: Member[] = [];

  for (const input of membersInputs) {
    const ref = doc(collection(db, 'churches', churchId, 'members'));
    const { member, firestoreDoc } = normalizeMemberRecord(
      ref.id,
      input,
      now,
      familyId
    );
    batch.set(ref, firestoreDoc);
    saved.push(member);
  }

  await batch.commit();
  return saved;
}

export async function deleteMemberDirect(churchId: string, memberId: string): Promise<void> {
  await deleteDoc(doc(db, 'churches', churchId, 'members', memberId));
}

export async function proposeMemberChange(params: {
  churchId: string;
  churchName: string;
  actionType: 'create' | 'update' | 'delete';
  existingMember: Member | null;
  proposedInput: MemberFormInput;
  submittedByUid: string;
  submittedByName: string;
  submittedByRole: string;
  managerNote: string;
}): Promise<PendingChange> {
  const ref = doc(collection(db, 'churches', params.churchId, 'pending_changes'));
  const now = new Date().toISOString();

  const afterData: Record<string, unknown> =
    params.actionType === 'delete'
      ? {}
      : (() => {
          const { firestoreDoc } = normalizeMemberRecord(
            params.existingMember?.id || 'pending',
            params.proposedInput,
            now
          );
          const { id: _id, created_at: _c, updated_at: _u, ...rest } = firestoreDoc;
          return rest;
        })();

  const beforeData = params.existingMember
    ? ({ ...params.existingMember } as unknown as Record<string, unknown>)
    : null;

  const changedFields =
    params.actionType === 'delete'
      ? ['record_deleted']
      : computeChangedFields(beforeData, afterData);

  const change: PendingChange = {
    id: ref.id,
    church_id: params.churchId,
    church_name: params.churchName,
    target_collection: 'members',
    target_doc_id: params.existingMember?.id ?? null,
    action_type: params.actionType,
    before_data: beforeData,
    after_data: afterData,
    changed_fields: changedFields,
    submitted_by_uid: params.submittedByUid,
    submitted_by_name: params.submittedByName,
    submitted_by_role: params.submittedByRole,
    manager_note: params.managerNote.trim(),
    status: 'pending',
    pastor_note: '',
    created_at: now,
    reviewed_at: null,
  };

  await setDoc(ref, change);
  return change;
}

export async function proposeFamilyCreate(params: {
  churchId: string;
  churchName: string;
  membersInputs: MemberFormInput[];
  sharedFamilyId?: string;
  submittedByUid: string;
  submittedByName: string;
  submittedByRole: string;
  managerNote: string;
}): Promise<PendingChange[]> {
  if (params.membersInputs.length === 0) return [];
  const now = new Date().toISOString();
  const familyId =
    params.sharedFamilyId?.trim() ||
    params.membersInputs[0]?.family_id?.trim() ||
    crypto.randomUUID();

  const batch = writeBatch(db);
  const created: PendingChange[] = [];

  for (const input of params.membersInputs) {
    const ref = doc(collection(db, 'churches', params.churchId, 'pending_changes'));
    const { firestoreDoc } = normalizeMemberRecord('pending', input, now, familyId);
    const { id: _id, created_at: _c, updated_at: _u, ...afterData } = firestoreDoc;

    const change: PendingChange = {
      id: ref.id,
      church_id: params.churchId,
      church_name: params.churchName,
      target_collection: 'members',
      target_doc_id: null,
      action_type: 'create',
      before_data: null,
      after_data: afterData,
      changed_fields: computeChangedFields(null, afterData),
      submitted_by_uid: params.submittedByUid,
      submitted_by_name: params.submittedByName,
      submitted_by_role: params.submittedByRole,
      manager_note: params.managerNote.trim(),
      status: 'pending',
      pastor_note: '',
      created_at: now,
      reviewed_at: null,
    };
    batch.set(ref, change);
    created.push(change);
  }

  await batch.commit();
  return created;
}
