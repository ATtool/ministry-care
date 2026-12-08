import type { AttendanceSession, AttendanceStatus, Church, Member } from '../types';

export type AnalyticsDateRangePreset =
  | 'currentMonth'
  | 'lastMonth'
  | 'lastYear'
  | 'custom';

export type AnalyticsServiceFilter = 'all' | 'main' | string;

export interface DateBounds {
  start: string;
  end: string;
}

export function formatIsoDateLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function getAnalyticsDateBounds(preset: AnalyticsDateRangePreset): DateBounds {
  const now = new Date();
  if (preset === 'currentMonth') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: formatIsoDateLocal(first), end: formatIsoDateLocal(last) };
  }
  if (preset === 'lastMonth') {
    const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const last = new Date(now.getFullYear(), now.getMonth(), 0);
    return { start: formatIsoDateLocal(first), end: formatIsoDateLocal(last) };
  }
  if (preset === 'lastYear') {
    // Rolling last 12 months (inclusive of today)
    const start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    return { start: formatIsoDateLocal(start), end: formatIsoDateLocal(now) };
  }
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return { start: formatIsoDateLocal(first), end: formatIsoDateLocal(now) };
}

export function formatShortChartDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return iso;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export interface ServiceOption {
  key: string; // 'all' | 'main' | 'name:<worship_name>' or 'id:<worship_id>'
  label: string;
  isMain?: boolean;
  worshipId?: string;
  worshipName?: string;
}

export function buildServiceFilterOptions(
  churches: Church[],
  sessions: AttendanceSession[]
): { key: string; worshipName: string }[] {
  const byName = new Map<string, string>();
  for (const ch of churches) {
    for (const ow of ch.other_worships || []) {
      const clean = (ow.name || '').trim();
      if (clean) byName.set(clean.toLowerCase(), clean);
    }
  }
  for (const s of sessions) {
    if (!s.is_main_worship && s.worship_name) {
      const clean = s.worship_name.trim();
      if (clean && !byName.has(clean.toLowerCase())) {
        byName.set(clean.toLowerCase(), clean);
      }
    }
  }
  return Array.from(byName.entries())
    .map(([, worshipName]) => ({
      key: `service:${worshipName.toLowerCase()}`,
      worshipName,
    }))
    .sort((a, b) => a.worshipName.localeCompare(b.worshipName));
}

export function filterSessionsForAnalytics(
  sessions: AttendanceSession[],
  serviceFilter: AnalyticsServiceFilter,
  bounds: DateBounds
): AttendanceSession[] {
  return sessions
    .filter((s) => {
      if (bounds.start && s.date < bounds.start) return false;
      if (bounds.end && s.date > bounds.end) return false;
      if (serviceFilter === 'all') return true;
      if (serviceFilter === 'main') return s.is_main_worship === true;
      if (serviceFilter.startsWith('service:')) {
        const target = serviceFilter.slice('service:'.length).toLowerCase();
        return !s.is_main_worship && (s.worship_name || '').trim().toLowerCase() === target;
      }
      return s.worship_id === serviceFilter;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.worship_name.localeCompare(b.worship_name));
}

export function computeTrendPercent(values: number[]): number | null {
  if (values.length < 2) return null;
  const mid = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, mid);
  const secondHalf = values.slice(mid);
  const avg1 = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const avg2 = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
  if (avg1 === 0) return avg2 > 0 ? 100 : 0;
  return Math.round(((avg2 - avg1) / avg1) * 100);
}

export interface MemberAttendanceRecord {
  session: AttendanceSession;
  status: AttendanceStatus;
}

export function computeMemberAttendanceStats(
  memberId: string,
  sessions: AttendanceSession[],
  serviceFilter: AnalyticsServiceFilter,
  bounds: DateBounds
): {
  records: MemberAttendanceRecord[];
  presentCount: number;
  absentCount: number;
  totalCount: number;
  ratePercent: number;
} {
  const filtered = filterSessionsForAnalytics(sessions, serviceFilter, bounds);
  const records: MemberAttendanceRecord[] = [];
  let presentCount = 0;
  let absentCount = 0;

  for (const s of filtered) {
    const st = s.member_statuses?.[memberId];
    if (st === 'Present' || st === 'Absent') {
      records.push({ session: s, status: st });
      if (st === 'Present') presentCount++;
      else absentCount++;
    }
  }

  const totalCount = records.length;
  const ratePercent = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  return {
    records,
    presentCount,
    absentCount,
    totalCount,
    ratePercent,
  };
}

export interface FamilySessionPoint {
  session: AttendanceSession;
  presentCount: number;
  recordedCount: number;
  ratePercent: number;
}

export function computeFamilyAttendanceStats(
  familyMembers: Member[],
  sessions: AttendanceSession[],
  serviceFilter: AnalyticsServiceFilter,
  bounds: DateBounds
): {
  sessionPoints: FamilySessionPoint[];
  overallRatePercent: number;
  totalSessionsRecorded: number;
  memberBreakdown: {
    member: Member;
    presentCount: number;
    absentCount: number;
    totalCount: number;
    ratePercent: number;
  }[];
} {
  const filtered = filterSessionsForAnalytics(sessions, serviceFilter, bounds);
  const sessionPoints: FamilySessionPoint[] = [];

  for (const s of filtered) {
    let present = 0;
    let recorded = 0;
    for (const m of familyMembers) {
      const st = s.member_statuses?.[m.id];
      if (st === 'Present') {
        present++;
        recorded++;
      } else if (st === 'Absent') {
        recorded++;
      }
    }
    if (recorded > 0) {
      sessionPoints.push({
        session: s,
        presentCount: present,
        recordedCount: recorded,
        ratePercent: Math.round((present / recorded) * 100),
      });
    }
  }

  const memberBreakdown = familyMembers.map((member) => {
    const st = computeMemberAttendanceStats(member.id, sessions, serviceFilter, bounds);
    return {
      member,
      presentCount: st.presentCount,
      absentCount: st.absentCount,
      totalCount: st.totalCount,
      ratePercent: st.ratePercent,
    };
  });

  const sumPresent = memberBreakdown.reduce((acc, m) => acc + m.presentCount, 0);
  const sumTotal = memberBreakdown.reduce((acc, m) => acc + m.totalCount, 0);
  const overallRatePercent = sumTotal > 0 ? Math.round((sumPresent / sumTotal) * 100) : 0;

  return {
    sessionPoints,
    overallRatePercent,
    totalSessionsRecorded: sessionPoints.length,
    memberBreakdown,
  };
}
