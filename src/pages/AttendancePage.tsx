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
    const borderClass =
      tone === 'red'
        ? 'border-red-500/30'
        : tone === 'amber'
          ? 'border-amber-500/30'
          : 'border-slate-200 dark:border-slate-800';
    const titleColor =
      tone === 'red'
        ? 'text-red-600 dark:text-red-400'
        : tone === 'amber'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-slate-700 dark:text-slate-300';

    return (
      <div className="space-y-2 sm:space-y-2.5">
        <h2 className={`text-[11px] font-bold uppercase tracking-wider sm:text-xs ${titleColor}`}>
          {title} ({items.length})
        </h2>
        <div className="space-y-2 sm:space-y-2.5">
          {items.map((item) => {
            const waPhone = item.member.whatsapp || item.member.phone;
            return (
              <div
                key={`${item.churchId}_${item.member.id}`}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border sm:gap-3 sm:rounded-2xl ${borderClass} bg-white p-3 dark:bg-[#111827] sm:p-4`}
              >
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <Avatar name={item.member.name} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      {item.member.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                      {t('attendance.consecutiveAbsent', {
                        count: item.consecutiveAbsent,
                      })}
                      {scopedBundles.length > 1 ? ` • ${item.churchName}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {item.member.phone && (
                    <a
                      href={makeTelLink(item.member.phone)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 sm:h-11 sm:w-11 sm:rounded-xl"
                      aria-label={t('common.call')}
                    >
                      <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </a>
                  )}
                  {waPhone && (
                    <a
                      href={makeWhatsAppLink(waPhone, t('attendance.absentWhatsappMsg'))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 sm:h-11 sm:w-11 sm:rounded-xl"
                      aria-label={t('common.whatsapp')}
                    >
                      <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </a>
                  )}
                  {makeMemberMapsLink(item.member.village) && (
                    <a
                      href={makeMemberMapsLink(item.member.village)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-300 sm:h-11 sm:w-11 sm:rounded-xl"
                      aria-label={t('common.openMaps')}
                      title={t('common.openMaps')}
                    >
                      <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-[11px] font-semibold text-white hover:bg-blue-500 sm:min-h-[44px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{t('attendance.scheduleVisit')}</span>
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
        <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
          {t('attendance.title')}
        </h1>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827] sm:gap-2 sm:rounded-2xl sm:p-1.5">
        <button
          type="button"
          onClick={() => {
            setActiveTab('take');
            if (selectedChurchId === 'all' && bundles[0]) {
              setSelectedChurchId(bundles[0].church.id);
            }
          }}
          className={`h-8 rounded-lg px-2 text-xs font-semibold transition sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm ${
            activeTab === 'take'
              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {t('attendance.takeTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`h-8 rounded-lg px-2 text-xs font-semibold transition sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm ${
            activeTab === 'alerts'
              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {t('attendance.alertsTab')} ({allAlerts.length})
        </button>
      </div>

      {activeTab === 'take' && takeBundle && (
        <div className="space-y-3 sm:space-y-4">
          {/* Worship Switcher Pills */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:pb-1">
            {worshipOptions.map((w) => {
              const active = activeWorship?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorshipId(w.id)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition sm:min-h-[42px] sm:gap-1.5 sm:px-4 sm:py-1.5 sm:text-xs ${
                    active
                      ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300'
                  }`}
                >
                  {w.isMain && <Star className="h-3 w-3 fill-current sm:h-3.5 sm:w-3.5" />}
                  <span>
                    {w.name} ({t(`days.${w.day}`)}, {w.time})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Date Picker & Existing Banner */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
                {t('attendance.date')}
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
              />
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                {t('attendance.totalHeadcount')}
              </p>
              <p className="text-2xl font-bold text-teal-600 dark:text-teal-400 sm:text-3xl">
                {adults + children + visitors}
              </p>
            </div>
          </div>

          {loadedExisting && (
            <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-[11px] font-medium text-blue-700 dark:text-blue-300 sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs">
              {t('attendance.sessionLoaded')}
            </div>
          )}

          {/* One-handed Headcount Bar */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            {[
              { label: t('attendance.adults'), value: adults, set: setAdults },
              { label: t('attendance.children'), value: children, set: setChildren },
              { label: t('attendance.visitors'), value: visitors, set: setVisitors },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-2 text-center dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-3"
              >
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 sm:text-xs">
                  {item.label}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-1 sm:mt-2">
                  <button
                    type="button"
                    onClick={() => item.set((v) => Math.max(0, v - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-800 active:scale-95 dark:bg-slate-800 dark:text-white sm:h-11 sm:w-11 sm:rounded-xl"
                    aria-label="-"
                  >
                    <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                  <span className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
                    {item.value}
                  </span>
                  <button
                    type="button"
                    onClick={() => item.set((v) => v + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-500/15 text-teal-700 active:scale-95 dark:text-teal-300 sm:h-11 sm:w-11 sm:rounded-xl"
                    aria-label="+"
                  >
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <input
            type="text"
            value={visitorNotes}
            onChange={(e) => setVisitorNotes(e.target.value)}
            placeholder={t('attendance.visitorNotesPlaceholder')}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-800 dark:bg-[#111827] dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm"
          />

          {/* Roll-Call */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
                {t('attendance.rollCall')}
              </p>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-teal-700 dark:text-teal-400 sm:gap-2 sm:text-xs">
                <input
                  type="checkbox"
                  checked={showAllCategories}
                  onChange={(e) => setShowOutstation(e.target.checked)}
                />
                <span>{t('attendance.showOutstation')}</span>
              </label>
            </div>

            {rollCallMembers.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 sm:text-sm">
                {t('members.emptyTitle')}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
                {rollCallMembers.map((m) => {
                  const isPresent = memberStatuses[m.id] === 'Present';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMemberStatus(m.id)}
                      className={`flex min-h-[42px] items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition active:scale-[0.99] sm:min-h-[54px] sm:rounded-xl sm:px-3.5 sm:py-2 ${
                        isPresent
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-red-500/40 bg-red-500/10'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <Avatar name={m.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                            {m.name}
                          </p>
                          {m.attendance_category !== 'Regular' && (
                            <p className="text-[10px] text-slate-500 sm:text-[11px]">
                              {t(`members.filter${m.attendance_category}`)}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${
                          isPresent
                            ? 'bg-emerald-600 text-white'
                            : 'bg-red-600 text-white'
                        }`}
                      >
                        {isPresent ? (
                          <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        ) : (
                          <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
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
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 sm:rounded-xl sm:p-3.5">
              <label className="mb-1 block text-xs font-semibold text-amber-800 dark:text-amber-300">
                {t('members.managerNote')} *
              </label>
              <input
                type="text"
                value={managerNote}
                onChange={(e) => setManagerNote(e.target.value)}
                placeholder={t('members.managerNotePlaceholder')}
                className="h-9 w-full rounded-lg border border-amber-500/30 bg-white px-2.5 text-xs text-slate-900 dark:bg-slate-900 dark:text-white sm:min-h-[40px] sm:px-3 sm:py-1.5 sm:text-sm"
              />
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSession}
            className="h-10 w-full rounded-xl bg-teal-600 px-4 text-xs font-bold text-white shadow-md hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[50px] sm:rounded-2xl sm:px-5 sm:py-3 sm:text-sm"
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
        <div className="space-y-4 sm:space-y-5">
          <div className="flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-[11px] font-medium text-teal-800 dark:text-teal-300 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-xs">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span>{t('home.mainWorshipOnlyNote')}</span>
          </div>

          {allAlerts.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center sm:rounded-2xl sm:p-8">
              <ShieldAlert className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400 sm:h-9 sm:w-9" />
              <p className="mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 sm:text-sm">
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
