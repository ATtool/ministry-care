import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarPlus,
  Check,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldAlert,
  Star,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import { AnalyticsFilterControls } from '../components/AnalyticsFilterControls';
import {
  AttendanceSplineChart,
  type SplineChartPoint,
} from '../components/AttendanceSplineChart';
import {
  getAttendanceDocId,
  proposeAttendanceChange,
  saveAttendanceDirect,
} from '../services/attendance';
import { updateChurchSummaryCache } from '../services/churches';
import type { AttendanceStatus, WorshipSchedule } from '../types';
import {
  computeAbsenteeAlerts,
  computeChurchSummaryCache,
  makeMemberMapsLink,
  makeTelLink,
  makeWhatsAppLink,
  nearestDateForDay,
} from '../utils/helpers';
import {
  buildServiceFilterOptions,
  computeTrendPercent,
  filterSessionsForAnalytics,
  getAnalyticsDateBounds,
  type AnalyticsDateRangePreset,
  type AnalyticsServiceFilter,
  type DateBounds,
} from '../utils/attendanceAnalytics';

type AttendanceTab = 'take' | 'analytics' | 'alerts';

export const AttendancePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    bundles,
    selectedChurchId,
    setSelectedChurchId,
    firebaseUser,
    profile,
    showToast,
  } = useApp();

  const tabParam = searchParams.get('tab');
  const initialTab: AttendanceTab =
    tabParam === 'alerts'
      ? 'alerts'
      : tabParam === 'analytics'
        ? 'analytics'
        : 'take';
  const [activeTab, setActiveTab] = useState<AttendanceTab>(initialTab);

  useEffect(() => {
    const q = searchParams.get('tab');
    if (q === 'alerts') setActiveTab('alerts');
    else if (q === 'analytics') setActiveTab('analytics');
  }, [searchParams]);

  // Analytics state
  const [serviceFilter, setServiceFilter] =
    useState<AnalyticsServiceFilter>('all');
  const [datePreset, setDatePreset] =
    useState<AnalyticsDateRangePreset>('currentMonth');
  const [customBounds, setCustomBounds] = useState<DateBounds>(() =>
    getAnalyticsDateBounds('currentMonth')
  );

  // For Take Attendance, require one specific church (if 'all', pick first church)
  const takeBundle = useMemo(() => {
    if (selectedChurchId !== 'all') {
      return bundles.find((b) => b.church.id === selectedChurchId) || bundles[0] || null;
    }
    return bundles[0] || null;
  }, [bundles, selectedChurchId]);

  const worshipOptions: (WorshipSchedule & { isMain: boolean })[] = useMemo(() => {
    if (!takeBundle) return [];
    const main = {
      ...(takeBundle.church.main_worship || {
        id: 'main',
        name: 'Main Worship',
        day: 'Sunday' as const,
        time: '09:30',
      }),
      isMain: true,
    };
    const others = (takeBundle.church.other_worships || []).map((w) => ({
      ...w,
      isMain: false,
    }));
    return [main, ...others];
  }, [takeBundle]);

  const [selectedWorshipId, setSelectedWorshipId] = useState('main');
  const activeWorship = useMemo(
    () => worshipOptions.find((w) => w.id === selectedWorshipId) || worshipOptions[0] || null,
    [worshipOptions, selectedWorshipId]
  );

  const [sessionDate, setSessionDate] = useState(() => nearestDateForDay('Sunday'));
  const [adults, setAdults] = useState(0);
  const [children, setChildren] = useState(0);
  const [visitors, setVisitors] = useState(0);
  const [visitorNotes, setVisitorNotes] = useState('');
  const [memberStatuses, setMemberStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [showAllCategories, setShowOutstation] = useState(false);
  const [managerNote, setManagerNote] = useState('');
  const [loadedExisting, setLoadedExisting] = useState(false);
  const [saving, setSaving] = useState(false);

  // When worship changes, auto-select nearest scheduled day
  useEffect(() => {
    if (activeWorship) {
      setSessionDate(nearestDateForDay(activeWorship.day));
    }
  }, [activeWorship?.id, activeWorship?.day]);

  // Load existing session or default Regular members to Present
  const existingSession = useMemo(() => {
    if (!takeBundle || !activeWorship) return null;
    const docId = getAttendanceDocId(sessionDate, activeWorship.id);
    return takeBundle.sessions.find((s) => s.id === docId) || null;
  }, [takeBundle, activeWorship, sessionDate]);

  useEffect(() => {
    if (!takeBundle) return;
    if (existingSession) {
      setAdults(existingSession.adults_count);
      setChildren(existingSession.children_count);
      setVisitors(existingSession.visitors_count);
      setVisitorNotes(existingSession.visitor_notes || '');
      const merged: Record<string, AttendanceStatus> = {};
      for (const m of takeBundle.members) {
        if (existingSession.member_statuses?.[m.id]) {
          merged[m.id] = existingSession.member_statuses[m.id];
        } else if (m.attendance_category === 'Regular') {
          merged[m.id] = 'Present';
        }
      }
      setMemberStatuses(merged);
      setLoadedExisting(true);
    } else {
      const defaults: Record<string, AttendanceStatus> = {};
      let regCount = 0;
      for (const m of takeBundle.members) {
        if (m.attendance_category === 'Regular') {
          defaults[m.id] = 'Present';
          regCount++;
        }
      }
      setAdults(regCount);
      setChildren(0);
      setVisitors(0);
      setVisitorNotes('');
      setMemberStatuses(defaults);
      setLoadedExisting(false);
    }
  }, [takeBundle, existingSession]);

  const rollCallMembers = useMemo(() => {
    if (!takeBundle) return [];
    return takeBundle.members.filter(
      (m) => showAllCategories || m.attendance_category === 'Regular'
    );
  }, [takeBundle, showAllCategories]);

  const toggleMemberStatus = (memberId: string) => {
    setMemberStatuses((prev) => {
      const current = prev[memberId] || 'Absent';
      return {
        ...prev,
        [memberId]: current === 'Present' ? 'Absent' : 'Present',
      };
    });
  };

  const canDirectSave = useMemo(() => {
    if (!takeBundle) return false;
    return (
      takeBundle.myRole === 'Owner' ||
      (takeBundle.myPermissions.can_submit_attendance &&
        takeBundle.myPermissions.direct_submit_routine_attendance)
    );
  }, [takeBundle]);

  const handleSaveSession = async () => {
    if (!takeBundle || !activeWorship || !firebaseUser) return;
    if (!canDirectSave && !managerNote.trim()) {
      showToast(t('members.managerNote'), 'error');
      return;
    }

    setSaving(true);
    try {
      const input = {
        date: sessionDate,
        worship_id: activeWorship.id,
        worship_name: activeWorship.name,
        is_main_worship: activeWorship.isMain,
        adults_count: adults,
        children_count: children,
        visitors_count: visitors,
        visitor_notes: visitorNotes,
        member_statuses: memberStatuses,
      };

      if (canDirectSave) {
        const saved = await saveAttendanceDirect({
          churchId: takeBundle.church.id,
          input,
          loggedByUid: firebaseUser.uid,
          loggedByName: profile?.display_name || firebaseUser.displayName || 'Pastor',
        });
        const nextSessions = [
          saved,
          ...takeBundle.sessions.filter((s) => s.id !== saved.id),
        ];
        const nextCache = computeChurchSummaryCache(
          takeBundle.members,
          nextSessions,
          takeBundle.visits,
          takeBundle.pendingChanges,
          takeBundle.church.id,
          takeBundle.church.name
        );
        await updateChurchSummaryCache(takeBundle.church.id, nextCache).catch(() => {});
        showToast(t('common.saved'));
      } else {
        await proposeAttendanceChange({
          churchId: takeBundle.church.id,
          churchName: takeBundle.church.name,
          existingSession,
          input,
          submittedByUid: firebaseUser.uid,
          submittedByName: profile?.display_name || firebaseUser.displayName || 'Manager',
          submittedByRole: takeBundle.myRole,
          managerNote,
        });
        setManagerNote('');
        showToast(t('common.submittedForApproval'));
      }
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  // Analytics computed series
  const activeBounds = useMemo(
    () =>
      datePreset === 'custom'
        ? customBounds
        : getAnalyticsDateBounds(datePreset),
    [datePreset, customBounds]
  );

  const allScopedSessionsWithChurch = useMemo(() => {
    return scopedBundles.flatMap((b) =>
      b.sessions.map((s) => ({ session: s, churchName: b.church.name }))
    );
  }, [scopedBundles]);

  const otherServiceOptions = useMemo(
    () =>
      buildServiceFilterOptions(
        scopedBundles.map((b) => b.church),
        allScopedSessionsWithChurch.map((x) => x.session)
      ),
    [scopedBundles, allScopedSessionsWithChurch]
  );

  const analyticsData = useMemo(() => {
    const filteredSessions = filterSessionsForAnalytics(
      allScopedSessionsWithChurch.map((x) => x.session),
      serviceFilter,
      activeBounds
    );

    const churchNameBySession = new Map<string, string>();
    for (const item of allScopedSessionsWithChurch) {
      churchNameBySession.set(
        `${item.session.id}_${item.session.updated_at}`,
        item.churchName
      );
    }

    const points: SplineChartPoint[] = filteredSessions.map((s, idx) => {
      const chName = churchNameBySession.get(`${s.id}_${s.updated_at}`) || '';
      const sub =
        scopedBundles.length > 1 && chName
          ? `${s.worship_name} · ${chName}`
          : s.worship_name;
      return {
        id: `${s.id}_${idx}`,
        date: s.date,
        value: s.total_headcount,
        displayValue: `${s.total_headcount}`,
        subtitle: sub,
      };
    });

    const values = filteredSessions.map((s) => s.total_headcount);
    const totalServices = values.length;
    const avgAttendance =
      totalServices > 0
        ? Math.round(values.reduce((a, b) => a + b, 0) / totalServices)
        : 0;
    const peakAttendance = totalServices > 0 ? Math.max(...values) : 0;
    const trendPercent = computeTrendPercent(values);

    return {
      points,
      totalServices,
      avgAttendance,
      peakAttendance,
      trendPercent,
    };
  }, [
    allScopedSessionsWithChurch,
    serviceFilter,
    activeBounds,
    scopedBundles.length,
  ]);

  // Absentee Alerts (Strictly Main Worship Only)
  const allAlerts = useMemo(() => {
    return scopedBundles.flatMap((b) =>
      computeAbsenteeAlerts(b.members, b.sessions, b.church.id, b.church.name).alerts
    );
  }, [scopedBundles]);

  const redAlerts = allAlerts.filter((a) => a.level === 'red');
  const yellowAlerts = allAlerts.filter((a) => a.level === 'yellow');
  const lastAbsentAlerts = allAlerts.filter((a) => a.level === 'last');

  const renderAlertGroup = (
    title: string,
    items: typeof allAlerts,
    tone: 'red' | 'amber' | 'slate'
  ) => {
    if (items.length === 0) return null;
    const titleColor =
      tone === 'red'
        ? 'text-red-600 dark:text-[#FCA5A5]'
        : tone === 'amber'
          ? 'text-amber-600 dark:text-[#FCD34D]'
          : 'text-[#0284C7] dark:text-[#7DD3FC]';
    const dotColor =
      tone === 'red'
        ? 'bg-[#EF4444]'
        : tone === 'amber'
          ? 'bg-[#F59E0B]'
          : 'bg-[#38BDF8]';

    return (
      <div className="space-y-2">
        <h2 className={`flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider ${titleColor}`}>
          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
          {title} ({items.length})
        </h2>
        <div className="space-y-2">
          {items.map((item) => {
            const waPhone = item.member.whatsapp || item.member.phone;
            return (
              <div
                key={`${item.churchId}_${item.member.id}`}
                className="app-section flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={item.member.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
                      {item.member.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#94AFC4]">
                      {t('attendance.consecutiveAbsent', {
                        count: item.consecutiveAbsent,
                      })}
                      {scopedBundles.length > 1 ? ` • ${item.churchName}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {item.member.phone && (
                    <a
                      href={makeTelLink(item.member.phone)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/10 text-[#0284C7] dark:border-[rgba(148,179,204,0.2)] dark:bg-[rgba(34,58,78,0.85)] dark:text-[#7DD3FC]"
                      aria-label={t('common.call')}
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {waPhone && (
                    <a
                      href={makeWhatsAppLink(waPhone, t('attendance.absentWhatsappMsg'))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:border-[#10B981]/30 dark:bg-[#10B981]/20 dark:text-[#6EE7B7]"
                      aria-label={t('common.whatsapp')}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {makeMemberMapsLink(item.member.village) && (
                    <a
                      href={makeMemberMapsLink(item.member.village)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/10 text-[#0284C7] dark:border-[rgba(148,179,204,0.2)] dark:bg-[rgba(34,58,78,0.85)] dark:text-[#7DD3FC]"
                      aria-label={t('common.openMaps')}
                      title={t('common.openMaps')}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/visits?tab=log&churchId=${item.churchId}&memberId=${item.member.id}&purpose=${encodeURIComponent(
                          'Absentee Follow-up'
                        )}`
                      )
                    }
                    className="app-btn-primary ml-0.5 h-7 px-2.5 text-[11px] sm:h-8 sm:px-3"
                  >
                    <CalendarPlus className="h-3 w-3" />
                    <span className="hidden sm:inline">{t('attendance.scheduleVisit')}</span>
                    <span className="sm:hidden">Visit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3 lg:space-y-4">
      <ChurchSelectorBar allowAll={activeTab !== 'take'} />

      <div className="hidden items-center justify-between lg:flex">
        <h1 className="text-lg font-bold text-[#0F1E2E] dark:text-[#F8FAFC]">
          {t('attendance.title')}
        </h1>
      </div>

      {/* 3-Segment Pill Switcher */}
      <div className="app-section grid grid-cols-3 gap-1.5 p-1.5">
        <button
          type="button"
          onClick={() => {
            setActiveTab('take');
            if (selectedChurchId === 'all' && bundles[0]) {
              setSelectedChurchId(bundles[0].church.id);
            }
          }}
          className={`rounded-[18px] py-2.5 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'take'
              ? 'app-pill-active'
              : 'text-slate-500 hover:text-[#0F1E2E] dark:text-[#94AFC4] dark:hover:text-[#F8FAFC]'
          }`}
        >
          {t('attendance.takeTab')}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex items-center justify-center gap-1 rounded-[18px] py-2.5 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'analytics'
              ? 'app-pill-active'
              : 'text-slate-500 hover:text-[#0F1E2E] dark:text-[#94AFC4] dark:hover:text-[#F8FAFC]'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>{t('analytics.tabTitle')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`rounded-[18px] py-2.5 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'alerts'
              ? 'app-pill-active'
              : 'text-slate-500 hover:text-[#0F1E2E] dark:text-[#94AFC4] dark:hover:text-[#F8FAFC]'
          }`}
        >
          {t('attendance.alertsTab')} ({allAlerts.length})
        </button>
      </div>

      {activeTab === 'take' && takeBundle && (
        <div className="space-y-3">
          {/* Worship Switcher Pills */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
            {worshipOptions.map((w) => {
              const active = activeWorship?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorshipId(w.id)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs transition ${
                    active ? 'app-pill-active' : 'app-pill'
                  }`}
                >
                  {w.isMain && <Star className="h-3 w-3 fill-current text-[#EAB308]" />}
                  <span>
                    {w.name} ({t(`days.${w.day}`)}, {w.time})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Date, Total & Inline Headcount Sheet */}
          <div className="app-section overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 px-4 py-3.5 dark:border-[rgba(148,179,204,0.14)]">
              <div>
                <label className="mb-0.5 block text-[11px] font-medium text-slate-500 dark:text-[#94AFC4]">
                  {t('attendance.date')}
                </label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="app-input h-8 px-2.5 text-xs font-medium sm:text-sm"
                />
              </div>
              <div className="text-right">
                <p className="text-[11px] text-slate-500 dark:text-[#94AFC4]">
                  {t('attendance.totalHeadcount')}
                </p>
                <p className="text-2xl font-bold text-[#0F1E2E] dark:text-[#7DD3FC]">
                  {adults + children + visitors}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200/70 py-3.5 dark:divide-[rgba(148,179,204,0.14)]">
              {[
                { label: t('attendance.adults'), value: adults, set: setAdults },
                { label: t('attendance.children'), value: children, set: setChildren },
                { label: t('attendance.visitors'), value: visitors, set: setVisitors },
              ].map((item) => (
                <div key={item.label} className="px-2 text-center">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[#94AFC4]">
                    {item.label}
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => item.set((v) => Math.max(0, v - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-[#F1F5F9] text-slate-700 active:scale-95 dark:border-[rgba(148,179,204,0.2)] dark:bg-[#0F202E] dark:text-[#F8FAFC] sm:h-8 sm:w-8"
                      aria-label="-"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[20px] text-base font-bold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-lg">
                      {item.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => item.set((v) => v + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 active:scale-95 dark:border-[#10B981]/35 dark:bg-[#10B981]/20 dark:text-[#6EE7B7] sm:h-8 sm:w-8"
                      aria-label="+"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200/70 px-3.5 py-2.5 dark:border-[rgba(148,179,204,0.14)]">
              <input
                type="text"
                value={visitorNotes}
                onChange={(e) => setVisitorNotes(e.target.value)}
                placeholder={t('attendance.visitorNotesPlaceholder')}
                className="app-input h-9 text-xs sm:text-sm"
              />
            </div>
          </div>

          {loadedExisting && (
            <div className="app-frost-card rounded-[20px] px-3.5 py-2.5 text-xs font-semibold text-[#0F1E2E]">
              {t('attendance.sessionLoaded')}
            </div>
          )}

          {/* Clean Checklist Roll-Call */}
          <div className="app-section overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 px-4 py-3 dark:border-[rgba(148,179,204,0.14)]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94AFC4]">
                {t('attendance.rollCall')}
              </p>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
                <input
                  type="checkbox"
                  checked={showAllCategories}
                  onChange={(e) => setShowOutstation(e.target.checked)}
                  className="accent-[#0284C7] dark:accent-[#7DD3FC]"
                />
                <span>{t('attendance.showOutstation')}</span>
              </label>
            </div>

            {rollCallMembers.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94AFC4] sm:text-sm">
                {t('members.emptyTitle')}
              </p>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-[rgba(148,179,204,0.12)]">
                {rollCallMembers.map((m) => {
                  const isPresent = memberStatuses[m.id] === 'Present';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMemberStatus(m.id)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-50/70 active:bg-slate-100/70 dark:hover:bg-white/[0.03] dark:active:bg-white/[0.06]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={m.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
                              {m.name}
                            </p>
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                isPresent ? 'bg-[#10B981]' : 'bg-[#EF4444]'
                              }`}
                            />
                          </div>
                          {m.attendance_category !== 'Regular' && (
                            <p className="text-[11px] font-medium text-[#0284C7] dark:text-[#7DD3FC]">
                              {t(`members.filter${m.attendance_category}`)}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                          isPresent
                            ? 'bg-[#10B981] text-white dark:text-[#0F1E2E]'
                            : 'border border-[#EF4444]/40 bg-red-500/12 text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]'
                        }`}
                        aria-label={isPresent ? t('attendance.present') : t('attendance.absent')}
                      >
                        {isPresent ? (
                          <Check className="h-4 w-4" strokeWidth={2.8} />
                        ) : (
                          <X className="h-4 w-4" strokeWidth={2.5} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!canDirectSave && (
            <div className="app-section p-3.5">
              <label className="mb-1 block text-xs font-semibold text-amber-700 dark:text-[#FCD34D]">
                {t('members.managerNote')} *
              </label>
              <input
                type="text"
                value={managerNote}
                onChange={(e) => setManagerNote(e.target.value)}
                placeholder={t('members.managerNotePlaceholder')}
                className="app-input"
              />
            </div>
          )}

          {/* Sticky Bottom Save Action on Mobile */}
          <div className="sticky bottom-0 z-20 rounded-[20px] border border-slate-200/80 bg-white/95 p-2.5 backdrop-blur-md dark:border-[rgba(148,179,204,0.16)] dark:bg-[#0D1B2A]/95 lg:static lg:border-0 lg:bg-transparent lg:p-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSession}
              className="app-btn-primary h-10 w-full text-sm lg:h-11"
            >
              {saving
                ? t('common.loading')
                : canDirectSave
                  ? t('attendance.saveSession')
                  : t('common.submitForApproval')}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-3.5">
          {/* Chart & Filter Card */}
          <div className="app-section space-y-3.5 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-base">
                  {t('analytics.chartTitle')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-[#94AFC4]">
                  {t('analytics.chartSubtitle')}
                </p>
              </div>
            </div>

            <AnalyticsFilterControls
              serviceFilter={serviceFilter}
              onServiceFilterChange={setServiceFilter}
              otherServiceOptions={otherServiceOptions}
              datePreset={datePreset}
              onDatePresetChange={(p) => {
                setDatePreset(p);
                if (p !== 'custom') {
                  setCustomBounds(getAnalyticsDateBounds(p));
                }
              }}
              customBounds={customBounds}
              onCustomBoundsChange={setCustomBounds}
            />

            <div className="app-subcard rounded-[20px] p-3">
              <AttendanceSplineChart
                points={analyticsData.points}
                emptyMessage={t('analytics.noSessionsInPeriod')}
                height={220}
              />
            </div>
          </div>

          {/* 2-Box-Per-Row Summary Cards Beneath Chart */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="app-frost-card p-4">
              <p className="text-[11px] font-semibold text-[#475569]">
                {t('analytics.avgAttendance')}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E]">
                {analyticsData.totalServices > 0
                  ? analyticsData.avgAttendance
                  : '—'}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#475569]">
                {t('analytics.peakAttendance')}:{' '}
                {analyticsData.totalServices > 0
                  ? analyticsData.peakAttendance
                  : '—'}
              </p>
            </div>

            <div className="app-section p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94AFC4]">
                {t('analytics.totalServicesRecorded')}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <p className="text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
                  {analyticsData.totalServices}
                </p>
                {analyticsData.trendPercent !== null && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      analyticsData.trendPercent >= 0
                        ? 'bg-emerald-500/15 text-emerald-700 dark:bg-[#10B981]/20 dark:text-[#6EE7B7]'
                        : 'bg-red-500/15 text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]'
                    }`}
                  >
                    {analyticsData.trendPercent >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {analyticsData.trendPercent >= 0 ? '+' : ''}
                    {analyticsData.trendPercent}%
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-[#94AFC4]">
                {t('analytics.trendLabel')}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-3">
          <div className="app-frost-card flex items-center gap-2 rounded-[20px] px-3.5 py-2.5 text-xs font-semibold text-[#0F1E2E]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
            <span>{t('home.mainWorshipOnlyNote')}</span>
          </div>

          {allAlerts.length === 0 ? (
            <div className="app-section p-8 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-[#10B981]" />
              <p className="mt-2 text-xs font-medium text-slate-700 dark:text-[#F8FAFC] sm:text-sm">
                {t('attendance.noAlerts')}
              </p>
            </div>
          ) : (
            <>
              {renderAlertGroup(t('attendance.redAlerts'), redAlerts, 'red')}
              {renderAlertGroup(t('attendance.yellowAlerts'), yellowAlerts, 'amber')}
              {renderAlertGroup(t('attendance.lastAbsent'), lastAbsentAlerts, 'slate')}
            </>
          )}
        </div>
      )}
    </div>
  );
};
