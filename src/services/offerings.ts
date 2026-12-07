import { collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type {
  FundCategory,
  Offering,
  OfferingEntryType,
  PaymentMode,
  PendingChange,
} from '../types';
import { computeChangedFields } from '../utils/helpers';

export interface OfferingFormInput {
  date: string;
  entry_type: OfferingEntryType;
  fund_category: FundCategory;
  custom_fund_name: string;
  amount: number;
  payment_mode: PaymentMode;
  notes: string;
}

export async function saveOfferingDirect(params: {
  churchId: string;
  input: OfferingFormInput;
  enteredByUid: string;
  enteredByName: string;
  existingId?: string;
}): Promise<Offering> {
  const now = new Date().toISOString();
  const ref = params.existingId
    ? doc(db, 'churches', params.churchId, 'offerings', params.existingId)
    : doc(collection(db, 'churches', params.churchId, 'offerings'));

  const payload: Offering = {
    id: ref.id,
    date: params.input.date,
    entry_type: params.input.entry_type,
    fund_category: params.input.fund_category,
    custom_fund_name:
      params.input.fund_category === 'Custom' ? params.input.custom_fund_name.trim() : '',
    amount: Math.max(0, Number(params.input.amount) || 0),
    payment_mode: params.input.payment_mode,
    notes: params.input.notes.trim(),
    entered_by_uid: params.enteredByUid,
    entered_by_name: params.enteredByName,
    status: 'Confirmed',
    created_at: now,
  };

  if (params.existingId) {
    await updateDoc(ref, {
      date: payload.date,
      entry_type: payload.entry_type,
      fund_category: payload.fund_category,
      custom_fund_name: payload.custom_fund_name,
      amount: payload.amount,
      payment_mode: payload.payment_mode,
      notes: payload.notes,
    });
  } else {
    await setDoc(ref, payload);
  }
  return payload;
}

export async function deleteOfferingDirect(churchId: string, offeringId: string): Promise<void> {
  await deleteDoc(doc(db, 'churches', churchId, 'offerings', offeringId));
}

export async function proposeOfferingChange(params: {
  churchId: string;
  churchName: string;
  actionType: 'create' | 'update' | 'delete';
  existingOffering: Offering | null;
  input: OfferingFormInput;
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
          date: params.input.date,
          entry_type: params.input.entry_type,
          fund_category: params.input.fund_category,
          custom_fund_name:
            params.input.fund_category === 'Custom'
              ? params.input.custom_fund_name.trim()
              : '',
          amount: Math.max(0, Number(params.input.amount) || 0),
          payment_mode: params.input.payment_mode,
          notes: params.input.notes.trim(),
          status: 'Confirmed',
        };

  const beforeData = params.existingOffering
    ? ({ ...params.existingOffering } as unknown as Record<string, unknown>)
    : null;

  const changedFields =
    params.actionType === 'delete'
      ? ['record_deleted']
      : computeChangedFields(beforeData, afterData);

  const change: PendingChange = {
    id: ref.id,
    church_id: params.churchId,
    church_name: params.churchName,
    target_collection: 'offerings',
    target_doc_id: params.existingOffering?.id ?? null,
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
