import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import {
  deleteHouseVisitDirect,
  logHouseVisitDirect,
  proposeHouseVisit,
} from '../services/visits';
import {
  VISIT_PURPOSES,
  type HouseVisit,
  type VisitPurpose,
} from '../types';
import {
  computeVisitReminders,
  makeMemberMapsLink,
  makeTelLink,
  makeWhatsAppLink,
  todayISO,
} from '../utils/helpers';

type VisitsTab = 'needs' | 'history' | 'log';

export const VisitsPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    bundles,
    selectedChurchId,
    firebaseUser,
    profile,
    showToast,
  } = useApp();

  const initialTab = (searchParams.get('tab') as VisitsTab) || 'needs';
  const [activeTab, setActiveTab] = useState<VisitsTab>(
    ['needs', 'history', 'log'].includes(initialTab) ? initialTab : 'needs'
  );

  // Quick Log Visit state
  const [logChurchId, setLogChurchId] = useState('');
  const [logMemberId, setLogMemberId] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [visitDate, setVisitDate] = useState(todayISO());
  const [purpose, setPurpose] = useState<VisitPurpose>('Regular Visit');
  const [notes, setNotes] = useState('');
  const [nextFollowupDate, setNextFollowupDate] = useState('');
  const [managerNote, setManagerNote] = useState('');
  const [saving, setSaving] = useState(false);

  // History filters
  const [historyPurpose, setHistoryPurpose] = useState<string>('All');
  const [historyStart, setHistoryStart] = useState('');
  const [historyEnd, setHistoryEnd] = useState('');

  // Handle deep links (?tab=log&churchId=...&memberId=...&purpose=...)
  useEffect(() => {
    const qTab = searchParams.get('tab') as VisitsTab | null;
    const qChurch = searchParams.get('churchId');
    const qMember = searchParams.get('memberId');
    const qPurpose = searchParams.get('purpose') as VisitPurpose | null;
    if (qTab && ['needs', 'history', 'log'].includes(qTab)) {
      setActiveTab(qTab);
    }
    if (qChurch) setLogChurchId(qChurch);
    if (qMember) setLogMemberId(qMember);
    if (qPurpose && VISIT_PURPOSES.includes(qPurpose)) setPurpose(qPurpose);
  }, [searchParams]);

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  useEffect(() => {
    if (!logChurchId && scopedBundles.length > 0) {
      setLogChurchId(scopedBundles[0].church.id);
    }
  }, [logChurchId, scopedBundles]);

  const { overdueList, dueSoonList } = useMemo(() => {
    const overdue: ReturnType<typeof computeVisitReminders>['overdue'] = [];
    const dueSoon: ReturnType<typeof computeVisitReminders>['dueSoon'] = [];
    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_visits) continue;
      const res = computeVisitReminders(b.members, b.church.id, b.church.name);
      overdue.push(...res.overdue);
      dueSoon.push(...res.dueSoon);
    }
    return { overdueList: overdue, dueSoonList: dueSoon };
  }, [scopedBundles]);

  const historyVisits = useMemo(() => {
    const items: (HouseVisit & { churchId: string; churchName: string; isOwner: boolean })[] =
      [];
    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_visits) continue;
      for (const v of b.visits) {
        if (historyPurpose !== 'All' && v.purpose !== historyPurpose) continue;
        if (historyStart && v.visit_date < historyStart) continue;
        if (historyEnd && v.visit_date > historyEnd) continue;
        items.push({
          ...v,
          churchId: b.church.id,
          churchName: b.church.name,
          isOwner: b.myRole === 'Owner',
        });
      }
    }
    return items.sort((a, b) => b.visit_date.localeCompare(a.visit_date));
  }, [scopedBundles, historyPurpose, historyStart, historyEnd]);

  const activeLogBundle = useMemo(
    () => bundles.find((b) => b.church.id === logChurchId) || scopedBundles[0] || null,
    [bundles, logChurchId, scopedBundles]
  );

  const filteredLogMembers = useMemo(() => {
    if (!activeLogBundle) return [];
    const q = memberQuery.trim().toLowerCase();
    return activeLogBundle.members.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.village.toLowerCase().includes(q)
    );
  }, [activeLogBundle, memberQuery]);

  const selectedLogMember = useMemo(() => {
    if (!activeLogBundle || !logMemberId) return null;
    return activeLogBundle.members.find((m) => m.id === logMemberId) || null;
  }, [activeLogBundle, logMemberId]);

  const openQuickLogFor = (churchId: string, memberId: string, presetPurpose: VisitPurpose = 'Regular Visit') => {
    setLogChurchId(churchId);
    setLogMemberId(memberId);
    setPurpose(presetPurpose);
    setVisitDate(todayISO());
    setNotes('');
    setNextFollowupDate('');
    setActiveTab('log');
    setSearchParams({ tab: 'log' });
  };

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLogBundle || !selectedLogMember || !firebaseUser) return;

    const isOwner = activeLogBundle.myRole === 'Owner';
    if (!isOwner && !managerNote.trim()) {
      showToast(t('members.managerNote'), 'error');
      return;
    }

    setSaving(true);
    try {
      const input = {
        member_id: selectedLogMember.id,
        member_name: selectedLogMember.name,
        visit_date: visitDate,
        purpose,
        notes,
        next_followup_date: nextFollowupDate,
      };
      if (isOwner) {
        await logHouseVisitDirect({
          churchId: activeLogBundle.church.id,
          input,
          loggedByUid: firebaseUser.uid,
          loggedByName: profile?.display_name || firebaseUser.displayName || 'Pastor',
          currentMemberLastVisit: selectedLogMember.last_visit_date,
        });
        showToast(t('common.saved'));
      } else {
        await proposeHouseVisit({
          churchId: activeLogBundle.church.id,
          churchName: activeLogBundle.church.name,
          input,
          submittedByUid: firebaseUser.uid,
          submittedByName: profile?.display_name || firebaseUser.displayName || 'Manager',
          submittedByRole: activeLogBundle.myRole,
          managerNote,
        });
        showToast(t('common.submittedForApproval'));
      }
      setNotes('');
      setNextFollowupDate('');
      setManagerNote('');
      setLogMemberId('');
      setActiveTab('history');
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVisit = async (churchId: string, visitId: string) => {
    if (!window.confirm(t('visits.deleteConfirm'))) return;
    try {
      await deleteHouseVisitDirect(churchId, visitId);
      showToast(t('common.saved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <ChurchSelectorBar />

      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
          {t('visits.title')}
        </h1>
      </div>

      {/* 3 Clean Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827] sm:gap-2 sm:rounded-2xl sm:p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('needs')}
          className={`h-8 rounded-lg px-2 text-xs font-semibold transition sm:min-h-[42px] sm:rounded-xl sm:py-2 sm:text-sm ${
            activeTab === 'needs'
              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {t('visits.needsVisitTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`h-8 rounded-lg px-2 text-xs font-semibold transition sm:min-h-[42px] sm:rounded-xl sm:py-2 sm:text-sm ${
            activeTab === 'history'
              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {t('visits.historyTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('log')}
          className={`h-8 rounded-lg px-2 text-xs font-semibold transition sm:min-h-[42px] sm:rounded-xl sm:py-2 sm:text-sm ${
            activeTab === 'log'
              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {t('visits.quickLogTab')}
        </button>
      </div>

      {/* Tab 1: Needs Visit */}
      {activeTab === 'needs' && (
        <div className="space-y-4 sm:space-y-5">
          {overdueList.length === 0 && dueSoonList.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center sm:rounded-2xl sm:p-6">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400 sm:h-9 sm:w-9" />
              <p className="mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 sm:text-sm">
                {t('visits.allCaughtUp')}
              </p>
            </div>
          ) : (
            <>
              {overdueList.length > 0 && (
                <div className="space-y-2 sm:space-y-2.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400 sm:text-xs">
                    {t('visits.overdueSection')} ({overdueList.length})
                  </h2>
                  <div className="space-y-2 sm:space-y-2.5">
                    {overdueList.map((item) => {
                      const waPhone = item.member.whatsapp || item.member.phone;
                      return (
                        <div
                          key={`${item.churchId}_${item.member.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/25 bg-white p-3 dark:bg-[#111827] sm:gap-3 sm:rounded-2xl sm:p-4"
                        >
                          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                            <Avatar name={item.member.name} />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                                {item.member.name}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] sm:gap-2 sm:text-xs">
                                <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-semibold text-red-700 dark:text-red-300 sm:px-2.5">
                                  {item.daysSince === null
                                    ? t('visits.notYetVisited')
                                    : t('common.daysAgo', { count: item.daysSince })}
                                </span>
                                {scopedBundles.length > 1 && (
                                  <span className="text-slate-500">{item.churchName}</span>
                                )}
                              </div>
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
                                href={makeWhatsAppLink(waPhone)}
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
                              onClick={() => openQuickLogFor(item.churchId, item.member.id)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-600 px-2.5 text-[11px] font-semibold text-white dark:bg-teal-500 dark:text-slate-950 sm:min-h-[44px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                            >
                              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              <span>{t('members.logVisit')}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {dueSoonList.length > 0 && (
                <div className="space-y-2 sm:space-y-2.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 sm:text-xs">
                    {t('visits.dueSoonSection')} ({dueSoonList.length})
                  </h2>
                  <div className="space-y-2 sm:space-y-2.5">
                    {dueSoonList.map((item) => {
                      const waPhone = item.member.whatsapp || item.member.phone;
                      return (
                        <div
                          key={`${item.churchId}_${item.member.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-white p-3 dark:bg-[#111827] sm:gap-3 sm:rounded-2xl sm:p-4"
                        >
                          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                            <Avatar name={item.member.name} />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                                {item.member.name}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] sm:gap-2 sm:text-xs">
                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300 sm:px-2.5">
                                  {t('common.daysAgo', { count: item.daysSince ?? 0 })}
                                </span>
                                {scopedBundles.length > 1 && (
                                  <span className="text-slate-500">{item.churchName}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 sm:gap-2">
                            {item.member.phone && (
                              <a
                                href={makeTelLink(item.member.phone)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 sm:h-11 sm:w-11 sm:rounded-xl"
                              >
                                <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </a>
                            )}
                            {waPhone && (
                              <a
                                href={makeWhatsAppLink(waPhone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 sm:h-11 sm:w-11 sm:rounded-xl"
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
                              onClick={() => openQuickLogFor(item.churchId, item.member.id)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-600 px-2.5 text-[11px] font-semibold text-white dark:bg-teal-500 dark:text-slate-950 sm:min-h-[44px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                            >
                              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              <span>{t('members.logVisit')}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 2: Visit History */}
      {activeTab === 'history' && (
        <div className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:grid-cols-3 sm:gap-3 sm:rounded-2xl sm:p-4">
            <select
              value={historyPurpose}
              onChange={(e) => setHistoryPurpose(e.target.value)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
            >
              <option value="All">{t('common.all')}</option>
              {VISIT_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {t(`visits.purposes.${p}`)}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:gap-3">
              <input
                type="date"
                value={historyStart}
                onChange={(e) => setHistoryStart(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
              />
              <input
                type="date"
                value={historyEnd}
                onChange={(e) => setHistoryEnd(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
              />
            </div>
          </div>

          {historyVisits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-[#111827] sm:rounded-2xl sm:p-8">
              <HeartHandshake className="mx-auto h-8 w-8 text-slate-400 sm:h-9 sm:w-9" />
              <p className="mt-2 text-xs text-slate-500 sm:text-sm">{t('visits.noHistory')}</p>
            </div>
          ) : (
            <div className="space-y-2 sm:space-y-3">
              {historyVisits.map((v) => (
                <div
                  key={`${v.churchId}_${v.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4"
                >
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                          {v.member_name}
                        </span>
                        <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:text-teal-300 sm:px-2.5 sm:text-[11px]">
                          {t(`visits.purposes.${v.purpose}`)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                        {v.visit_date}
                        {scopedBundles.length > 1 ? ` • ${v.churchName}` : ''}
                        {v.logged_by_name ? ` • ${v.logged_by_name}` : ''}
                      </p>
                    </div>
                    {v.isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVisit(v.churchId, v.id)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 sm:p-2"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                    )}
                  </div>
                  {v.notes && (
                    <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300 sm:mt-2 sm:text-sm">
                      {v.notes}
                    </p>
                  )}
                  {v.next_followup_date && (
                    <p className="mt-1.5 text-[11px] font-medium text-blue-600 dark:text-blue-400 sm:mt-2 sm:text-xs">
                      {t('visits.nextFollowup')}: {v.next_followup_date}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Quick Log Visit */}
      {activeTab === 'log' && (
        <form
          onSubmit={handleSaveVisit}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:space-y-4 sm:rounded-2xl sm:p-5"
        >
          {bundles.length > 1 && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t('visits.selectChurch')}
              </label>
              <select
                value={activeLogBundle?.church.id || ''}
                onChange={(e) => {
                  setLogChurchId(e.target.value);
                  setLogMemberId('');
                }}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              >
                {bundles.map((b) => (
                  <option key={b.church.id} value={b.church.id}>
                    {b.church.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t('visits.selectMember')} *
            </label>
            <input
              type="text"
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              placeholder={t('common.search')}
              className="mb-1.5 h-8 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:mb-2 sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
            />
            <select
              required
              value={logMemberId}
              onChange={(e) => setLogMemberId(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
            >
              <option value="">-- {t('visits.selectMember')} --</option>
              {filteredLogMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.village ? `(${m.village})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t('visits.visitDate')}
              </label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t('visits.nextFollowup')}
              </label>
              <input
                type="date"
                value={nextFollowupDate}
                onChange={(e) => setNextFollowupDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400 sm:mb-2">
              {t('visits.purpose')}
            </label>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {VISIT_PURPOSES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPurpose(p)}
                  className={`h-7 rounded-full px-2.5 text-[11px] font-semibold transition sm:min-h-[38px] sm:px-3.5 sm:py-1.5 sm:text-xs ${
                    purpose === p
                      ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t(`visits.purposes.${p}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t('visits.notes')}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:rounded-xl sm:px-3 sm:text-sm"
            />
          </div>

          {activeLogBundle && activeLogBundle.myRole !== 'Owner' && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 sm:rounded-xl sm:p-3.5">
              <label className="mb-1 block text-xs font-semibold text-amber-800 dark:text-amber-300">
                {t('members.managerNote')} *
              </label>
              <input
                type="text"
                required
                value={managerNote}
                onChange={(e) => setManagerNote(e.target.value)}
                placeholder={t('members.managerNotePlaceholder')}
                className="h-9 w-full rounded-lg border border-amber-500/30 bg-white px-2.5 text-xs text-slate-900 dark:bg-slate-900 dark:text-white sm:min-h-[40px] sm:px-3 sm:py-1.5 sm:text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !selectedLogMember}
            className="h-10 w-full rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[48px] sm:px-5 sm:py-3 sm:text-sm"
          >
            {saving
              ? t('common.loading')
              : activeLogBundle?.myRole === 'Owner'
                ? t('visits.saveVisit')
                : t('common.submitForApproval')}
          </button>
        </form>
      )}
    </div>
  );
};
