export type LanguageCode = 'en' | 'ta';
export type ThemeMode = 'dark' | 'light';

export type DayOfWeek =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export interface UserProfile {
  uid: string;
  email: string;
  display_name: string;
  language: LanguageCode;
  theme: ThemeMode;
  privacy_hide_amounts: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorshipSchedule {
  id: string;
  name: string;
  day: DayOfWeek;
  time: string;
}

export interface TransferHistoryEntry {
  from_email: string;
  to_email: string;
  transferred_at: string;
}

export interface ChurchSummaryCache {
  regular_count: number;
  last_main_attendance: number;
  last_main_absent_count: number;
  yellow_alerts: number;
  red_alerts: number;
  overdue_visits: number;
  due_soon_visits: number;
  pending_approvals_count: number;
}

export interface Church {
  id: string;
  name: string;
  address: string;
  maps_link: string;
  main_worship: WorshipSchedule;
  other_worships: WorshipSchedule[];
  owner_uid: string;
  owner_email: string;
  owner_name: string;
  manager_uids: string[];
  currency_symbol: string;
  transfer_history: TransferHistoryEntry[];
  summary_cache: ChurchSummaryCache;
  pending_transfer_code?: string | null;
  pending_transfer_to_email?: string | null;
  last_invite_code?: string | null;
  created_at: string;
  updated_at: string;
}

export type ManagerRole = 'Elder' | 'Deacon' | 'Treasurer' | 'Clerk' | 'Custom';

export interface ManagerPermissions {
  can_view_members: boolean;
  can_propose_member_edits: boolean;
  can_submit_attendance: boolean;
  can_submit_offerings: boolean;
  can_view_offerings: boolean;
  can_view_visits: boolean;
  direct_submit_routine_attendance: boolean;
  direct_submit_routine_offerings: boolean;
}

export interface ChurchManager {
  uid: string;
  email: string;
  display_name: string;
  role: ManagerRole;
  permissions: ManagerPermissions;
  status: 'active' | 'revoked';
  added_by_uid: string;
  added_at: string;
  invite_code?: string;
}

export type AttendanceCategory = 'Regular' | 'Outstation' | 'Inactive';

export interface Member {
  id: string;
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
  created_at: string;
  updated_at: string;
}

export type VisitPurpose =
  | 'Regular Visit'
  | 'Sick / Hospital'
  | 'Special Prayer'
  | 'Counseling'
  | 'Celebration'
  | 'Absentee Follow-up';

export const VISIT_PURPOSES: VisitPurpose[] = [
  'Regular Visit',
  'Sick / Hospital',
  'Special Prayer',
  'Counseling',
  'Celebration',
  'Absentee Follow-up',
];

export interface HouseVisit {
  id: string;
  member_id: string;
  member_name: string;
  visit_date: string;
  purpose: VisitPurpose;
  notes: string;
  next_followup_date: string;
  logged_by_uid: string;
  logged_by_name: string;
  created_at: string;
}

export type AttendanceStatus = 'Present' | 'Absent';

export interface AttendanceSession {
  id: string;
  date: string;
  worship_id: string;
  worship_name: string;
  is_main_worship: boolean;
  adults_count: number;
  children_count: number;
  visitors_count: number;
  total_headcount: number;
  visitor_notes: string;
  member_statuses: Record<string, AttendanceStatus>;
  logged_by_uid: string;
  logged_by_name: string;
  updated_at: string;
}

export type OfferingEntryType = 'Weekly Offering' | 'Monthly Summary' | 'Special Offering';
export type FundCategory =
  | 'Tithe'
  | 'General Offering'
  | 'Building Fund'
  | 'Welfare & Mission'
  | 'Custom';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank';
export type OfferingStatus = 'Confirmed' | 'Pending Pastor Approval';

export interface Offering {
  id: string;
  date: string;
  entry_type: OfferingEntryType;
  fund_category: FundCategory;
  custom_fund_name: string;
  amount: number;
  payment_mode: PaymentMode;
  notes: string;
  entered_by_uid: string;
  entered_by_name: string;
  status: OfferingStatus;
  created_at: string;
}

export type PendingTargetCollection =
  | 'members'
  | 'attendance_sessions'
  | 'offerings'
  | 'house_visits'
  | 'church_profile';

export type PendingActionType = 'create' | 'update' | 'delete';
export type PendingStatus = 'pending' | 'approved' | 'denied';

export interface PendingChange {
  id: string;
  church_id?: string;
  church_name?: string;
  target_collection: PendingTargetCollection;
  target_doc_id: string | null;
  action_type: PendingActionType;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown>;
  changed_fields: string[];
  submitted_by_uid: string;
  submitted_by_name: string;
  submitted_by_role: string;
  manager_note: string;
  status: PendingStatus;
  pastor_note: string;
  created_at: string;
  reviewed_at: string | null;
}

export interface ChurchTransfer {
  transfer_code: string;
  from_pastor_uid: string;
  from_pastor_email: string;
  from_pastor_name: string;
  to_pastor_email: string;
  church_ids: string[];
  church_names: string[];
  keep_managers: boolean;
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
  completed_at: string | null;
}

export interface ManagerInvite {
  invite_code: string;
  church_id: string;
  church_name: string;
  pastor_uid: string;
  pastor_name: string;
  invited_email: string;
  role: ManagerRole;
  permissions: ManagerPermissions;
  status: 'pending' | 'accepted' | 'revoked';
  created_at: string;
}

export interface PastChurchArchive {
  id: string;
  transfer_code: string;
  original_church_id: string;
  church_name: string;
  address: string;
  maps_link: string;
  main_worship: WorshipSchedule;
  other_worships: WorshipSchedule[];
  transferred_to_email: string;
  transferred_at: string;
  frozen_summary: Record<string, unknown>;
  frozen_members: Member[];
  frozen_visits: HouseVisit[];
  frozen_attendance: AttendanceSession[];
  frozen_offerings: Offering[];
}

export interface ChurchDataBundle {
  church: Church;
  members: Member[];
  visits: HouseVisit[];
  sessions: AttendanceSession[];
  offerings: Offering[];
  managers: ChurchManager[];
  pendingChanges: PendingChange[];
  myRole: 'Owner' | ManagerRole;
  myPermissions: ManagerPermissions;
}
