import { collection, deleteDoc, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { HouseVisit, PendingChange, VisitPurpose } from '../types';

export interface VisitFormInput {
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
}): Promise<HouseVisit> {
  const visitRef = doc(collection(db, 'churches', params.churchId, 'house_visits'));
  const memberRef = doc(db, 'churches', params.churchId, 'members', params.input.member_id);
  const now = new Date().toISOString();

  const visit: HouseVisit = {
    id: visitRef.id,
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

  const batch = writeBatch(db);
  batch.set(visitRef, visit);

  // Only advance member.last_visit_date if this visit is newer or none recorded
  if (
    !params.currentMemberLastVisit ||
    params.input.visit_date >= params.currentMemberLastVisit
  ) {
    batch.update(memberRef, {
      last_visit_date: params.input.visit_date,
      updated_at: now,
    });
  }

  await batch.commit();
  return visit;
}

export async function proposeHouseVisit(params: {
  churchId: string;
  churchName: string;
  input: VisitFormInput;
  submittedByUid: string;
  submittedByName: string;
  submittedByRole: string;
  managerNote: string;
}): Promise<PendingChange> {
  const ref = doc(collection(db, 'churches', params.churchId, 'pending_changes'));
  const now = new Date().toISOString();
  const afterData: Record<string, unknown> = {
    member_id: params.input.member_id,
    member_name: params.input.member_name,
    visit_date: params.input.visit_date,
    purpose: params.input.purpose,
    notes: params.input.notes.trim(),
    next_followup_date: params.input.next_followup_date,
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
    changed_fields: Object.keys(afterData),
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
