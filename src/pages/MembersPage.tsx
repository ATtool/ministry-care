import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import { FamilyMemberFormModal } from '../components/FamilyMemberFormModal';
import { deleteMemberDirect } from '../services/members';
import type {
  AttendanceCategory,
  ChurchDataBundle,
  FamilyRole,
  Member,
} from '../types';
import {
  getMemberFamilyKey,
  getMemberMapsLink,
  getMemberMarriageDate,
  getUpcomingSpecialDays,
  groupMembersByFamily,
  makeTelLink,
  makeWhatsAppLink,
  type FamilyGroup,
} from '../utils/helpers';

type FilterChip = 'All' | 'Regular' | 'Outstation' | 'Inactive' | 'SpecialDays';

export const MembersPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, selectedChurchId, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [filterChip, setFilterChip] = useState<FilterChip>('All');

  // Form Modal states
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<{
    member: Member;
    bundle: ChurchDataBundle;
  } | null>(null);
  const [targetFamily, setTargetFamily] = useState<{
    family: FamilyGroup;
    bundle: ChurchDataBundle;
  } | null>(null);

  // Profile Modal
  const [profileItem, setProfileItem] = useState<{
    member: Member;
    bundle: ChurchDataBundle;
  } | null>(null);

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  const specialDayMemberIds = useMemo(() => {
    const all = scopedBundles.flatMap((b) =>
      b.members.map((m) => ({
        member: m,
        churchId: b.church.id,
        churchName: b.church.name,
      }))
    );
    return new Set(getUpcomingSpecialDays(all, 30).map((s) => s.member.id));
  }, [scopedBundles]);

  const familyCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result: {
      family: FamilyGroup;
      visibleMembers: Member[];
      bundle: ChurchDataBundle;
    }[] = [];

    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_members) continue;
      const groups = groupMembersByFamily(b.members);

      for (const fam of groups) {
        const matchesChip = (m: Member) => {
          if (filterChip === 'All') return true;
          if (filterChip === 'Regular') return m.attendance_category === 'Regular';
          if (filterChip === 'Outstation')
            return m.attendance_category === 'Outstation';
          if (filterChip === 'Inactive') return m.attendance_category === 'Inactive';
          if (filterChip === 'SpecialDays') return specialDayMemberIds.has(m.id);
          return true;
        };

        const chipMatchingMembers = fam.members.filter(matchesChip);
        if (chipMatchingMembers.length === 0) continue;

        if (q) {
          const familyHit =
            fam.headName.toLowerCase().includes(q) ||
            fam.address.toLowerCase().includes(q) ||
            fam.rawLocation.toLowerCase().includes(q) ||
            fam.members.some(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                m.phone.toLowerCase().includes(q) ||
                m.whatsapp.toLowerCase().includes(q) ||
                m.family_head.toLowerCase().includes(q)
            );
          if (!familyHit) continue;
        }

        result.push({
          family: fam,
          visibleMembers: filterChip === 'All' ? fam.members : chipMatchingMembers,
          bundle: b,
        });
      }
    }

    return result.sort((a, b) =>
      a.family.headName.localeCompare(b.family.headName)
    );
  }, [scopedBundles, filterChip, search, specialDayMemberIds]);

  const totalDisplayedMembers = useMemo(
    () => familyCards.reduce((acc, fc) => acc + fc.visibleMembers.length, 0),
    [familyCards]
  );

  const canAddAny = useMemo(
    () =>
      bundles.some(
        (b) => b.myRole === 'Owner' || b.myPermissions.can_propose_member_edits
      ),
    [bundles]
  );

  const openAddFamilyModal = () => {
    setEditingMember(null);
    setTargetFamily(null);
    setFormOpen(true);
  };

  const openAddToFamilyModal = (
    family: FamilyGroup,
    bundle: ChurchDataBundle
  ) => {
    setEditingMember(null);
    setTargetFamily({ family, bundle });
    setFormOpen(true);
  };

  const openEditModal = (member: Member, bundle: ChurchDataBundle) => {
    setTargetFamily(null);
    setEditingMember({ member, bundle });
    setFormOpen(true);
  };

  const handleDeleteMember = async (member: Member, bundle: ChurchDataBundle) => {
    if (bundle.myRole !== 'Owner') return;
    if (!window.confirm(t('members.deleteConfirm', { name: member.name }))) return;
    try {
      await deleteMemberDirect(bundle.church.id, member.id);
      setProfileItem(null);
      showToast(t('common.saved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    }
  };

  const categoryBadge = (cat: AttendanceCategory) => {
    if (cat === 'Regular') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-[#15803D]/25 dark:text-[#4ADE80]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] shadow-[0_0_6px_#22C55E]" />
          {t('members.filterRegular')}
        </span>
      );
    }
    if (cat === 'Outstation') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#06B6D4]/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-700 dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4] shadow-[0_0_6px_#06B6D4]" />
          {t('members.filterOutstation')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/60 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/[0.06] dark:text-[#94A3B8]">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
        {t('members.filterInactive')}
      </span>
    );
  };

  const roleBadge = (role?: FamilyRole) => {
    if (!role) return null;
    const style =
      role === 'Head'
        ? 'border-[#3B82F6]/30 bg-blue-500/10 text-blue-700 dark:bg-[#2563EB]/25 dark:text-[#60A5FA]'
        : role === 'Spouse'
          ? 'border-[#F59E0B]/30 bg-amber-500/10 text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]'
          : 'border-[#06B6D4]/30 bg-cyan-500/10 text-cyan-700 dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF]';
    return (
      <span
        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style}`}
      >
        {t(`family.roles.${role}`)}
      </span>
    );
  };

  const filterOptions: { key: FilterChip; label: string }[] = [
    { key: 'All', label: t('members.filterAll') },
    { key: 'Regular', label: t('members.filterRegular') },
    { key: 'Outstation', label: t('members.filterOutstation') },
    { key: 'Inactive', label: t('members.filterInactive') },
    { key: 'SpecialDays', label: t('members.filterSpecialDays') },
  ];

  // Linked data for Profile Modal
  const profileFamilyMembers = useMemo(() => {
    if (!profileItem) return [];
    const targetKey = getMemberFamilyKey(profileItem.member);
    return profileItem.bundle.members.filter(
      (m) =>
        m.id !== profileItem.member.id && getMemberFamilyKey(m) === targetKey
    );
  }, [profileItem]);

  const profileVisits = useMemo(() => {
    if (!profileItem) return [];
    const famId = profileItem.member.family_id?.trim();
    return profileItem.bundle.visits
      .filter(
        (v) =>
          v.member_id === profileItem.member.id ||
          (famId && v.family_id === famId)
      )
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date));
  }, [profileItem]);

  const profileAttendance = useMemo(() => {
    if (!profileItem) return [];
    return profileItem.bundle.sessions
      .filter((s) => s.member_statuses && s.member_statuses[profileItem.member.id])
      .slice(0, 8);
  }, [profileItem]);

  return (
    <div className="space-y-3 lg:space-y-4">
      <ChurchSelectorBar />

      {/* Desktop Header */}
      <div className="hidden items-center justify-between gap-2 lg:flex">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {t('members.title')}
          </h1>
          <span className="rounded-full bg-[#06B6D4]/15 px-2.5 py-0.5 text-xs font-semibold text-[#0082E6] dark:text-[#2DD4BF]">
            {familyCards.length} {t('family.familiesLabel')} • {totalDisplayedMembers}
          </span>
        </div>
        {canAddAny && (
          <button
            type="button"
            onClick={openAddFamilyModal}
            className="app-btn-primary h-9 px-4 text-xs"
          >
            <Plus className="h-4 w-4" />
            <span>{t('family.addFamilyOrMember')}</span>
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="app-section neon-glow-cyan space-y-2.5 px-3.5 py-3 lg:p-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#06B6D4]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('members.searchPlaceholder')}
            className="app-input h-9 rounded-2xl pl-10 pr-4 text-xs sm:text-sm"
          />
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterChip(opt.key)}
              className={`h-7 shrink-0 rounded-full px-3.5 text-[11px] font-semibold transition ${
                filterChip === opt.key
                  ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.55)]'
                  : 'border border-slate-200/70 text-slate-500 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8] dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Family-Grouped Directory Cards */}
      {familyCards.length === 0 ? (
        <div className="app-section p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-300 dark:text-[#06B6D4]/50" />
          <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-white">
            {t('members.emptyTitle')}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
            {t('members.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {familyCards.map(({ family, visibleMembers, bundle }) => {
            const hasRegular = visibleMembers.some(
              (m) => m.attendance_category === 'Regular'
            );
            const cardGlow = hasRegular ? 'neon-glow-green' : 'neon-glow-cyan';
            const canEditThisChurch =
              bundle.myRole === 'Owner' ||
              bundle.myPermissions.can_propose_member_edits;
            const title = family.isMultiMember
              ? t('family.familyTitle', { name: family.headName })
              : family.headName;

            return (
              <div
                key={`${bundle.church.id}_${family.familyKey}`}
                className={`app-section ${cardGlow} overflow-hidden`}
              >
                {/* Family Header */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-3.5 py-3 dark:border-white/[0.07] sm:px-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                        {title}
                      </h2>
                      <span className="rounded-full border border-white/10 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-[#0D0E13] dark:text-[#94A3B8]">
                        {t('church.membersCount', {
                          count: family.members.length,
                        })}
                      </span>
                      {scopedBundles.length > 1 && (
                        <span className="text-[11px] font-medium text-[#3B82F6] dark:text-[#60A5FA]">
                          {bundle.church.name}
                        </span>
                      )}
                    </div>
                    {family.address && (
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                        {family.address}
                      </p>
                    )}
                  </div>

                  {/* Family Header 1-Tap Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {family.phone && (
                      <a
                        href={makeTelLink(family.phone)}
                        aria-label={t('common.call')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-500/20 bg-blue-500/10 text-[#0082E6] transition active:scale-90 dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/20 dark:text-[#60A5FA]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {family.whatsapp && (
                      <a
                        href={makeWhatsAppLink(family.whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('common.whatsapp')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 transition active:scale-90 dark:border-[#22C55E]/30 dark:bg-[#15803D]/25 dark:text-[#4ADE80]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {family.mapsUrl && (
                      <a
                        href={family.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('common.openMaps')}
                        title={t('common.openMaps')}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 text-[11px] font-semibold text-cyan-700 transition active:scale-95 dark:border-[#06B6D4]/30 dark:bg-[#06B6D4]/15 dark:text-[#2DD4BF]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">
                          {t('members.location')}
                        </span>
                      </a>
                    )}
                    {canEditThisChurch && (
                      <button
                        type="button"
                        onClick={() => openAddToFamilyModal(family, bundle)}
                        aria-label={t('family.addMemberToFamilyBtn')}
                        title={t('family.addMemberToFamilyBtn')}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#14B8A6]/35 bg-[#14B8A6]/12 px-2.5 text-[11px] font-semibold text-[#0F766E] transition active:scale-95 dark:text-[#2DD4BF]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">
                          {t('family.addMemberToFamilyBtn')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Household Member Rows */}
                <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {visibleMembers.map((member) => {
                    const waPhone = member.whatsapp || member.phone;
                    return (
                      <div
                        key={member.id}
                        onClick={() => setProfileItem({ member, bundle })}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setProfileItem({ member, bundle });
                        }}
                        className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 transition hover:bg-slate-50/70 active:bg-slate-100/70 dark:hover:bg-white/[0.02] dark:active:bg-white/[0.04] sm:px-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={member.name} size="sm" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {member.name}
                              </p>
                              {roleBadge(member.family_role)}
                              {categoryBadge(member.attendance_category)}
                            </div>
                            {member.phone && (
                              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                                {member.phone}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          className="flex shrink-0 items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {member.phone && (
                            <a
                              href={makeTelLink(member.phone)}
                              aria-label={t('common.call')}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-blue-500/20 bg-blue-500/10 text-[#0082E6] dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/20 dark:text-[#60A5FA]"
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </a>
                          )}
                          {waPhone && (
                            <a
                              href={makeWhatsAppLink(waPhone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t('common.whatsapp')}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:border-[#22C55E]/30 dark:bg-[#15803D]/25 dark:text-[#4ADE80]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile Native Neon-Cyan Floating Action Button */}
      {canAddAny && (
        <button
          type="button"
          onClick={openAddFamilyModal}
          aria-label={t('family.addFamilyOrMember')}
          className="app-fab lg:hidden"
        >
          <Plus className="h-6 w-6" strokeWidth={2.5} />
        </button>
      )}

      {/* Member Profile Detail Bottom Sheet / Modal */}
      {profileItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="app-modal-panel max-w-xl">
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/[0.08] sm:px-5 sm:py-4">
              <div className="flex items-center gap-3">
                <Avatar name={profileItem.member.name} size="md" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {profileItem.member.name}
                    </h2>
                    {roleBadge(profileItem.member.family_role)}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {profileItem.bundle.church.name}
                    {profileItem.member.family_head
                      ? ` • ${profileItem.member.family_head}`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileItem(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {/* Quick Actions Bar */}
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {profileItem.member.phone && (
                  <a
                    href={makeTelLink(profileItem.member.phone)}
                    className="app-btn-primary h-8 px-3 text-xs"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{t('common.call')}</span>
                  </a>
                )}
                {(profileItem.member.whatsapp || profileItem.member.phone) && (
                  <a
                    href={makeWhatsAppLink(
                      profileItem.member.whatsapp || profileItem.member.phone
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white dark:bg-[#22C55E] dark:text-[#080B11]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{t('common.whatsapp')}</span>
                  </a>
                )}
                {getMemberMapsLink(profileItem.member) && (
                  <a
                    href={getMemberMapsLink(profileItem.member)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="app-btn-secondary h-8 px-3 text-xs"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#06B6D4]" />
                    <span>{t('members.location')}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const m = profileItem.member;
                    const chId = profileItem.bundle.church.id;
                    const famId = m.family_id || m.id;
                    setProfileItem(null);
                    navigate(
                      `/visits?tab=log&churchId=${chId}&familyId=${encodeURIComponent(famId)}&memberId=${m.id}`
                    );
                  }}
                  className="app-btn-secondary h-8 px-3 text-xs"
                >
                  <HeartHandshake className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>{t('members.logVisit')}</span>
                </button>
                {(profileItem.bundle.myRole === 'Owner' ||
                  profileItem.bundle.myPermissions.can_propose_member_edits) && (
                  <button
                    type="button"
                    onClick={() => {
                      const { member, bundle } = profileItem;
                      setProfileItem(null);
                      openEditModal(member, bundle);
                    }}
                    className="app-btn-secondary h-8 px-3 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{t('common.edit')}</span>
                  </button>
                )}
                {profileItem.bundle.myRole === 'Owner' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteMember(profileItem.member, profileItem.bundle)
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-xs font-semibold text-red-600 dark:bg-[#DC2626]/20 dark:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('common.delete')}</span>
                  </button>
                )}
              </div>

              {/* Details Grid */}
              <div className="app-subcard grid grid-cols-2 gap-3 p-3 text-xs sm:p-4 sm:text-sm">
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('members.category')}
                  </p>
                  <div className="mt-1">
                    {categoryBadge(profileItem.member.attendance_category)}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('family.gender')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.gender
                      ? t(`family.genders.${profileItem.member.gender}`)
                      : t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('members.phone')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.phone || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('family.maritalStatus')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.marital_status
                      ? t(
                          `family.maritalOptions.${profileItem.member.marital_status}`
                        )
                      : t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('members.birthDate')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.birth_date || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('family.marriageDate')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {getMemberMarriageDate(profileItem.member) ||
                      t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('family.baptismStatus')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.baptism_status
                      ? t(
                          `family.baptismOptions.${profileItem.member.baptism_status}`
                        )
                      : profileItem.member.baptism_date
                        ? t('family.baptismOptions.Baptized')
                        : t('common.notSet')}
                    {profileItem.member.baptism_date
                      ? ` (${profileItem.member.baptism_date})`
                      : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('members.village')}
                  </p>
                  {getMemberMapsLink(profileItem.member) ? (
                    <a
                      href={getMemberMapsLink(profileItem.member)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline dark:text-[#2DD4BF]"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{t('common.openMaps')}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <p className="font-medium text-slate-900 dark:text-white">
                      {t('common.notSet')}
                    </p>
                  )}
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('members.address')}
                  </p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.address || t('common.notSet')}
                  </p>
                </div>
              </div>

              {profileItem.member.notes && (
                <div className="app-subcard p-3 text-xs sm:text-sm">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {t('members.notes')}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                    {profileItem.member.notes}
                  </p>
                </div>
              )}

              {/* Linked Family Members */}
              {profileFamilyMembers.length > 0 && (
                <div>
                  <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8]">
                    {t('members.familyMembers')}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {profileFamilyMembers.map((fm) => (
                      <button
                        key={fm.id}
                        type="button"
                        onClick={() =>
                          setProfileItem({
                            member: fm,
                            bundle: profileItem.bundle,
                          })
                        }
                        className="app-btn-secondary h-8 px-2.5 text-xs"
                      >
                        <Avatar name={fm.name} size="sm" />
                        <span>{fm.name}</span>
                        {fm.family_role && (
                          <span className="text-[10px] opacity-75">
                            ({t(`family.roles.${fm.family_role}`)})
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Last House Visit Summary */}
              <div>
                <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8]">
                  {t('members.lastVisitSummary')}
                </h3>
                {profileVisits.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('members.neverVisited')}
                  </p>
                ) : (
                  <div className="app-subcard neon-glow-amber p-3 text-xs sm:text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-700 dark:text-[#FCD34D]">
                        {t(`visits.purposes.${profileVisits[0].purpose}`)}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {profileVisits[0].visit_date}
                      </span>
                    </div>
                    {profileVisits[0].notes && (
                      <p className="mt-1 text-slate-700 dark:text-slate-200">
                        {profileVisits[0].notes}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Attendance History */}
              <div>
                <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8]">
                  {t('members.recentAttendance')}
                </h3>
                {profileAttendance.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {t('reports.noData')}
                  </p>
                ) : (
                  <div className="app-subcard divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
                    {profileAttendance.map((sess) => {
                      const st = sess.member_statuses[profileItem.member.id];
                      return (
                        <div
                          key={sess.id}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                            <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-[#06B6D4]" />
                            {sess.date} — {sess.worship_name}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              st === 'Present'
                                ? 'bg-emerald-500/12 text-emerald-700 dark:bg-[#15803D]/25 dark:text-[#4ADE80]'
                                : 'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]'
                            }`}
                          >
                            {st === 'Present'
                              ? t('attendance.present')
                              : t('attendance.absent')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Conditional Family / Member Add & Edit Modal */}
      <FamilyMemberFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        editingMember={editingMember}
        targetFamily={targetFamily}
        onMemberSaved={(saved, b) => {
          if (profileItem && profileItem.member.id === saved.id) {
            setProfileItem({ member: saved, bundle: b });
          }
        }}
      />
    </div>
  );
};
