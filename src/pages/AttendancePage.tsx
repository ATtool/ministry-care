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
        ? 'text-red-600 dark:text-[#F87171]'
        : tone === 'amber'
          ? 'text-amber-600 dark:text-[#FCD34D]'
          : 'text-blue-600 dark:text-[#60A5FA]';
    const dotColor =
      tone === 'red'
        ? 'bg-[#EF4444] shadow-[0_0_8px_#EF4444]'
        : tone === 'amber'
          ? 'bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]'
          : 'bg-[#3B82F6] shadow-[0_0_8px_#3B82F6]';
    const cardGlow =
      tone === 'red'
        ? 'neon-glow-red'
        : tone === 'amber'
          ? 'neon-glow-amber'
          : 'neon-glow-blue';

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
                className={`app-section ${cardGlow} flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={item.member.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {item.member.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-500/20 bg-blue-500/10 text-[#0082E6] dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/20 dark:text-[#60A5FA]"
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:border-[#22C55E]/30 dark:bg-[#15803D]/25 dark:text-[#4ADE80]"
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-cyan-500/20 bg-cyan-500/10 text-cyan-700 dark:border-[#06B6D4]/30 dark:bg-[#06B6D4]/15 dark:text-[#2DD4BF]"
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
    <div className="space-y-2.5 lg:space-y-4">
      <ChurchSelectorBar allowAll={activeTab === 'alerts'} />

      <div className="hidden items-center justify-between lg:flex">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('attendance.title')}
        </h1>
      </div>

      {/* Segmented Underline Tabs */}
      <div className="app-section grid grid-cols-2 overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setActiveTab('take');
            if (selectedChurchId === 'all' && bundles[0]) {
              setSelectedChurchId(bundles[0].church.id);
            }
          }}
          className={`border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'take'
              ? 'border-[#22C55E] bg-emerald-500/5 text-emerald-700 dark:border-[#22C55E] dark:bg-[#15803D]/15 dark:text-[#4ADE80] dark:shadow-[inset_0_-2px_10px_-2px_rgba(34,197,94,0.45)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          {t('attendance.takeTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'alerts'
              ? 'border-[#EF4444] bg-red-500/5 text-red-600 dark:border-[#EF4444] dark:bg-[#DC2626]/15 dark:text-[#F87171] dark:shadow-[inset_0_-2px_10px_-2px_rgba(239,68,68,0.45)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          {t('attendance.alertsTab')} ({allAlerts.length})
        </button>
      </div>

      {activeTab === 'take' && takeBundle && (
        <div className="space-y-3">
          {/* Worship Switcher Pills (Teal #14B8A6 active) */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
            {worshipOptions.map((w) => {
              const active = activeWorship?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorshipId(w.id)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
                      : 'border border-slate-200/80 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8] dark:hover:text-white'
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

          {/* Date, Total & Clean Inline Headcount Sheet (Green Glow) */}
          <div className="app-section neon-glow-green overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/[0.07]">
              <div>
                <label className="mb-0.5 block text-[11px] font-medium text-slate-400 dark:text-[#94A3B8]">
                  {t('attendance.date')}
                </label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="h-8 rounded-xl border border-slate-200/80 bg-[#F1F5F9] px-2.5 text-xs font-medium text-slate-900 focus:border-[#22C55E] focus:outline-none dark:border-white/[0.09] dark:bg-[#0D0E13] dark:text-white sm:text-sm"
                />
              </div>
              <div className="text-right">
                <p className="text-[11px] text-slate-400 dark:text-[#94A3B8]">
                  {t('attendance.totalHeadcount')}
                </p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-[#4ADE80] dark:drop-shadow-[0_0_10px_rgba(34,197,94,0.4)]">
                  {adults + children + visitors}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-100 py-3 dark:divide-white/[0.07]">
              {[
                { label: t('attendance.adults'), value: adults, set: setAdults },
                { label: t('attendance.children'), value: children, set: setChildren },
                { label: t('attendance.visitors'), value: visitors, set: setVisitors },
              ].map((item) => (
                <div key={item.label} className="px-2 text-center">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                    {item.label}
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => item.set((v) => Math.max(0, v - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-[#F1F5F9] text-slate-700 active:scale-95 dark:border-white/[0.1] dark:bg-[#0D0E13] dark:text-slate-200 sm:h-8 sm:w-8"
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
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 active:scale-95 dark:bg-[#15803D]/30 dark:text-[#4ADE80] sm:h-8 sm:w-8"
                      aria-label="+"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 px-3.5 py-2.5 dark:border-white/[0.07]">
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
            <div className="neon-glow-cyan rounded-2xl border border-slate-200/70 px-3.5 py-2.5 text-xs font-medium text-[#002E6E] dark:border-white/[0.08] dark:text-[#2DD4BF]">
              {t('attendance.sessionLoaded')}
            </div>
          )}

          {/* Native Checklist Roll-Call */}
          <div className="app-section overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/[0.07]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {t('attendance.rollCall')}
              </p>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0082E6] dark:text-[#2DD4BF]">
                <input
                  type="checkbox"
                  checked={showAllCategories}
                  onChange={(e) => setShowOutstation(e.target.checked)}
                  className="accent-[#14B8A6]"
                />
                <span>{t('attendance.showOutstation')}</span>
              </label>
            </div>

            {rollCallMembers.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8] sm:text-sm">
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
                      className={`flex w-full items-center justify-between px-4 py-3 text-left transition active:bg-slate-50 dark:active:bg-white/[0.04] ${
                        isPresent
                          ? 'border-l-4 border-l-[#22C55E] dark:bg-[#15803D]/[0.08]'
                          : 'border-l-4 border-l-[#EF4444]/70 dark:bg-[#DC2626]/[0.06]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={m.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {m.name}
                            </p>
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                isPresent
                                  ? 'bg-[#22C55E] shadow-[0_0_6px_#22C55E]'
                                  : 'bg-[#EF4444] shadow-[0_0_6px_#EF4444]'
                              }`}
                            />
                          </div>
                          {m.attendance_category !== 'Regular' && (
                            <p className="text-[11px] font-medium text-[#06B6D4]">
                              {t(`members.filter${m.attendance_category}`)}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                          isPresent
                            ? 'bg-[#22C55E] text-[#080B11] shadow-[0_0_14px_rgba(34,197,94,0.5)]'
                            : 'border border-[#EF4444]/40 bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171] dark:shadow-[0_0_12px_rgba(239,68,68,0.35)]'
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
            <div className="app-section neon-glow-amber p-3.5">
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
          <div className="sticky bottom-0 z-20 rounded-2xl border border-slate-200/80 bg-white/95 p-2.5 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0D0E13]/95 lg:static lg:border-0 lg:bg-transparent lg:p-0">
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

      {activeTab === 'alerts' && (
        <div className="space-y-3">
          <div className="neon-glow-blue flex items-center gap-2 rounded-2xl border border-slate-200/70 px-3.5 py-2.5 text-xs font-medium text-[#002E6E] dark:border-white/[0.08] dark:text-[#60A5FA]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#3B82F6]" />
            <span>{t('home.mainWorshipOnlyNote')}</span>
          </div>

          {allAlerts.length === 0 ? (
            <div className="app-section neon-glow-green p-8 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-[#22C55E]" />
              <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200 sm:text-sm">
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
