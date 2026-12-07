import { collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { AttendanceCategory, Member, PendingChange } from '../types';
import { computeChangedFields } from '../utils/helpers';

export interface MemberFormInput {
  name: string;
  family_head: string;
  phone: string;
  whatsapp: string;
  address: string;
  village: string;
  birth_date: string;
  anniversary_date: string;
  baptism_date: string;
  blood_group: string;
  attendance_category: AttendanceCategory;
  last_visit_date: string;
  notes: string;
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

  const payload: Member = {
    id: ref.id,
    name: input.name.trim(),
    family_head: input.family_head.trim(),
    phone: input.phone.trim(),
    whatsapp: input.whatsapp.trim(),
    address: input.address.trim(),
    village: input.village.trim(),
    birth_date: input.birth_date,
    anniversary_date: input.anniversary_date,
    baptism_date: input.baptism_date,
    blood_group: input.blood_group.trim(),
    attendance_category: input.attendance_category,
    last_visit_date: input.last_visit_date,
    notes: input.notes.trim(),
    created_at: now,
    updated_at: now,
  };

  if (existingId) {
    const { created_at: _c, ...updateFields } = payload;
    await updateDoc(ref, updateFields);
  } else {
    await setDoc(ref, payload);
  }
  return payload;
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
      : {
          name: params.proposedInput.name.trim(),
          family_head: params.proposedInput.family_head.trim(),
          phone: params.proposedInput.phone.trim(),
          whatsapp: params.proposedInput.whatsapp.trim(),
          address: params.proposedInput.address.trim(),
          village: params.proposedInput.village.trim(),
          birth_date: params.proposedInput.birth_date,
          anniversary_date: params.proposedInput.anniversary_date,
          baptism_date: params.proposedInput.baptism_date,
          blood_group: params.proposedInput.blood_group.trim(),
          attendance_category: params.proposedInput.attendance_category,
          last_visit_date: params.proposedInput.last_visit_date,
          notes: params.proposedInput.notes.trim(),
        };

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
