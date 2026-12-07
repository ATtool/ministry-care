import { collection, doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { AttendanceSession, AttendanceStatus, PendingChange } from '../types';
import { computeChangedFields } from '../utils/helpers';

export interface AttendanceSessionInput {
  date: string;
  worship_id: string;
  worship_name: string;
  is_main_worship: boolean;
  adults_count: number;
  children_count: number;
  visitors_count: number;
  visitor_notes: string;
  member_statuses: Record<string, AttendanceStatus>;
}

export function getAttendanceDocId(date: string, worshipId: string): string {
  return `${date}_${worshipId}`;
}

export async function saveAttendanceDirect(params: {
  churchId: string;
  input: AttendanceSessionInput;
  loggedByUid: string;
  loggedByName: string;
}): Promise<AttendanceSession> {
  const docId = getAttendanceDocId(params.input.date, params.input.worship_id);
  const ref = doc(db, 'churches', params.churchId, 'attendance_sessions', docId);
  const total =
    Math.max(0, params.input.adults_count) +
    Math.max(0, params.input.children_count) +
    Math.max(0, params.input.visitors_count);

  const session: AttendanceSession = {
    id: docId,
    date: params.input.date,
    worship_id: params.input.worship_id,
    worship_name: params.input.worship_name,
    is_main_worship: params.input.is_main_worship,
    adults_count: Math.max(0, params.input.adults_count),
    children_count: Math.max(0, params.input.children_count),
    visitors_count: Math.max(0, params.input.visitors_count),
    total_headcount: total,
    visitor_notes: params.input.visitor_notes.trim(),
    member_statuses: params.input.member_statuses,
    logged_by_uid: params.loggedByUid,
    logged_by_name: params.loggedByName,
    updated_at: new Date().toISOString(),
  };

  await setDoc(ref, session);
  return session;
}

export async function proposeAttendanceChange(params: {
  churchId: string;
  churchName: string;
  existingSession: AttendanceSession | null;
  input: AttendanceSessionInput;
  submittedByUid: string;
  submittedByName: string;
  submittedByRole: string;
  managerNote: string;
}): Promise<PendingChange> {
  const ref = doc(collection(db, 'churches', params.churchId, 'pending_changes'));
  const docId = getAttendanceDocId(params.input.date, params.input.worship_id);
  const total =
    Math.max(0, params.input.adults_count) +
    Math.max(0, params.input.children_count) +
    Math.max(0, params.input.visitors_count);

  const afterData: Record<string, unknown> = {
    date: params.input.date,
    worship_id: params.input.worship_id,
    worship_name: params.input.worship_name,
    is_main_worship: params.input.is_main_worship,
    adults_count: Math.max(0, params.input.adults_count),
    children_count: Math.max(0, params.input.children_count),
    visitors_count: Math.max(0, params.input.visitors_count),
    total_headcount: total,
    visitor_notes: params.input.visitor_notes.trim(),
    member_statuses: params.input.member_statuses,
  };

  const beforeData = params.existingSession
    ? ({ ...params.existingSession } as unknown as Record<string, unknown>)
    : null;

  const change: PendingChange = {
    id: ref.id,
    church_id: params.churchId,
    church_name: params.churchName,
    target_collection: 'attendance_sessions',
    target_doc_id: docId,
    action_type: params.existingSession ? 'update' : 'create',
    before_data: beforeData,
    after_data: afterData,
    changed_fields: computeChangedFields(beforeData, afterData),
    submitted_by_uid: params.submittedByUid,
    submitted_by_name: params.submittedByName,
    submitted_by_role: params.submittedByRole,
    manager_note: params.managerNote.trim(),
    status: 'pending',
    pastor_note: '',
    created_at: new Date().toISOString(),
    reviewed_at: null,
  };

  await setDoc(ref, change);
  return change;
}
