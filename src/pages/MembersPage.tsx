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
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import {
  deleteMemberDirect,
  proposeMemberChange,
  saveMemberDirect,
  type MemberFormInput,
} from '../services/members';
import type { AttendanceCategory, ChurchDataBundle, Member } from '../types';
import {
  getUpcomingSpecialDays,
  isUrlString,
  makeMemberMapsLink,
  makeTelLink,
  makeWhatsAppLink,
} from '../utils/helpers';

type FilterChip = 'All' | 'Regular' | 'Outstation' | 'Inactive' | 'SpecialDays';

const EMPTY_MEMBER_FORM: MemberFormInput = {
  name: '',
  family_head: '',
  phone: '',
  whatsapp: '',
  address: '',
  village: '',
  birth_date: '',
  anniversary_date: '',
  baptism_date: '',
  blood_group: '',
  attendance_category: 'Regular',
  last_visit_date: '',
  notes: '',
};

export const MembersPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    bundles,
    selectedChurchId,
    firebaseUser,
    profile,
    showToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filterChip, setFilterChip] = useState<FilterChip>('All');

  // Form Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<{
    member: Member;
    bundle: ChurchDataBundle;
  } | null>(null);
  const [targetChurchId, setTargetChurchId] = useState('');
  const [form, setForm] = useState<MemberFormInput>(EMPTY_MEMBER_FORM);
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [managerNote, setManagerNote] = useState('');
  const [saving, setSaving] = useState(false);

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

  const flatMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: { member: Member; bundle: ChurchDataBundle }[] = [];
    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_members) continue;
      for (const m of b.members) {
        if (filterChip === 'Regular' && m.attendance_category !== 'Regular') continue;
        if (filterChip === 'Outstation' && m.attendance_category !== 'Outstation') continue;
        if (filterChip === 'Inactive' && m.attendance_category !== 'Inactive') continue;
        if (filterChip === 'SpecialDays' && !specialDayMemberIds.has(m.id)) continue;

        if (q) {
          const hit =
            m.name.toLowerCase().includes(q) ||
            m.village.toLowerCase().includes(q) ||
            m.phone.toLowerCase().includes(q) ||
            m.family_head.toLowerCase().includes(q);
          if (!hit) continue;
        }
        list.push({ member: m, bundle: b });
      }
    }
    return list.sort((a, b) => a.member.name.localeCompare(b.member.name));
  }, [scopedBundles, filterChip, search, specialDayMemberIds]);

  const canAddAny = useMemo(
    () =>
      bundles.some(
        (b) => b.myRole === 'Owner' || b.myPermissions.can_propose_member_edits
      ),
    [bundles]
  );

  const openAddModal = () => {
    const writableBundles = scopedBundles.filter(
      (b) => b.myRole === 'Owner' || b.myPermissions.can_propose_member_edits
    );
    const defaultBundle = writableBundles[0] || bundles[0];
    if (!defaultBundle) return;
    setEditingMember(null);
    setTargetChurchId(defaultBundle.church.id);
    setForm(EMPTY_MEMBER_FORM);
    setSameAsPhone(true);
    setManagerNote('');
    setFormOpen(true);
  };

  const openEditModal = (member: Member, bundle: ChurchDataBundle) => {
    setEditingMember({ member, bundle });
    setTargetChurchId(bundle.church.id);
    setForm({
      name: member.name,
      family_head: member.family_head,
      phone: member.phone,
      whatsapp: member.whatsapp,
      address: member.address,
      village: member.village,
      birth_date: member.birth_date,
      anniversary_date: member.anniversary_date,
      baptism_date: member.baptism_date,
      blood_group: member.blood_group,
      attendance_category: member.attendance_category,
      last_visit_date: member.last_visit_date,
      notes: member.notes,
    });
    setSameAsPhone(Boolean(member.phone && member.whatsapp === member.phone));
    setManagerNote('');
    setFormOpen(true);
  };

  const formBundle = useMemo(
    () => bundles.find((b) => b.church.id === targetChurchId) || null,
    [bundles, targetChurchId]
  );

  const familyHeadOptions = useMemo(() => {
    if (!formBundle) return [];
    const set = new Set<string>();
    for (const m of formBundle.members) {
      if (m.family_head.trim()) set.add(m.family_head.trim());
    }
    return Array.from(set).sort();
  }, [formBundle]);

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBundle || !firebaseUser) return;
    if (!form.name.trim()) return;

    const isOwner = formBundle.myRole === 'Owner';
    if (!isOwner && !managerNote.trim()) {
      showToast(t('members.managerNote'), 'error');
      return;
    }

    const payload: MemberFormInput = {
      ...form,
      whatsapp: sameAsPhone ? form.phone : form.whatsapp,
    };

    setSaving(true);
    try {
      if (isOwner) {
        const saved = await saveMemberDirect(
          formBundle.church.id,
          payload,
          editingMember?.member.id
        );
        if (profileItem && profileItem.member.id === saved.id) {
          setProfileItem({ member: saved, bundle: formBundle });
        }
        showToast(t('common.saved'));
      } else {
        await proposeMemberChange({
          churchId: formBundle.church.id,
          churchName: formBundle.church.name,
          actionType: editingMember ? 'update' : 'create',
          existingMember: editingMember?.member || null,
          proposedInput: payload,
          submittedByUid: firebaseUser.uid,
          submittedByName: profile?.display_name || firebaseUser.displayName || 'Manager',
          submittedByRole: formBundle.myRole,
          managerNote,
        });
        showToast(t('common.submittedForApproval'));
      }
      setFormOpen(false);
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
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
        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          {t('members.filterRegular')}
        </span>
      );
    }
    if (cat === 'Outstation') {
      return (
        <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
          {t('members.filterOutstation')}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
        {t('members.filterInactive')}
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
    if (!profileItem || !profileItem.member.family_head.trim()) return [];
    const head = profileItem.member.family_head.trim().toLowerCase();
    return profileItem.bundle.members.filter(
      (m) => m.id !== profileItem.member.id && m.family_head.trim().toLowerCase() === head
    );
  }, [profileItem]);

  const profileVisits = useMemo(() => {
    if (!profileItem) return [];
    return profileItem.bundle.visits
      .filter((v) => v.member_id === profileItem.member.id)
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date));
  }, [profileItem]);

  const profileAttendance = useMemo(() => {
    if (!profileItem) return [];
    return profileItem.bundle.sessions
      .filter((s) => s.member_statuses && s.member_statuses[profileItem.member.id])
      .slice(0, 8);
  }, [profileItem]);

  return (
    <div className="space-y-3 sm:space-y-4">
      <ChurchSelectorBar />

      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
          {t('members.title')}
        </h1>
        {canAddAny && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{t('members.addMember')}</span>
          </button>
        )}
      </div>

      {/* Search & Filter Chips */}
      <div className="space-y-2 sm:space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 sm:left-3.5 sm:h-4 sm:w-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('members.searchPlaceholder')}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-white sm:min-h-[44px] sm:rounded-xl sm:pl-10 sm:pr-4 sm:text-sm"
          />
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:pb-1">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterChip(opt.key)}
              className={`h-7 shrink-0 rounded-full px-2.5 text-[11px] font-semibold transition sm:min-h-[38px] sm:px-3.5 sm:py-1.5 sm:text-xs ${
                filterChip === opt.key
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Members List */}
      {flatMembers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-[#111827] sm:rounded-2xl sm:p-8">
          <Users className="mx-auto h-8 w-8 text-slate-400 sm:h-10 sm:w-10" />
          <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-white sm:mt-3 sm:text-base">
            {t('members.emptyTitle')}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            {t('members.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:gap-3 md:grid-cols-2">
          {flatMembers.map(({ member, bundle }) => {
            const waPhone = member.whatsapp || member.phone;
            const mapsUrl = makeMemberMapsLink(member.village);
            return (
              <div
                key={`${bundle.church.id}_${member.id}`}
                onClick={() => setProfileItem({ member, bundle })}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setProfileItem({ member, bundle });
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827] sm:gap-3 sm:rounded-2xl sm:p-4"
              >
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <Avatar name={member.name} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      {member.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 sm:gap-1.5 sm:text-xs">
                      {member.village && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" />
                          {isUrlString(member.village)
                            ? t('members.houseLocationSaved')
                            : member.village}
                        </span>
                      )}
                      {scopedBundles.length > 1 && (
                        <span>• {bundle.church.name}</span>
                      )}
                    </div>
                    <div className="mt-1 sm:mt-1.5">{categoryBadge(member.attendance_category)}</div>
                  </div>
                </div>

                <div
                  className="flex shrink-0 items-center gap-1 sm:gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {member.phone && (
                    <a
                      href={makeTelLink(member.phone)}
                      aria-label={t('common.call')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-700 hover:bg-teal-500/25 dark:text-teal-300 sm:h-11 sm:w-11 sm:rounded-xl"
                    >
                      <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </a>
                  )}
                  {waPhone && (
                    <a
                      href={makeWhatsAppLink(waPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t('common.whatsapp')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 sm:h-11 sm:w-11 sm:rounded-xl"
                    >
                      <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </a>
                  )}
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t('common.openMaps')}
                      title={t('common.openMaps')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-700 hover:bg-blue-500/25 dark:text-blue-300 sm:h-11 sm:w-11 sm:rounded-xl"
                    >
                      <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Member Profile Detail Modal */}
      {profileItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <Avatar name={profileItem.member.name} size="md" />
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                    {profileItem.member.name}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                    {profileItem.bundle.church.name}
                    {profileItem.member.village && !isUrlString(profileItem.member.village)
                      ? ` • ${profileItem.member.village}`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileItem(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 sm:p-2"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:space-y-5 sm:p-5">
              {/* Quick Actions Bar */}
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {profileItem.member.phone && (
                  <a
                    href={makeTelLink(profileItem.member.phone)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-600 px-2.5 text-[11px] font-semibold text-white sm:min-h-[42px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white sm:min-h-[42px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{t('common.whatsapp')}</span>
                  </a>
                )}
                {makeMemberMapsLink(profileItem.member.village) && (
                  <a
                    href={makeMemberMapsLink(profileItem.member.village)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-sky-600 px-2.5 text-[11px] font-semibold text-white sm:min-h-[42px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{t('members.location')}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const m = profileItem.member;
                    const chId = profileItem.bundle.church.id;
                    setProfileItem(null);
                    navigate(`/visits?tab=log&churchId=${chId}&memberId=${m.id}`);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-[11px] font-semibold text-white sm:min-h-[42px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                >
                  <HeartHandshake className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 sm:min-h-[42px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{t('common.edit')}</span>
                  </button>
                )}
                {profileItem.bundle.myRole === 'Owner' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteMember(profileItem.member, profileItem.bundle)
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-red-600/15 px-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400 sm:min-h-[42px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{t('common.delete')}</span>
                  </button>
                )}
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50 sm:gap-3 sm:p-4 sm:text-sm">
                <div>
                  <p className="text-xs text-slate-500">{t('members.category')}</p>
                  <div className="mt-1">{categoryBadge(profileItem.member.attendance_category)}</div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.familyHead')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.family_head || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.phone')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.phone || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.bloodGroup')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.blood_group || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.birthDate')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.birth_date || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.anniversaryDate')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.anniversary_date || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.baptismDate')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.baptism_date || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.address')}</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {profileItem.member.address || t('common.notSet')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('members.village')}</p>
                  {makeMemberMapsLink(profileItem.member.village) ? (
                    <a
                      href={makeMemberMapsLink(profileItem.member.village)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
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
              </div>

              {profileItem.member.notes && (
                <div className="rounded-xl border border-slate-200 p-3.5 text-sm dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500">{t('members.notes')}</p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                    {profileItem.member.notes}
                  </p>
                </div>
              )}

              {/* Linked Family Members */}
              {profileFamilyMembers.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('members.familyMembers')}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {profileFamilyMembers.map((fm) => (
                      <button
                        key={fm.id}
                        type="button"
                        onClick={() =>
                          setProfileItem({ member: fm, bundle: profileItem.bundle })
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Avatar name={fm.name} size="sm" />
                        <span>{fm.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Last House Visit Summary */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('members.lastVisitSummary')}
                </h3>
                {profileVisits.length === 0 ? (
                  <p className="text-sm text-slate-500">{t('members.neverVisited')}</p>
                ) : (
                  <div className="rounded-xl border border-slate-200 p-3.5 text-sm dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-teal-700 dark:text-teal-400">
                        {t(`visits.purposes.${profileVisits[0].purpose}`)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {profileVisits[0].visit_date}
                      </span>
                    </div>
                    {profileVisits[0].notes && (
                      <p className="mt-1 text-slate-700 dark:text-slate-300">
                        {profileVisits[0].notes}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Attendance History */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t('members.recentAttendance')}
                </h3>
                {profileAttendance.length === 0 ? (
                  <p className="text-sm text-slate-500">{t('reports.noData')}</p>
                ) : (
                  <div className="space-y-1.5">
                    {profileAttendance.map((sess) => {
                      const st = sess.member_statuses[profileItem.member.id];
                      return (
                        <div
                          key={sess.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {sess.date} — {sess.worship_name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              st === 'Present'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-red-500/15 text-red-700 dark:text-red-300'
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

      {/* Add / Edit Member Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5 sm:py-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {editingMember ? t('members.editMember') : t('members.addMember')}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 sm:p-2"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:space-y-4 sm:p-5">
              {!editingMember && bundles.length > 1 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('visits.selectChurch')}
                  </label>
                  <select
                    value={targetChurchId}
                    onChange={(e) => setTargetChurchId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  >
                    {bundles
                      .filter(
                        (b) =>
                          b.myRole === 'Owner' ||
                          b.myPermissions.can_propose_member_edits
                      )
                      .map((b) => (
                        <option key={b.church.id} value={b.church.id}>
                          {b.church.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.name')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.familyHead')}
                  </label>
                  <input
                    type="text"
                    list="family-heads-list"
                    value={form.family_head}
                    onChange={(e) =>
                      setForm({ ...form, family_head: e.target.value })
                    }
                    placeholder={t('members.familyHeadHint')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  />
                  <datalist id="family-heads-list">
                    {familyHeadOptions.map((fh) => (
                      <option key={fh} value={fh} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.phone')}
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        phone: val,
                        whatsapp: sameAsPhone ? val : prev.whatsapp,
                      }));
                    }}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {t('members.whatsapp')}
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-teal-700 dark:text-teal-400">
                      <input
                        type="checkbox"
                        checked={sameAsPhone}
                        onChange={(e) => {
                          setSameAsPhone(e.target.checked);
                          if (e.target.checked) {
                            setForm((prev) => ({ ...prev, whatsapp: prev.phone }));
                          }
                        }}
                      />
                      <span>{t('members.sameAsPhone')}</span>
                    </label>
                  </div>
                  <input
                    type="tel"
                    disabled={sameAsPhone}
                    value={sameAsPhone ? form.phone : form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-blue-500" />
                    <span>{t('members.village')}</span>
                  </label>
                  <input
                    type="text"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    placeholder={t('members.houseLocationPlaceholder')}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  />
                  {makeMemberMapsLink(form.village) && (
                    <a
                      href={makeMemberMapsLink(form.village)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>{t('common.openMaps')}</span>
                    </a>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.category')}
                  </label>
                  <select
                    value={form.attendance_category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        attendance_category: e.target.value as AttendanceCategory,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  >
                    <option value="Regular">{t('members.filterRegular')}</option>
                    <option value="Outstation">{t('members.filterOutstation')}</option>
                    <option value="Inactive">{t('members.filterInactive')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('members.address')}
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.birthDate')}
                  </label>
                  <input
                    type="date"
                    value={form.birth_date}
                    onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-2.5 sm:py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.anniversaryDate')}
                  </label>
                  <input
                    type="date"
                    value={form.anniversary_date}
                    onChange={(e) =>
                      setForm({ ...form, anniversary_date: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-2.5 sm:py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.baptismDate')}
                  </label>
                  <input
                    type="date"
                    value={form.baptism_date}
                    onChange={(e) => setForm({ ...form, baptism_date: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-2.5 sm:py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('members.bloodGroup')}
                  </label>
                  <input
                    type="text"
                    placeholder="O+"
                    value={form.blood_group}
                    onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('members.notes')}
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:rounded-xl sm:px-3 sm:text-sm"
                />
              </div>

              {formBundle && formBundle.myRole !== 'Owner' && (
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

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:gap-3 sm:pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-9 rounded-lg border border-slate-300 px-3.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300 sm:min-h-[44px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-lg bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[44px] sm:rounded-xl sm:px-5 sm:py-2 sm:text-sm"
                >
                  {saving
                    ? t('common.loading')
                    : formBundle?.myRole === 'Owner'
                      ? t('common.save')
                      : t('common.submitForApproval')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
