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
  computeFamilyVisitReminders,
  groupMembersByFamily,
  makeTelLink,
  makeWhatsAppLink,
  todayISO,
  type FamilyGroup,
  type FamilyVisitReminderItem,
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

  // Quick Log Visit state (Family-level)
  const [logChurchId, setLogChurchId] = useState('');
  const [logFamilyKey, setLogFamilyKey] = useState('');
  const [familyQuery, setFamilyQuery] = useState('');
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

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  useEffect(() => {
    if (!logChurchId && scopedBundles.length > 0) {
      setLogChurchId(scopedBundles[0].church.id);
    }
  }, [logChurchId, scopedBundles]);

  const activeLogBundle = useMemo(
    () =>
      bundles.find((b) => b.church.id === logChurchId) ||
      scopedBundles[0] ||
      null,
    [bundles, logChurchId, scopedBundles]
  );

  const activeFamilies = useMemo(() => {
    if (!activeLogBundle) return [];
    return groupMembersByFamily(activeLogBundle.members);
  }, [activeLogBundle]);

  // Handle deep links (?tab=log&churchId=...&familyId=...&memberId=...&purpose=...)
  useEffect(() => {
    const qTab = searchParams.get('tab') as VisitsTab | null;
    const qChurch = searchParams.get('churchId');
    const qFamily = searchParams.get('familyId');
    const qMember = searchParams.get('memberId');
    const qPurpose = searchParams.get('purpose') as VisitPurpose | null;
    if (qTab && ['needs', 'history', 'log'].includes(qTab)) {
      setActiveTab(qTab);
    }
    if (qChurch) setLogChurchId(qChurch);
    if (qPurpose && VISIT_PURPOSES.includes(qPurpose)) setPurpose(qPurpose);

    const targetBundle =
      (qChurch && bundles.find((b) => b.church.id === qChurch)) ||
      activeLogBundle;
    if (targetBundle && (qFamily || qMember)) {
      const fams = groupMembersByFamily(targetBundle.members);
      const matched =
        (qFamily &&
          fams.find(
            (f) => f.familyId === qFamily || f.familyKey === qFamily
          )) ||
        (qMember &&
          fams.find((f) => f.members.some((m) => m.id === qMember)));
      if (matched) {
        setLogFamilyKey(matched.familyKey);
      }
    }
  }, [searchParams, bundles, activeLogBundle]);

  const { overdueList, dueSoonList } = useMemo(() => {
    const overdue: FamilyVisitReminderItem[] = [];
    const dueSoon: FamilyVisitReminderItem[] = [];
    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_visits) continue;
      const res = computeFamilyVisitReminders(
        b.members,
        b.church.id,
        b.church.name
      );
      overdue.push(...res.overdue);
      dueSoon.push(...res.dueSoon);
    }
    return { overdueList: overdue, dueSoonList: dueSoon };
  }, [scopedBundles]);

  const historyVisits = useMemo(() => {
    const items: (HouseVisit & {
      churchId: string;
      churchName: string;
      isOwner: boolean;
    })[] = [];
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

  const filteredLogFamilies = useMemo(() => {
    const q = familyQuery.trim().toLowerCase();
    if (!q) return activeFamilies;
    return activeFamilies.filter(
      (f) =>
        f.headName.toLowerCase().includes(q) ||
        f.address.toLowerCase().includes(q) ||
        f.members.some((m) => m.name.toLowerCase().includes(q))
    );
  }, [activeFamilies, familyQuery]);

  const selectedLogFamily: FamilyGroup | null = useMemo(() => {
    if (!logFamilyKey) return null;
    return activeFamilies.find((f) => f.familyKey === logFamilyKey) || null;
  }, [activeFamilies, logFamilyKey]);

  const openQuickLogForFamily = (
    churchId: string,
    familyKey: string,
    presetPurpose: VisitPurpose = 'Regular Visit'
  ) => {
    setLogChurchId(churchId);
    setLogFamilyKey(familyKey);
    setPurpose(presetPurpose);
    setVisitDate(todayISO());
    setNotes('');
    setNextFollowupDate('');
    setActiveTab('log');
    setSearchParams({ tab: 'log' });
  };

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLogBundle || !selectedLogFamily || !firebaseUser) return;

    const isOwner = activeLogBundle.myRole === 'Owner';
    if (!isOwner && !managerNote.trim()) {
      showToast(t('members.managerNote'), 'error');
      return;
    }

    const familyDisplayName = selectedLogFamily.isMultiMember
      ? t('family.familyTitle', { name: selectedLogFamily.headName })
      : selectedLogFamily.headName;

    setSaving(true);
    try {
      const input = {
        family_id: selectedLogFamily.familyId,
        family_name: familyDisplayName,
        member_id: selectedLogFamily.headMember.id,
        member_name: familyDisplayName,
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
          loggedByName:
            profile?.display_name || firebaseUser.displayName || 'Pastor',
          householdMembers: selectedLogFamily.members.map((m) => ({
            id: m.id,
            last_visit_date: m.last_visit_date,
          })),
        });
        showToast(t('common.saved'));
      } else {
        await proposeHouseVisit({
          churchId: activeLogBundle.church.id,
          churchName: activeLogBundle.church.name,
          input,
          familyMemberIds: selectedLogFamily.members.map((m) => m.id),
          submittedByUid: firebaseUser.uid,
          submittedByName:
            profile?.display_name || firebaseUser.displayName || 'Manager',
          submittedByRole: activeLogBundle.myRole,
          managerNote,
        });
        showToast(t('common.submittedForApproval'));
      }
      setNotes('');
      setNextFollowupDate('');
      setManagerNote('');
      setLogFamilyKey('');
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

  const renderFamilyReminderCard = (
    item: FamilyVisitReminderItem,
    tone: 'red' | 'amber'
  ) => {
    const familyTitle = item.isMultiMember
      ? t('family.familyTitle', { name: item.headName })
      : item.headName;
    const isRed = tone === 'red';

    return (
      <div
        key={`${item.churchId}_${item.familyKey}`}
        className={`app-section ${isRed ? 'neon-glow-red' : 'neon-glow-amber'} flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={item.headName} size="sm" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {familyTitle}
              </p>
              {item.memberCount > 1 && (
                <span className="rounded-full border border-white/10 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-[#0D0E13] dark:text-[#94A3B8]">
                  {t('church.membersCount', { count: item.memberCount })}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-[#94A3B8]">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  isRed
                    ? 'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]'
                    : 'bg-amber-500/12 text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isRed ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'
                  }`}
                />
                {item.daysSince === null
                  ? t('visits.notYetVisited')
                  : t('common.daysAgo', { count: item.daysSince })}
              </span>
              {scopedBundles.length > 1 && (
                <span className="text-[#3B82F6] dark:text-[#60A5FA]">
                  • {item.churchName}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {item.phone && (
            <a
              href={makeTelLink(item.phone)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-500/20 bg-blue-500/10 text-[#0082E6] dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/20 dark:text-[#60A5FA]"
              aria-label={t('common.call')}
            >
              <Phone className="h-3.5 w-3.5" />
            </a>
          )}
          {item.whatsapp && (
            <a
              href={makeWhatsAppLink(item.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:border-[#22C55E]/30 dark:bg-[#15803D]/25 dark:text-[#4ADE80]"
              aria-label={t('common.whatsapp')}
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          )}
          {item.mapsUrl && (
            <a
              href={item.mapsUrl}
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
            onClick={() => openQuickLogForFamily(item.churchId, item.familyKey)}
            className="ml-0.5 inline-flex h-7 items-center gap-1 rounded-full bg-[#F59E0B] px-2.5 text-[11px] font-semibold text-[#080B11] shadow-[0_0_12px_-2px_rgba(245,158,11,0.45)] transition active:scale-95 sm:h-8 sm:px-3"
          >
            <Plus className="h-3 w-3" />
            <span className="hidden sm:inline">{t('visits.logFamilyVisit')}</span>
            <span className="sm:hidden">{t('members.logVisit')}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2.5 lg:space-y-4">
      <ChurchSelectorBar />

      <div className="hidden items-center justify-between gap-2 lg:flex">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('visits.title')}
        </h1>
      </div>

      {/* Segmented Tabs with Bright Bottom Highlight Lines */}
      <div className="app-section grid grid-cols-3 overflow-hidden">
        <button
          type="button"
          onClick={() => setActiveTab('needs')}
          className={`border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'needs'
              ? 'border-[#0082E6] bg-[#0082E6]/5 text-[#0082E6] dark:border-[#06B6D4] dark:bg-[#06B6D4]/10 dark:text-[#2DD4BF] dark:shadow-[inset_0_-2px_10px_-2px_rgba(6,182,212,0.45)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          {t('visits.needsVisitTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'history'
              ? 'border-[#0082E6] bg-[#0082E6]/5 text-[#0082E6] dark:border-[#06B6D4] dark:bg-[#06B6D4]/10 dark:text-[#2DD4BF] dark:shadow-[inset_0_-2px_10px_-2px_rgba(6,182,212,0.45)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          {t('visits.historyTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('log')}
          className={`border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'log'
              ? 'border-[#F59E0B] bg-amber-500/5 text-amber-700 dark:border-[#F59E0B] dark:bg-[#D97706]/10 dark:text-[#FCD34D] dark:shadow-[inset_0_-2px_10px_-2px_rgba(245,158,11,0.45)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          {t('visits.quickLogTab')}
        </button>
      </div>

      {/* Tab 1: Needs Visit (Family-Grouped) */}
      {activeTab === 'needs' && (
        <div className="space-y-3">
          {overdueList.length === 0 && dueSoonList.length === 0 ? (
            <div className="app-section neon-glow-green p-8 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#22C55E]" />
              <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200 sm:text-sm">
                {t('visits.allCaughtUp')}
              </p>
            </div>
          ) : (
            <>
              {overdueList.length > 0 && (
                <div className="space-y-2">
                  <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-red-600 dark:text-[#F87171]">
                    <span className="h-2 w-2 rounded-full bg-[#EF4444] shadow-[0_0_8px_#EF4444]" />
                    {t('visits.overdueSection')} ({overdueList.length})
                  </h2>
                  <div className="space-y-2">
                    {overdueList.map((item) =>
                      renderFamilyReminderCard(item, 'red')
                    )}
                  </div>
                </div>
              )}

              {dueSoonList.length > 0 && (
                <div className="space-y-2">
                  <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-[#FCD34D]">
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]" />
                    {t('visits.dueSoonSection')} ({dueSoonList.length})
                  </h2>
                  <div className="space-y-2">
                    {dueSoonList.map((item) =>
                      renderFamilyReminderCard(item, 'amber')
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 2: Visit History */}
      {activeTab === 'history' && (
        <div className="space-y-2.5">
          <div className="app-section grid grid-cols-1 gap-2 p-3 sm:grid-cols-3 sm:gap-3">
            <select
              value={historyPurpose}
              onChange={(e) => setHistoryPurpose(e.target.value)}
              className="app-input"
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
                className="app-input px-2"
              />
              <input
                type="date"
                value={historyEnd}
                onChange={(e) => setHistoryEnd(e.target.value)}
                className="app-input px-2"
              />
            </div>
          </div>

          {historyVisits.length === 0 ? (
            <div className="app-section p-8 text-center">
              <HeartHandshake className="mx-auto h-8 w-8 text-slate-300 dark:text-[#06B6D4]/50" />
              <p className="mt-2 text-xs text-slate-500 dark:text-[#94A3B8] sm:text-sm">
                {t('visits.noHistory')}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {historyVisits.map((v) => (
                <div
                  key={`${v.churchId}_${v.id}`}
                  className="app-section neon-glow-blue px-4 py-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {v.family_name || v.member_name}
                        </span>
                        <span className="rounded-full border border-[#06B6D4]/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0070CC] dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF]">
                          {t(`visits.purposes.${v.purpose}`)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                        {v.visit_date}
                        {scopedBundles.length > 1 ? ` • ${v.churchName}` : ''}
                        {v.logged_by_name ? ` • ${v.logged_by_name}` : ''}
                      </p>
                    </div>
                    {v.isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVisit(v.churchId, v.id)}
                        className="rounded-full p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-[#EF4444]"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {v.notes && (
                    <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-200 sm:text-sm">
                      {v.notes}
                    </p>
                  )}
                  {v.next_followup_date && (
                    <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-[#D97706]/20 dark:text-[#FCD34D]">
                      {t('visits.nextFollowup')}: {v.next_followup_date}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Quick Log Visit (Family-level batch update) */}
      {activeTab === 'log' && (
        <form
          onSubmit={handleSaveVisit}
          className="app-section neon-glow-amber space-y-3.5 p-4 sm:p-5"
        >
          {bundles.length > 1 && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('visits.selectChurch')}
              </label>
              <select
                value={activeLogBundle?.church.id || ''}
                onChange={(e) => {
                  setLogChurchId(e.target.value);
                  setLogFamilyKey('');
                }}
                className="app-input"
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
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('visits.selectFamily')} *
            </label>
            <input
              type="text"
              value={familyQuery}
              onChange={(e) => setFamilyQuery(e.target.value)}
              placeholder={t('common.search')}
              className="app-input mb-2"
            />
            <select
              required
              value={logFamilyKey}
              onChange={(e) => setLogFamilyKey(e.target.value)}
              className="app-input"
            >
              <option value="">-- {t('visits.selectFamily')} --</option>
              {filteredLogFamilies.map((f) => {
                const label = f.isMultiMember
                  ? `${t('family.familyTitle', { name: f.headName })} (${f.members.length})`
                  : f.headName;
                return (
                  <option key={f.familyKey} value={f.familyKey}>
                    {label}
                  </option>
                );
              })}
            </select>
            {selectedLogFamily && selectedLogFamily.members.length > 1 && (
              <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-[#FCD34D]">
                {t('visits.familyBatchHint', {
                  count: selectedLogFamily.members.length,
                })}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('visits.visitDate')}
              </label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="app-input px-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('visits.nextFollowup')}
              </label>
              <input
                type="date"
                value={nextFollowupDate}
                onChange={(e) => setNextFollowupDate(e.target.value)}
                className="app-input px-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('visits.purpose')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {VISIT_PURPOSES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPurpose(p)}
                  className={`h-8 rounded-full px-3.5 text-xs font-semibold transition ${
                    purpose === p
                      ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                      : 'border border-slate-200/70 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {t(`visits.purposes.${p}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('visits.notes')}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="app-textarea"
            />
          </div>

          {activeLogBundle && activeLogBundle.myRole !== 'Owner' && (
            <div className="neon-glow-amber rounded-2xl p-3">
              <label className="mb-1 block text-xs font-semibold text-amber-700 dark:text-[#FCD34D]">
                {t('members.managerNote')} *
              </label>
              <input
                type="text"
                required
                value={managerNote}
                onChange={(e) => setManagerNote(e.target.value)}
                placeholder={t('members.managerNotePlaceholder')}
                className="app-input"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !selectedLogFamily}
            className="app-btn-primary h-10 w-full text-sm sm:h-11"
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
