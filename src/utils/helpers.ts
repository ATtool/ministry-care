import type {
  AttendanceSession,
  ChurchSummaryCache,
  DayOfWeek,
  HouseVisit,
  ManagerPermissions,
  ManagerRole,
  Member,
  PendingChange,
} from '../types';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

export function daysSinceDate(dateStr: string | undefined | null): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - target.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function nearestDateForDay(dayName: DayOfWeek): string {
  const dayMap: Record<DayOfWeek, number> = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };
  const targetDow = dayMap[dayName] ?? 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const currentDow = today.getDay();
  // Most recent occurrence (0 to 6 days ago, or today if matching)
  const diff = (currentDow - targetDow + 7) % 7;
  const result = new Date(today);
  result.setDate(today.getDate() - diff);
  const y = result.getFullYear();
  const m = String(result.getMonth() + 1).padStart(2, '0');
  const d = String(result.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatINR(amount: number, symbol = '₹'): string {
  if (Number.isNaN(amount)) return `${symbol}0`;
  return `${symbol}${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))}`;
}

export function getInitials(name: string): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_PALETTES = [
  'bg-teal-600 text-white',
  'bg-emerald-600 text-white',
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
  'bg-cyan-600 text-white',
  'bg-violet-600 text-white',
];

export function getAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function cleanPhoneNumber(phone: string): string {
  return (phone || '').replace(/[^\d+]/g, '');
}

export function makeTelLink(phone: string): string {
  const cleaned = cleanPhoneNumber(phone);
  return cleaned ? `tel:${cleaned}` : '#';
}

export function makeWhatsAppLink(phone: string, message?: string): string {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '#';
  // If 10-digit Indian number without country code, prefix 91
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function makeWhatsAppShareTextLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function generateCode(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export interface SpecialDayItem {
  member: Member;
  churchId: string;
  churchName: string;
  type: 'birthday' | 'anniversary';
  daysUntil: number;
  displayDate: string;
}

/**
 * Safely computes birthdays and wedding anniversaries within [0..windowDays]
 * including December -> January year-end rollover.
 */
export function getUpcomingSpecialDays(
  membersWithChurch: { member: Member; churchId: string; churchName: string }[],
  windowDays = 7
): SpecialDayItem[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const items: SpecialDayItem[] = [];

  const checkDate = (dateStr: string | undefined): { daysUntil: number; displayDate: string } | null => {
    if (!dateStr) return null;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    const [, month, day] = parts;
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;

    let candidate = new Date(today.getFullYear(), month - 1, day);
    if (candidate.getTime() < today.getTime()) {
      candidate = new Date(today.getFullYear() + 1, month - 1, day);
    }
    const diffDays = Math.round((candidate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays <= windowDays) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return { daysUntil: diffDays, displayDate: `${dd}/${mm}` };
    }
    return null;
  };

  for (const entry of membersWithChurch) {
    const b = checkDate(entry.member.birth_date);
    if (b) {
      items.push({
        member: entry.member,
        churchId: entry.churchId,
        churchName: entry.churchName,
        type: 'birthday',
        daysUntil: b.daysUntil,
        displayDate: b.displayDate,
      });
    }
    const a = checkDate(entry.member.anniversary_date);
    if (a) {
      items.push({
        member: entry.member,
        churchId: entry.churchId,
        churchName: entry.churchName,
        type: 'anniversary',
        daysUntil: a.daysUntil,
        displayDate: a.displayDate,
      });
    }
  }

  return items.sort((x, y) => x.daysUntil - y.daysUntil || x.member.name.localeCompare(y.member.name));
}

export interface AbsenteeAlertItem {
  member: Member;
  churchId: string;
  churchName: string;
  consecutiveAbsent: number;
  level: 'red' | 'yellow' | 'last';
  lastSessionDate: string;
}

/**
 * STRICT MAIN WORSHIP ONLY:
 * Computes absentee streaks strictly from recorded sessions where is_main_worship === true
 * for Regular members. A single 'Present' resets the streak. Unrecorded weeks are ignored.
 */
export function computeAbsenteeAlerts(
  members: Member[],
  sessions: AttendanceSession[],
  churchId: string,
  churchName: string
): {
  alerts: AbsenteeAlertItem[];
  lastMainSession: AttendanceSession | null;
  lastMainAttended: number;
  lastMainAbsentCount: number;
  yellowCount: number;
  redCount: number;
} {
  const mainSessions = sessions
    .filter((s) => s.is_main_worship === true)
    .sort((a, b) => b.date.localeCompare(a.date));

  const lastMainSession = mainSessions[0] ?? null;
  const regulars = members.filter((m) => m.attendance_category === 'Regular');

  if (!lastMainSession) {
    return {
      alerts: [],
      lastMainSession: null,
      lastMainAttended: 0,
      lastMainAbsentCount: 0,
      yellowCount: 0,
      redCount: 0,
    };
  }

  let lastMainAbsentCount = 0;
  for (const m of regulars) {
    if (lastMainSession.member_statuses?.[m.id] === 'Absent') {
      lastMainAbsentCount++;
    }
  }

  const alerts: AbsenteeAlertItem[] = [];
  let yellowCount = 0;
  let redCount = 0;

  for (const m of regulars) {
    let streak = 0;
    for (const session of mainSessions) {
      const status = session.member_statuses?.[m.id];
      if (status === 'Absent') {
        streak++;
      } else if (status === 'Present') {
        break;
      } else {
        // Member wasn't in that older session roll call (e.g., joined later)
        break;
      }
    }

    if (streak >= 3) {
      redCount++;
      alerts.push({
        member: m,
        churchId,
        churchName,
        consecutiveAbsent: streak,
        level: 'red',
        lastSessionDate: lastMainSession.date,
      });
    } else if (streak === 2) {
      yellowCount++;
      alerts.push({
        member: m,
        churchId,
        churchName,
        consecutiveAbsent: 2,
        level: 'yellow',
        lastSessionDate: lastMainSession.date,
      });
    } else if (streak === 1) {
      alerts.push({
        member: m,
        churchId,
        churchName,
        consecutiveAbsent: 1,
        level: 'last',
        lastSessionDate: lastMainSession.date,
      });
    }
  }

  alerts.sort((a, b) => b.consecutiveAbsent - a.consecutiveAbsent || a.member.name.localeCompare(b.member.name));

  return {
    alerts,
    lastMainSession,
    lastMainAttended: lastMainSession.total_headcount,
    lastMainAbsentCount,
    yellowCount,
    redCount,
  };
}

export interface VisitReminderItem {
  member: Member;
  churchId: string;
  churchName: string;
  daysSince: number | null; // null => Never Visited
  status: 'overdue' | 'due_soon';
}

export function computeVisitReminders(
  members: Member[],
  churchId: string,
  churchName: string
): {
  overdue: VisitReminderItem[];
  dueSoon: VisitReminderItem[];
} {
  const regulars = members.filter((m) => m.attendance_category === 'Regular');
  const overdue: VisitReminderItem[] = [];
  const dueSoon: VisitReminderItem[] = [];

  for (const m of regulars) {
    const days = daysSinceDate(m.last_visit_date);
    if (days === null || days >= 31) {
      overdue.push({
        member: m,
        churchId,
        churchName,
        daysSince: days,
        status: 'overdue',
      });
    } else if (days >= 15) {
      dueSoon.push({
        member: m,
        churchId,
        churchName,
        daysSince: days,
        status: 'due_soon',
      });
    }
  }

  overdue.sort((a, b) => {
    if (a.daysSince === null && b.daysSince !== null) return -1;
    if (a.daysSince !== null && b.daysSince === null) return 1;
    return (b.daysSince ?? 9999) - (a.daysSince ?? 9999);
  });
  dueSoon.sort((a, b) => (b.daysSince ?? 0) - (a.daysSince ?? 0));

  return { overdue, dueSoon };
}

export function computeChurchSummaryCache(
  members: Member[],
  sessions: AttendanceSession[],
  _visits: HouseVisit[],
  pendingChanges: PendingChange[],
  churchId: string,
  churchName: string
): ChurchSummaryCache {
  const regularCount = members.filter((m) => m.attendance_category === 'Regular').length;
  const att = computeAbsenteeAlerts(members, sessions, churchId, churchName);
  const vis = computeVisitReminders(members, churchId, churchName);
  const pendingCount = pendingChanges.filter((p) => p.status === 'pending').length;

  return {
    regular_count: regularCount,
    last_main_attendance: att.lastMainAttended,
    last_main_absent_count: att.lastMainAbsentCount,
    yellow_alerts: att.yellowCount,
    red_alerts: att.redCount,
    overdue_visits: vis.overdue.length,
    due_soon_visits: vis.dueSoon.length,
    pending_approvals_count: pendingCount,
  };
}

export function getDefaultPermissionsForRole(role: ManagerRole): ManagerPermissions {
  switch (role) {
    case 'Elder':
      return {
        can_view_members: true,
        can_propose_member_edits: true,
        can_submit_attendance: true,
        can_submit_offerings: false,
        can_view_offerings: false,
        can_view_visits: true,
        direct_submit_routine_attendance: true,
        direct_submit_routine_offerings: false,
      };
    case 'Deacon':
      return {
        can_view_members: true,
        can_propose_member_edits: true,
        can_submit_attendance: true,
        can_submit_offerings: false,
        can_view_offerings: false,
        can_view_visits: false,
        direct_submit_routine_attendance: true,
        direct_submit_routine_offerings: false,
      };
    case 'Treasurer':
      return {
        can_view_members: true,
        can_propose_member_edits: false,
        can_submit_attendance: false,
        can_submit_offerings: true,
        can_view_offerings: true,
        can_view_visits: false,
        direct_submit_routine_attendance: false,
        direct_submit_routine_offerings: true,
      };
    case 'Clerk':
      return {
        can_view_members: true,
        can_propose_member_edits: true,
        can_submit_attendance: true,
        can_submit_offerings: false,
        can_view_offerings: false,
        can_view_visits: true,
        direct_submit_routine_attendance: false,
        direct_submit_routine_offerings: false,
      };
    default:
      return {
        can_view_members: true,
        can_propose_member_edits: false,
        can_submit_attendance: false,
        can_submit_offerings: false,
        can_view_offerings: false,
        can_view_visits: false,
        direct_submit_routine_attendance: false,
        direct_submit_routine_offerings: false,
      };
  }
}

export const OWNER_PERMISSIONS: ManagerPermissions = {
  can_view_members: true,
  can_propose_member_edits: true,
  can_submit_attendance: true,
  can_submit_offerings: true,
  can_view_offerings: true,
  can_view_visits: true,
  direct_submit_routine_attendance: true,
  direct_submit_routine_offerings: true,
};

export function computeChangedFields(
  before: Record<string, unknown> | null,
  after: Record<string, unknown>
): string[] {
  if (!before) return Object.keys(after);
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const ignore = new Set(['updated_at', 'created_at', 'id']);
  const changed: string[] = [];
  for (const key of keys) {
    if (ignore.has(key)) continue;
    if (JSON.stringify(before[key] ?? '') !== JSON.stringify(after[key] ?? '')) {
      changed.push(key);
    }
  }
  return changed;
}

export function isValidMapsUrl(url: string): boolean {
  if (!url.trim()) return true; // optional unless filled
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isUrlString(val: string | undefined | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'geo:'
    );
  } catch {
    return false;
  }
}

export function makeMemberMapsLink(locationValue?: string | null): string | null {
  const trimmed = (locationValue || '').trim();
  if (!trimmed) return null;
  if (isUrlString(trimmed)) {
    return trimmed;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}
