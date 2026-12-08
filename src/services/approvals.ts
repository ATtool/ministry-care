import { collection, doc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { PendingChange } from '../types';

export async function approvePendingChange(params: {
  churchId: string;
  change: PendingChange;
  pastorNote?: string;
}): Promise<void> {
  const { churchId, change, pastorNote = '' } = params;
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  const changeRef = doc(db, 'churches', churchId, 'pending_changes', change.id);

  const colName =
    change.target_collection === 'church_profile' ? null : change.target_collection;

  if (change.target_collection === 'church_profile') {
    batch.update(doc(db, 'churches', churchId), {
      ...change.after_data,
      updated_at: now,
    });
  } else if (colName) {
    if (change.action_type === 'delete') {
      if (change.target_doc_id) {
        batch.delete(doc(db, 'churches', churchId, colName, change.target_doc_id));
      }
    } else if (change.action_type === 'update' && change.target_doc_id) {
      const targetRef = doc(db, 'churches', churchId, colName, change.target_doc_id);
      const updateData: Record<string, unknown> = {
        ...change.after_data,
        id: change.target_doc_id,
        updated_at: now,
      };
      if (colName === 'members' && 'baptism_date' in updateData && !updateData.baptism_date) {
        updateData.baptism_date = null;
      }
      batch.set(targetRef, updateData, { merge: true });
    } else {
      // create
      const targetRef = change.target_doc_id
        ? doc(db, 'churches', churchId, colName, change.target_doc_id)
        : doc(collection(db, 'churches', churchId, colName));
      const { family_member_ids: rawFamilyMemberIds, ...cleanAfterData } = change.after_data;
      const newDoc: Record<string, unknown> = {
        ...cleanAfterData,
        id: targetRef.id,
        created_at: (change.after_data.created_at as string) || now,
        updated_at: now,
      };
      if (colName === 'members' && 'baptism_date' in newDoc && !newDoc.baptism_date) {
        newDoc.baptism_date = null;
      }
      if (colName === 'house_visits') {
        newDoc.logged_by_uid = change.submitted_by_uid;
        newDoc.logged_by_name = change.submitted_by_name;
        const memberId = change.after_data.member_id as string | undefined;
        const visitDate = change.after_data.visit_date as string | undefined;
        const familyMemberIds = Array.isArray(rawFamilyMemberIds)
          ? (rawFamilyMemberIds as string[])
          : [];
        const idsToUpdate = new Set<string>(
          familyMemberIds.length > 0 ? familyMemberIds : memberId ? [memberId] : []
        );
        if (visitDate) {
          for (const mid of idsToUpdate) {
            if (!mid) continue;
            batch.update(doc(db, 'churches', churchId, 'members', mid), {
              last_visit_date: visitDate,
              updated_at: now,
            });
          }
        }
      } else if (colName === 'attendance_sessions') {
        newDoc.logged_by_uid = change.submitted_by_uid;
        newDoc.logged_by_name = change.submitted_by_name;
      }
      batch.set(targetRef, newDoc);
    }
  }

  batch.update(changeRef, {
    status: 'approved',
    pastor_note: pastorNote.trim(),
    reviewed_at: now,
  });

  await batch.commit();
}

export async function denyPendingChange(params: {
  churchId: string;
  changeId: string;
  pastorNote?: string;
}): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'churches', params.churchId, 'pending_changes', params.changeId), {
    status: 'denied',
    pastor_note: (params.pastorNote || '').trim(),
    reviewed_at: new Date().toISOString(),
  });
  await batch.commit();
}
