import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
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

type AttendanceTab = 'take' | 'alerts';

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

  const initialTab = searchParams.get('tab') === 'alerts' ? 'alerts' : 'take';
  const [activeTab, setActiveTab] = useState<AttendanceTab>(initialTab);

  useEffect(() => {
    if (searchParams.get('tab') === 'alerts') setActiveTab('alerts');
  }, [searchParams]);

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

  // Absentee Alerts (Strictly Main Worship Only)
  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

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
        ? 'text-red-600 dark:text-red-400'
        : tone === 'amber'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-slate-500 dark:text-zinc-400';

    return (
      <div className="space-y-1.5">
        <h2 className={`px-1 text-[11px] font-semibold uppercase tracking-wider ${titleColor}`}>
          {title} ({items.length})
        </h2>
        <div className="mc-sheet divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
          {items.map((item) => {
            const waPhone = item.member.whatsapp || item.member.phone;
            return (
              <div
                key={`${item.churchId}_${item.member.id}`}
                className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={item.member.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                      {item.member.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t('attendance.consecutiveAbsent', {
                        count: item.consecutiveAbsent,
                      })}
                      {scopedBundles.length > 1 ? ` • ${item.churchName}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                  {item.member.phone && (
                    <a
                      href={makeTelLink(item.member.phone)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#0082E6] hover:bg-[#0082E6]/10 dark:text-zinc-300 dark:hover:bg-white/10"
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-white/10"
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/10"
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
                    className="mc-btn-primary ml-1 h-7 rounded-full px-2.5 text-[11px] sm:h-8 sm:px-3"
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
    <div className="space-y-3 sm:space-y-4">
      <ChurchSelectorBar allowAll={activeTab === 'alerts'} />

      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
          {t('attendance.title')}
        </h1>
      </div>

      {/* Minimal Underline Tabs */}
      <div className="grid grid-cols-2 border-b border-slate-200 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            setActiveTab('take');
            if (selectedChurchId === 'all' && bundles[0]) {
              setSelectedChurchId(bundles[0].church.id);
            }
          }}
          className={`border-b-2 py-2 text-xs font-semibold transition sm:py-2.5 sm:text-sm ${
            activeTab === 'take'
              ? 'border-[#0082E6] text-[#0082E6] dark:border-white dark:text-white'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          {t('attendance.takeTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`border-b-2 py-2 text-xs font-semibold transition sm:py-2.5 sm:text-sm ${
            activeTab === 'alerts'
              ? 'border-[#0082E6] text-[#0082E6] dark:border-white dark:text-white'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          {t('attendance.alertsTab')} ({allAlerts.length})
        </button>
      </div>

      {activeTab === 'take' && takeBundle && (
        <div className="space-y-3">
          {/* Worship Switcher Pills */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {worshipOptions.map((w) => {
              const active = activeWorship?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorshipId(w.id)}
                  className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-medium transition sm:h-8 sm:text-xs ${
                    active
                      ? 'bg-[#0082E6] text-white dark:bg-white dark:text-black'
                      : 'bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.05)] dark:bg-[#141416] dark:text-zinc-400 dark:shadow-none'
                  }`}
                >
                  {w.isMain && <Star className="h-3 w-3 fill-current" />}
                  <span>
                    {w.name} ({t(`days.${w.day}`)}, {w.time})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Combined Date, Total & Clean Inline Headcount Sheet */}
          <div className="mc-sheet overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-3.5 py-2.5 dark:border-white/[0.06] sm:px-4 sm:py-3">
              <div>
                <label className="mb-0.5 block text-[10px] font-medium text-slate-400 dark:text-zinc-500 sm:text-[11px]">
                  {t('attendance.date')}
                </label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="h-8 rounded-lg bg-[#F1F5F9] px-2.5 text-xs font-medium text-slate-900 focus:outline-none dark:bg-[#18181B] dark:text-white sm:text-sm"
                />
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 dark:text-zinc-500 sm:text-[11px]">
                  {t('attendance.totalHeadcount')}
                </p>
                <p className="text-2xl font-bold text-[#0082E6] dark:text-white sm:text-3xl">
                  {adults + children + visitors}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-100 py-2.5 dark:divide-white/[0.06] sm:py-3">
              {[
                { label: t('attendance.adults'), value: adults, set: setAdults },
                { label: t('attendance.children'), value: children, set: setChildren },
                { label: t('attendance.visitors'), value: visitors, set: setVisitors },
              ].map((item) => (
                <div key={item.label} className="px-2 text-center">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    {item.label}
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => item.set((v) => Math.max(0, v - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F1F5F9] text-slate-700 active:scale-95 dark:bg-[#18181B] dark:text-zinc-200 sm:h-8 sm:w-8"
                      aria-label="-"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[20px] text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                      {item.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => item.set((v) => v + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0082E6]/12 text-[#0082E6] active:scale-95 dark:bg-white/15 dark:text-white sm:h-8 sm:w-8"
                      aria-label="+"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {loadedExisting && (
            <div className="rounded-xl bg-[#0082E6]/10 px-3 py-1.5 text-[11px] font-medium text-[#0070CC] dark:bg-white/[0.08] dark:text-zinc-200 sm:text-xs">
              {t('attendance.sessionLoaded')}
            </div>
          )}

          <input
            type="text"
            value={visitorNotes}
            onChange={(e) => setVisitorNotes(e.target.value)}
            placeholder={t('attendance.visitorNotesPlaceholder')}
            className="h-9 w-full rounded-xl bg-white px-3.5 text-xs text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.05)] placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0082E6] dark:bg-[#0D0D0F] dark:text-white dark:shadow-none dark:ring-1 dark:ring-white/[0.08] dark:placeholder:text-zinc-500 sm:h-10 sm:text-sm"
          />

          {/* Clean Flat Roll-Call List */}
          <div className="mc-sheet overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 dark:border-white/[0.06] sm:px-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {t('attendance.rollCall')}
              </p>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#0082E6] dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={showAllCategories}
                  onChange={(e) => setShowOutstation(e.target.checked)}
                />
                <span>{t('attendance.showOutstation')}</span>
              </label>
            </div>

            {rollCallMembers.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
                {t('members.emptyTitle')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {rollCallMembers.map((m) => {
                  const isPresent = memberStatuses[m.id] === 'Present';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMemberStatus(m.id)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-slate-50/70 active:bg-slate-100/70 dark:hover:bg-white/[0.03] sm:px-4"
                    >
                      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        <Avatar name={m.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                            {m.name}
                          </p>
                          {m.attendance_category !== 'Regular' && (
                            <p className="text-[10px] text-slate-400 dark:text-zinc-500">
                              {t(`members.filter${m.attendance_category}`)}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isPresent
                            ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-red-500/10 text-red-600 dark:bg-red-500/15 dark:text-red-400'
                        }`}
                      >
                        {isPresent ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <X className="h-3 w-3" />
                        )}
                        {isPresent ? t('attendance.present') : t('attendance.absent')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!canDirectSave && (
            <div className="rounded-xl bg-amber-500/10 p-3">
              <label className="mb-1 block text-xs font-semibold text-amber-700 dark:text-amber-300">
                {t('members.managerNote')} *
              </label>
              <input
                type="text"
                value={managerNote}
                onChange={(e) => setManagerNote(e.target.value)}
                placeholder={t('members.managerNotePlaceholder')}
                className="mc-input"
              />
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSession}
            className="mc-btn-primary h-10 w-full text-xs sm:h-11 sm:text-sm"
          >
            {saving
              ? t('common.loading')
              : canDirectSave
                ? t('attendance.saveSession')
                : t('common.submitForApproval')}
          </button>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-[#0082E6]/10 px-3.5 py-2 text-[11px] font-medium text-[#0070CC] dark:bg-white/[0.06] dark:text-zinc-300 sm:text-xs">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{t('home.mainWorshipOnlyNote')}</span>
          </div>

          {allAlerts.length === 0 ? (
            <div className="mc-sheet p-6 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-emerald-500" />
              <p className="mt-2 text-xs font-medium text-slate-700 dark:text-zinc-300 sm:text-sm">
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
