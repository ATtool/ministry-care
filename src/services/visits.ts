import { collection, deleteDoc, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { HouseVisit, PendingChange, VisitPurpose } from '../types';

export interface VisitFormInput {
  family_id?: string;
  family_name?: string;
  member_id: string;
  member_name: string;
  visit_date: string;
  purpose: VisitPurpose;
  notes: string;
  next_followup_date: string;
}

export async function logHouseVisitDirect(params: {
  churchId: string;
  input: VisitFormInput;
  loggedByUid: string;
  loggedByName: string;
  currentMemberLastVisit?: string;
  householdMembers?: { id: string; last_visit_date?: string }[];
}): Promise<HouseVisit> {
  const visitRef = doc(collection(db, 'churches', params.churchId, 'house_visits'));
  const now = new Date().toISOString();

  const visit: HouseVisit = {
    id: visitRef.id,
    family_id: params.input.family_id?.trim() || undefined,
    family_name: params.input.family_name?.trim() || undefined,
    member_id: params.input.member_id,
    member_name: params.input.member_name,
    visit_date: params.input.visit_date,
    purpose: params.input.purpose,
    notes: params.input.notes.trim(),
    next_followup_date: params.input.next_followup_date,
    logged_by_uid: params.loggedByUid,
    logged_by_name: params.loggedByName,
    created_at: now,
  };

  const firestoreVisit: Record<string, unknown> = {
    ...visit,
    family_id: visit.family_id || null,
    family_name: visit.family_name || null,
  };

  const batch = writeBatch(db);
  batch.set(visitRef, firestoreVisit);

  const targets =
    params.householdMembers && params.householdMembers.length > 0
      ? params.householdMembers
      : [
          {
            id: params.input.member_id,
            last_visit_date: params.currentMemberLastVisit,
          },
        ];

  const seenIds = new Set<string>();
  for (const m of targets) {
    if (!m.id || seenIds.has(m.id)) continue;
    seenIds.add(m.id);
    if (!m.last_visit_date || params.input.visit_date >= m.last_visit_date) {
      batch.update(doc(db, 'churches', params.churchId, 'members', m.id), {
        last_visit_date: params.input.visit_date,
        updated_at: now,
      });
    }
  }

  await batch.commit();
  return visit;
}

export async function proposeHouseVisit(params: {
  churchId: string;
  churchName: string;
  input: VisitFormInput;
  familyMemberIds?: string[];
  submittedByUid: string;
  submittedByName: string;
  submittedByRole: string;
  managerNote: string;
}): Promise<PendingChange> {
  const ref = doc(collection(db, 'churches', params.churchId, 'pending_changes'));
  const now = new Date().toISOString();
  const afterData: Record<string, unknown> = {
    family_id: params.input.family_id?.trim() || null,
    family_name: params.input.family_name?.trim() || null,
    member_id: params.input.member_id,
    member_name: params.input.member_name,
    visit_date: params.input.visit_date,
    purpose: params.input.purpose,
    notes: params.input.notes.trim(),
    next_followup_date: params.input.next_followup_date,
    ...(params.familyMemberIds && params.familyMemberIds.length > 0
      ? { family_member_ids: params.familyMemberIds }
      : {}),
  };

  const change: PendingChange = {
    id: ref.id,
    church_id: params.churchId,
    church_name: params.churchName,
    target_collection: 'house_visits',
    target_doc_id: null,
    action_type: 'create',
    before_data: null,
    after_data: afterData,
    changed_fields: Object.keys(afterData).filter((k) => k !== 'family_member_ids'),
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

export async function deleteHouseVisitDirect(churchId: string, visitId: string): Promise<void> {
  await deleteDoc(doc(db, 'churches', churchId, 'house_visits', visitId));
}
