import React, { useEffect, useMemo, useState } from 'react';
import { Info, Plus, Trash2, Users, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { DualDateInput } from './DualDateInput';
import { HouseLocationInput } from './HouseLocationInput';
import {
  proposeFamilyCreate,
  proposeMemberChange,
  saveFamilyDirect,
  saveMemberDirect,
  type MemberFormInput,
} from '../services/members';
import type {
  AttendanceCategory,
  BaptismStatus,
  ChurchDataBundle,
  FamilyRole,
  Gender,
  MaritalStatus,
  Member,
} from '../types';
import {
  getMemberMarriageDate,
  getMemberRawLocation,
  type FamilyGroup,
} from '../utils/helpers';

interface ChildDraft {
  localId: string;
  name: string;
  gender: Gender;
  child_marital_status: 'Unmarried' | 'Married';
  phone: string;
  whatsapp: string;
  sameAsPhone: boolean;
  birth_date: string;
  baptism_status: BaptismStatus;
  baptism_date: string;
  attendance_category: AttendanceCategory;
}

interface SpouseDraft {
  name: string;
  phone: string;
  whatsapp: string;
  sameAsPhone: boolean;
  birth_date: string;
  baptism_status: BaptismStatus;
  baptism_date: string;
  attendance_category: AttendanceCategory;
}

const MARITAL_OPTIONS: MaritalStatus[] = [
  'Single',
  'Married',
  'Divorced',
  'Widowed',
  'Separated',
];

const ATTENDANCE_OPTIONS: AttendanceCategory[] = [
  'Regular',
  'Outstation',
  'Inactive',
];

function createEmptySpouse(): SpouseDraft {
  return {
    name: '',
    phone: '',
    whatsapp: '',
    sameAsPhone: true,
    birth_date: '',
    baptism_status: 'Unbaptized',
    baptism_date: '',
    attendance_category: 'Regular',
  };
}

function createEmptyChild(): ChildDraft {
  return {
    localId: crypto.randomUUID(),
    name: '',
    gender: 'Male',
    child_marital_status: 'Unmarried',
    phone: '',
    whatsapp: '',
    sameAsPhone: true,
    birth_date: '',
    baptism_status: 'Unbaptized',
    baptism_date: '',
    attendance_category: 'Regular',
  };
}

interface FamilyMemberFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingMember?: { member: Member; bundle: ChurchDataBundle } | null;
  targetFamily?: { family: FamilyGroup; bundle: ChurchDataBundle } | null;
  defaultChurchId?: string;
  onMemberSaved?: (member: Member, bundle: ChurchDataBundle) => void;
}

export const FamilyMemberFormModal: React.FC<FamilyMemberFormModalProps> = ({
  isOpen,
  onClose,
  editingMember,
  targetFamily,
  defaultChurchId,
  onMemberSaved,
}) => {
  const { t } = useTranslation();
  const { bundles, selectedChurchId, firebaseUser, profile, showToast } = useApp();

  const [targetChurchId, setTargetChurchId] = useState('');
  const [familyRole, setFamilyRole] = useState<FamilyRole>('Head');
  const [familyHead, setFamilyHead] = useState('');

  // Section 1: Primary Member Details
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [birthDate, setBirthDate] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('Single');
  const [baptismStatus, setBaptismStatus] = useState<BaptismStatus>('Unbaptized');
  const [baptismDate, setBaptismDate] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [address, setAddress] = useState('');
  const [attendanceCategory, setAttendanceCategory] =
    useState<AttendanceCategory>('Regular');
  const [notes, setNotes] = useState('');
  const [lastVisitDate, setLastVisitDate] = useState('');

  // Section 2: Marriage & Spouse
  const [marriageDate, setMarriageDate] = useState('');
  const [spouse, setSpouse] = useState<SpouseDraft>(createEmptySpouse);

  // Section 3: Children
  const [hasAttendingChildren, setHasAttendingChildren] = useState(false);
  const [children, setChildren] = useState<ChildDraft[]>([]);

  const [managerNote, setManagerNote] = useState('');
  const [saving, setSaving] = useState(false);

  const isEditMode = Boolean(editingMember);
  const isAddToFamilyMode = Boolean(!editingMember && targetFamily);
  const isNewFamilyMode = !isEditMode && !isAddToFamilyMode;

  useEffect(() => {
    if (!isOpen) return;

    if (editingMember) {
      const m = editingMember.member;
      setTargetChurchId(editingMember.bundle.church.id);
      setFamilyRole(m.family_role || 'Head');
      setFamilyHead(m.family_head || '');
      setName(m.name);
      setGender(m.gender || 'Male');
      setPhone(m.phone || '');
      setWhatsapp(m.whatsapp || '');
      setSameAsPhone(Boolean(!m.whatsapp || (m.phone && m.whatsapp === m.phone)));
      setBirthDate(m.birth_date || '');
      const ms: MaritalStatus =
        m.marital_status || (getMemberMarriageDate(m) ? 'Married' : 'Single');
      setMaritalStatus(ms);
      setMarriageDate(getMemberMarriageDate(m));
      const bs: BaptismStatus =
        m.baptism_status || (m.baptism_date ? 'Baptized' : 'Unbaptized');
      setBaptismStatus(bs);
      setBaptismDate(m.baptism_date || '');
      setMapsLink(getMemberRawLocation(m));
      setAddress(m.address || '');
      setAttendanceCategory(m.attendance_category || 'Regular');
      setNotes(m.notes || '');
      setLastVisitDate(m.last_visit_date || '');
      setSpouse(createEmptySpouse());
      setHasAttendingChildren(false);
      setChildren([]);
      setManagerNote('');
      return;
    }

    if (targetFamily) {
      const fam = targetFamily.family;
      setTargetChurchId(targetFamily.bundle.church.id);
      const hasSpouseAlready = fam.members.some((m) => m.family_role === 'Spouse');
      setFamilyRole(hasSpouseAlready ? 'Child' : 'Spouse');
      setFamilyHead(fam.headName);
      setName('');
      setGender(
        !hasSpouseAlready && fam.headMember.gender === 'Male'
          ? 'Female'
          : 'Male'
      );
      setPhone('');
      setWhatsapp('');
      setSameAsPhone(true);
      setBirthDate('');
      setMaritalStatus(hasSpouseAlready ? 'Single' : 'Married');
      setMarriageDate(
        !hasSpouseAlready ? getMemberMarriageDate(fam.headMember) : ''
      );
      setBaptismStatus('Unbaptized');
      setBaptismDate('');
      setMapsLink(fam.rawLocation);
      setAddress(fam.address);
      setAttendanceCategory('Regular');
      setNotes('');
      setLastVisitDate(fam.headMember.last_visit_date || '');
      setSpouse(createEmptySpouse());
      setHasAttendingChildren(false);
      setChildren([]);
      setManagerNote('');
      return;
    }

    // New Family / Member mode
    const writableBundles = bundles.filter(
      (b) => b.myRole === 'Owner' || b.myPermissions.can_propose_member_edits
    );
    const scoped =
      selectedChurchId !== 'all'
        ? writableBundles.find((b) => b.church.id === selectedChurchId)
        : undefined;
    const preferred =
      (defaultChurchId &&
        writableBundles.find((b) => b.church.id === defaultChurchId)) ||
      scoped ||
      writableBundles[0] ||
      bundles[0];

    setTargetChurchId(preferred?.church.id || '');
    setFamilyRole('Head');
    setFamilyHead('');
    setName('');
    setGender('Male');
    setPhone('');
    setWhatsapp('');
    setSameAsPhone(true);
    setBirthDate('');
    setMaritalStatus('Single');
    setMarriageDate('');
    setBaptismStatus('Unbaptized');
    setBaptismDate('');
    setMapsLink('');
    setAddress('');
    setAttendanceCategory('Regular');
    setNotes('');
    setLastVisitDate('');
    setSpouse(createEmptySpouse());
    setHasAttendingChildren(false);
    setChildren([]);
    setManagerNote('');
  }, [isOpen, editingMember, targetFamily, defaultChurchId, bundles, selectedChurchId]);

  const formBundle = useMemo(
    () => bundles.find((b) => b.church.id === targetChurchId) || null,
    [bundles, targetChurchId]
  );

  if (!isOpen) return null;

  const attendancePillStyle = (cat: AttendanceCategory, active: boolean) => {
    if (!active) {
      return 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]';
    }
    if (cat === 'Regular') {
      return 'bg-[#22C55E] text-[#080B11] shadow-[0_0_12px_-2px_rgba(34,197,94,0.55)]';
    }
    if (cat === 'Outstation') {
      return 'bg-[#06B6D4] text-[#080B11] shadow-[0_0_12px_-2px_rgba(6,182,212,0.55)]';
    }
    return 'bg-slate-600 text-white dark:bg-slate-500 dark:text-white';
  };

  const toggleChildrenAttending = (yes: boolean) => {
    setHasAttendingChildren(yes);
    if (yes && children.length === 0) {
      setChildren([createEmptyChild()]);
    }
  };

  const updateChild = (localId: string, patch: Partial<ChildDraft>) => {
    setChildren((prev) =>
      prev.map((c) => (c.localId === localId ? { ...c, ...patch } : c))
    );
  };

  const removeChild = (localId: string) => {
    setChildren((prev) => {
      const next = prev.filter((c) => c.localId !== localId);
      if (next.length === 0) setHasAttendingChildren(false);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBundle || !firebaseUser) return;
    if (!name.trim()) return;

    const isOwner = formBundle.myRole === 'Owner';
    if (!isOwner && !managerNote.trim()) {
      showToast(t('members.managerNote'), 'error');
      return;
    }

    // Validate Spouse card if Married and any spouse field was filled
    const spouseTouched = Boolean(
      spouse.name.trim() ||
        spouse.phone.trim() ||
        spouse.whatsapp.trim() ||
        spouse.birth_date ||
        spouse.baptism_date
    );
    if (
      isNewFamilyMode &&
      maritalStatus === 'Married' &&
      spouseTouched &&
      !spouse.name.trim()
    ) {
      showToast(t('family.spouseNameRequired'), 'error');
      return;
    }

    const effectiveWhatsapp = sameAsPhone ? phone.trim() : whatsapp.trim();
    const effectiveMarriageDate =
      maritalStatus === 'Single' ? '' : marriageDate;
    const effectiveBaptismDate =
      baptismStatus === 'Baptized' ? baptismDate : '';
    const trimmedHead =
      isEditMode || isAddToFamilyMode
        ? familyHead.trim() || name.trim()
        : name.trim();

    setSaving(true);
    try {
      if (isEditMode && editingMember) {
        const payload: MemberFormInput = {
          family_id: editingMember.member.family_id,
          family_role: familyRole,
          family_head: trimmedHead,
          name: name.trim(),
          gender,
          phone: phone.trim(),
          whatsapp: effectiveWhatsapp,
          address: address.trim(),
          village: mapsLink.trim(),
          maps_link: mapsLink.trim(),
          birth_date: birthDate,
          marital_status: maritalStatus,
          marriage_date: effectiveMarriageDate,
          anniversary_date:
            maritalStatus === 'Married' ? effectiveMarriageDate : '',
          baptism_status: baptismStatus,
          baptism_date: effectiveBaptismDate,
          blood_group: editingMember.member.blood_group || '',
          attendance_category: attendanceCategory,
          last_visit_date: lastVisitDate,
          notes: notes.trim(),
        };

        if (isOwner) {
          const saved = await saveMemberDirect(
            formBundle.church.id,
            payload,
            editingMember.member.id
          );
          onMemberSaved?.(saved, formBundle);
          showToast(t('common.saved'));
        } else {
          await proposeMemberChange({
            churchId: formBundle.church.id,
            churchName: formBundle.church.name,
            actionType: 'update',
            existingMember: editingMember.member,
            proposedInput: payload,
            submittedByUid: firebaseUser.uid,
            submittedByName:
              profile?.display_name || firebaseUser.displayName || 'Manager',
            submittedByRole: formBundle.myRole,
            managerNote,
          });
          showToast(t('common.submittedForApproval'));
        }
        onClose();
        return;
      }

      if (isAddToFamilyMode && targetFamily) {
        const sharedFamId = targetFamily.family.familyId;
        const payload: MemberFormInput = {
          family_id: sharedFamId,
          family_role: familyRole,
          family_head: targetFamily.family.headName,
          name: name.trim(),
          gender,
          phone: phone.trim(),
          whatsapp: effectiveWhatsapp,
          address: address.trim(),
          village: mapsLink.trim(),
          maps_link: mapsLink.trim(),
          birth_date: birthDate,
          marital_status: maritalStatus,
          marriage_date: effectiveMarriageDate,
          anniversary_date:
            maritalStatus === 'Married' ? effectiveMarriageDate : '',
          baptism_status: baptismStatus,
          baptism_date: effectiveBaptismDate,
          blood_group: '',
          attendance_category: attendanceCategory,
          last_visit_date: lastVisitDate,
          notes: notes.trim(),
        };

        if (isOwner) {
          const [saved] = await saveFamilyDirect(
            formBundle.church.id,
            [payload],
            sharedFamId
          );
          if (saved) onMemberSaved?.(saved, formBundle);
          showToast(t('common.saved'));
        } else {
          await proposeFamilyCreate({
            churchId: formBundle.church.id,
            churchName: formBundle.church.name,
            membersInputs: [payload],
            sharedFamilyId: sharedFamId,
            submittedByUid: firebaseUser.uid,
            submittedByName:
              profile?.display_name || firebaseUser.displayName || 'Manager',
            submittedByRole: formBundle.myRole,
            managerNote,
          });
          showToast(t('common.submittedForApproval'));
        }
        onClose();
        return;
      }

      // New Family / Member Mode (Atomic Family Save)
      const sharedFamId = crypto.randomUUID();
      const memberInputs: MemberFormInput[] = [];

      // 1. Primary Member (Head)
      memberInputs.push({
        family_id: sharedFamId,
        family_role: 'Head',
        family_head: name.trim(),
        name: name.trim(),
        gender,
        phone: phone.trim(),
        whatsapp: effectiveWhatsapp,
        address: address.trim(),
        village: mapsLink.trim(),
        maps_link: mapsLink.trim(),
        birth_date: birthDate,
        marital_status: maritalStatus,
        marriage_date: effectiveMarriageDate,
        anniversary_date:
          maritalStatus === 'Married' ? effectiveMarriageDate : '',
        baptism_status: baptismStatus,
        baptism_date: effectiveBaptismDate,
        blood_group: '',
        attendance_category: attendanceCategory,
        last_visit_date: '',
        notes: notes.trim(),
      });

      // 2. Spouse (if Married & Spouse Name entered)
      if (maritalStatus === 'Married' && spouse.name.trim()) {
        const spouseGender: Gender = gender === 'Male' ? 'Female' : 'Male';
        const spouseWa = spouse.sameAsPhone
          ? spouse.phone.trim()
          : spouse.whatsapp.trim();
        memberInputs.push({
          family_id: sharedFamId,
          family_role: 'Spouse',
          family_head: name.trim(),
          name: spouse.name.trim(),
          gender: spouseGender,
          phone: spouse.phone.trim(),
          whatsapp: spouseWa,
          address: address.trim(),
          village: mapsLink.trim(),
          maps_link: mapsLink.trim(),
          birth_date: spouse.birth_date,
          marital_status: 'Married',
          marriage_date: effectiveMarriageDate,
          anniversary_date: effectiveMarriageDate,
          baptism_status: spouse.baptism_status,
          baptism_date:
            spouse.baptism_status === 'Baptized' ? spouse.baptism_date : '',
          blood_group: '',
          attendance_category: spouse.attendance_category,
          last_visit_date: '',
          notes: '',
        });
      }

      // 3. Unmarried Children (if Marital Status != Single & hasAttendingChildren)
      // CRITICAL CUTOFF: Married children are NEVER saved into this parent household
      if (maritalStatus !== 'Single' && hasAttendingChildren) {
        for (const ch of children) {
          if (ch.child_marital_status !== 'Unmarried') continue;
          if (!ch.name.trim()) continue;
          const childWa = ch.sameAsPhone
            ? ch.phone.trim()
            : ch.whatsapp.trim();
          memberInputs.push({
            family_id: sharedFamId,
            family_role: 'Child',
            family_head: name.trim(),
            name: ch.name.trim(),
            gender: ch.gender,
            phone: ch.phone.trim(),
            whatsapp: childWa,
            address: address.trim(),
            village: mapsLink.trim(),
            maps_link: mapsLink.trim(),
            birth_date: ch.birth_date,
            marital_status: 'Single',
            marriage_date: '',
            anniversary_date: '',
            baptism_status: ch.baptism_status,
            baptism_date:
              ch.baptism_status === 'Baptized' ? ch.baptism_date : '',
            blood_group: '',
            attendance_category: ch.attendance_category,
            last_visit_date: '',
            notes: '',
          });
        }
      }

      if (isOwner) {
        await saveFamilyDirect(formBundle.church.id, memberInputs, sharedFamId);
        showToast(t('common.saved'));
      } else {
        await proposeFamilyCreate({
          churchId: formBundle.church.id,
          churchName: formBundle.church.name,
          membersInputs: memberInputs,
          sharedFamilyId: sharedFamId,
          submittedByUid: firebaseUser.uid,
          submittedByName:
            profile?.display_name || firebaseUser.displayName || 'Manager',
          submittedByRole: formBundle.myRole,
          managerNote,
        });
        showToast(t('common.submittedForApproval'));
      }
      onClose();
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const spouseTitle =
    gender === 'Male' ? t('family.wifeDetails') : t('family.husbandDetails');

  const modalTitle = isEditMode
    ? t('members.editMember')
    : isAddToFamilyMode
      ? t('family.addMemberToFamily', { name: targetFamily?.family.headName })
      : t('family.addFamilyOrMember');

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="app-modal-panel max-w-xl">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/20 sm:hidden" />
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/[0.08] sm:px-5 sm:py-4">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="h-4 w-4 shrink-0 text-[#0082E6] dark:text-[#06B6D4]" />
            <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
              {modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
        >
          {/* Church selector if adding new family across multiple churches */}
          {isNewFamilyMode && bundles.length > 1 && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('visits.selectChurch')}
              </label>
              <select
                value={targetChurchId}
                onChange={(e) => setTargetChurchId(e.target.value)}
                className="app-input"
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

          {/* Role selector when adding to existing family or editing */}
          {(isEditMode || isAddToFamilyMode) && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('family.roleLabel')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Head', 'Spouse', 'Child'] as FamilyRole[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setFamilyRole(role)}
                      className={`h-8 rounded-full text-xs font-semibold transition ${
                        familyRole === role
                          ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                          : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                      }`}
                    >
                      {t(`family.roles.${role}`)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('members.familyHead')}
                </label>
                <input
                  type="text"
                  value={familyHead}
                  onChange={(e) => setFamilyHead(e.target.value)}
                  placeholder={t('members.familyHeadHint')}
                  className="app-input"
                />
              </div>
            </div>
          )}

          {/* SECTION 1: Primary Member Details */}
          <div className="app-subcard neon-glow-cyan space-y-3 p-3.5 sm:p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0082E6] dark:text-[#2DD4BF]">
              {isNewFamilyMode
                ? t('family.primaryMemberSection')
                : t('members.profileTitle')}
            </h3>

            {/* 1. Full Name + 2. Gender */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('members.name')} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="app-input"
                />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('family.gender')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Male', 'Female'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`h-10 rounded-2xl text-xs font-semibold transition ${
                        gender === g
                          ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                          : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8]'
                      }`}
                    >
                      {t(`family.genders.${g}`)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Phone & 4. WhatsApp */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('members.phone')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPhone(val);
                    if (sameAsPhone) setWhatsapp(val);
                  }}
                  className="app-input"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                    {t('members.whatsapp')}
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#0082E6] dark:text-[#2DD4BF]">
                    <input
                      type="checkbox"
                      checked={sameAsPhone}
                      onChange={(e) => {
                        setSameAsPhone(e.target.checked);
                        if (e.target.checked) setWhatsapp(phone);
                      }}
                      className="accent-[#14B8A6]"
                    />
                    <span>{t('members.sameAsPhone')}</span>
                  </label>
                </div>
                <input
                  type="tel"
                  disabled={sameAsPhone}
                  value={sameAsPhone ? phone : whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="app-input disabled:opacity-60"
                />
              </div>
            </div>

            {/* 5. Date of Birth & 6. Marital Status */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <DualDateInput
                id="primary-dob"
                label={t('members.birthDate')}
                value={birthDate}
                onChange={setBirthDate}
              />
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('family.maritalStatus')}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MARITAL_OPTIONS.map((ms) => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => setMaritalStatus(ms)}
                      className={`h-8 rounded-full px-2.5 text-[11px] font-semibold transition ${
                        maritalStatus === ms
                          ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                          : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8]'
                      }`}
                    >
                      {t(`family.maritalOptions.${ms}`)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 7. Baptism Status (Conditional Baptism Date ONLY if Baptized) */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('family.baptismStatus')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Baptized', 'Unbaptized'] as BaptismStatus[]).map((bs) => (
                    <button
                      key={bs}
                      type="button"
                      onClick={() => {
                        setBaptismStatus(bs);
                        if (bs === 'Unbaptized') setBaptismDate('');
                      }}
                      className={`h-9 rounded-2xl text-xs font-semibold transition ${
                        baptismStatus === bs
                          ? bs === 'Baptized'
                            ? 'bg-[#22C55E] text-[#080B11] shadow-[0_0_12px_-2px_rgba(34,197,94,0.5)]'
                            : 'bg-slate-600 text-white dark:bg-white/20 dark:text-white'
                          : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8]'
                      }`}
                    >
                      {t(`family.baptismOptions.${bs}`)}
                    </button>
                  ))}
                </div>
              </div>
              {baptismStatus === 'Baptized' && (
                <DualDateInput
                  id="primary-baptism"
                  label={t('members.baptismDate')}
                  value={baptismDate}
                  onChange={setBaptismDate}
                />
              )}
            </div>

            {/* 8. House Location (3-Way GPS / Map / Paste) */}
            <HouseLocationInput value={mapsLink} onChange={setMapsLink} />

            {/* 9. Address */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('members.address')}
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t('church.addressPlaceholder')}
                className="app-textarea"
              />
            </div>

            {/* 10. Attendance Category */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('members.category')}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {ATTENDANCE_OPTIONS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAttendanceCategory(cat)}
                    className={`h-9 rounded-2xl text-xs font-semibold transition ${attendancePillStyle(
                      cat,
                      attendanceCategory === cat
                    )}`}
                  >
                    {t(`members.filter${cat}`)}
                  </button>
                ))}
              </div>
            </div>

            {/* Pastoral Notes */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('members.notes')}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="app-textarea"
              />
            </div>
          </div>

          {/* SECTION 2: Conditional Marriage & Spouse Details */}
          {maritalStatus !== 'Single' && (
            <div className="app-subcard neon-glow-amber space-y-3 p-3.5 sm:p-4">
              <DualDateInput
                id="marriage-date"
                label={t('family.marriageDate')}
                value={marriageDate}
                onChange={setMarriageDate}
              />

              {isNewFamilyMode && maritalStatus === 'Married' && (
                <div className="rounded-2xl border border-amber-500/25 bg-white/70 p-3 dark:border-[#F59E0B]/30 dark:bg-[#111317] sm:p-3.5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-[#FCD34D]">
                      {spouseTitle}
                    </h4>
                    <span className="text-[10px] text-slate-400 dark:text-[#94A3B8]">
                      {t('family.inheritsAddressNote')}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                        {t('family.spouseName')}
                      </label>
                      <input
                        type="text"
                        value={spouse.name}
                        onChange={(e) =>
                          setSpouse((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder={t('family.spouseNamePlaceholder')}
                        className="app-input"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                          {t('members.phone')}
                        </label>
                        <input
                          type="tel"
                          value={spouse.phone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSpouse((prev) => ({
                              ...prev,
                              phone: val,
                              whatsapp: prev.sameAsPhone ? val : prev.whatsapp,
                            }));
                          }}
                          className="app-input"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                            {t('members.whatsapp')}
                          </label>
                          <label className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#0082E6] dark:text-[#2DD4BF]">
                            <input
                              type="checkbox"
                              checked={spouse.sameAsPhone}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setSpouse((prev) => ({
                                  ...prev,
                                  sameAsPhone: checked,
                                  whatsapp: checked ? prev.phone : prev.whatsapp,
                                }));
                              }}
                              className="accent-[#14B8A6]"
                            />
                            <span>{t('members.sameAsPhone')}</span>
                          </label>
                        </div>
                        <input
                          type="tel"
                          disabled={spouse.sameAsPhone}
                          value={spouse.sameAsPhone ? spouse.phone : spouse.whatsapp}
                          onChange={(e) =>
                            setSpouse((prev) => ({
                              ...prev,
                              whatsapp: e.target.value,
                            }))
                          }
                          className="app-input disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <DualDateInput
                        id="spouse-dob"
                        label={t('members.birthDate')}
                        value={spouse.birth_date}
                        onChange={(iso) =>
                          setSpouse((prev) => ({ ...prev, birth_date: iso }))
                        }
                      />
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                          {t('family.baptismStatus')}
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['Baptized', 'Unbaptized'] as BaptismStatus[]).map(
                            (bs) => (
                              <button
                                key={bs}
                                type="button"
                                onClick={() =>
                                  setSpouse((prev) => ({
                                    ...prev,
                                    baptism_status: bs,
                                    baptism_date:
                                      bs === 'Unbaptized' ? '' : prev.baptism_date,
                                  }))
                                }
                                className={`h-9 rounded-2xl text-xs font-semibold transition ${
                                  spouse.baptism_status === bs
                                    ? bs === 'Baptized'
                                      ? 'bg-[#22C55E] text-[#080B11]'
                                      : 'bg-slate-600 text-white dark:bg-white/20'
                                    : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                                }`}
                              >
                                {t(`family.baptismOptions.${bs}`)}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    {spouse.baptism_status === 'Baptized' && (
                      <DualDateInput
                        id="spouse-baptism"
                        label={t('members.baptismDate')}
                        value={spouse.baptism_date}
                        onChange={(iso) =>
                          setSpouse((prev) => ({ ...prev, baptism_date: iso }))
                        }
                      />
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                        {t('members.category')}
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ATTENDANCE_OPTIONS.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() =>
                              setSpouse((prev) => ({
                                ...prev,
                                attendance_category: cat,
                              }))
                            }
                            className={`h-8 rounded-2xl text-[11px] font-semibold transition ${attendancePillStyle(
                              cat,
                              spouse.attendance_category === cat
                            )}`}
                          >
                            {t(`members.filter${cat}`)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: Conditional Children Section (With Married-Child Cutoff) */}
          {isNewFamilyMode && maritalStatus !== 'Single' && (
            <div className="app-subcard neon-glow-blue space-y-3 p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-white">
                  {t('family.childrenAttendingQuestion')}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleChildrenAttending(false)}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold transition ${
                      !hasAttendingChildren
                        ? 'bg-slate-700 text-white dark:bg-white/20 dark:text-white'
                        : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8]'
                    }`}
                  >
                    {t('common.no')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleChildrenAttending(true)}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold transition ${
                      hasAttendingChildren
                        ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                        : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8]'
                    }`}
                  >
                    {t('common.yes')}
                  </button>
                </div>
              </div>

              {hasAttendingChildren && (
                <div className="space-y-3 pt-1">
                  {children.map((ch, idx) => {
                    const isMarriedChild = ch.child_marital_status === 'Married';
                    return (
                      <div
                        key={ch.localId}
                        className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-[#111317]"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0082E6] dark:text-[#60A5FA]">
                            {t('family.childNumber', { count: idx + 1 })}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeChild(ch.localId)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-red-500 hover:bg-red-500/10"
                            aria-label={t('church.remove')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                              {t('family.childName')}
                            </label>
                            <input
                              type="text"
                              value={ch.name}
                              onChange={(e) =>
                                updateChild(ch.localId, { name: e.target.value })
                              }
                              className="app-input"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                                {t('family.gender')}
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                {(['Male', 'Female'] as Gender[]).map((g) => (
                                  <button
                                    key={g}
                                    type="button"
                                    onClick={() =>
                                      updateChild(ch.localId, { gender: g })
                                    }
                                    className={`h-8 rounded-2xl text-xs font-semibold transition ${
                                      ch.gender === g
                                        ? 'bg-[#14B8A6] text-[#080B11]'
                                        : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                                    }`}
                                  >
                                    {t(`family.genders.${g}`)}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                                {t('family.maritalStatus')}
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                {(['Unmarried', 'Married'] as const).map(
                                  (ms) => (
                                    <button
                                      key={ms}
                                      type="button"
                                      onClick={() =>
                                        updateChild(ch.localId, {
                                          child_marital_status: ms,
                                        })
                                      }
                                      className={`h-8 rounded-2xl text-xs font-semibold transition ${
                                        ch.child_marital_status === ms
                                          ? ms === 'Married'
                                            ? 'bg-[#F59E0B] text-[#080B11]'
                                            : 'bg-[#14B8A6] text-[#080B11]'
                                          : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                                      }`}
                                    >
                                      {t(`family.childMarital.${ms}`)}
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          </div>

                          {/* CRITICAL CUTOFF RULE FOR MARRIED CHILDREN */}
                          {isMarriedChild ? (
                            <div className="neon-glow-amber flex items-start gap-2 rounded-2xl border border-[#F59E0B]/30 p-2.5 text-xs text-amber-800 dark:text-[#FCD34D]">
                              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                              <span>{t('family.marriedChildCutoffNotice')}</span>
                            </div>
                          ) : (
                            <div className="space-y-2.5 pt-1">
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                  <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                                    {t('members.phone')} ({t('common.optional')})
                                  </label>
                                  <input
                                    type="tel"
                                    value={ch.phone}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateChild(ch.localId, {
                                        phone: val,
                                        whatsapp: ch.sameAsPhone
                                          ? val
                                          : ch.whatsapp,
                                      });
                                    }}
                                    className="app-input"
                                  />
                                </div>
                                <div>
                                  <div className="mb-1 flex items-center justify-between">
                                    <label className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                                      {t('members.whatsapp')}
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#0082E6] dark:text-[#2DD4BF]">
                                      <input
                                        type="checkbox"
                                        checked={ch.sameAsPhone}
                                        onChange={(e) =>
                                          updateChild(ch.localId, {
                                            sameAsPhone: e.target.checked,
                                            whatsapp: e.target.checked
                                              ? ch.phone
                                              : ch.whatsapp,
                                          })
                                        }
                                        className="accent-[#14B8A6]"
                                      />
                                      <span>{t('members.sameAsPhone')}</span>
                                    </label>
                                  </div>
                                  <input
                                    type="tel"
                                    disabled={ch.sameAsPhone}
                                    value={
                                      ch.sameAsPhone ? ch.phone : ch.whatsapp
                                    }
                                    onChange={(e) =>
                                      updateChild(ch.localId, {
                                        whatsapp: e.target.value,
                                      })
                                    }
                                    className="app-input disabled:opacity-60"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <DualDateInput
                                  id={`child-dob-${ch.localId}`}
                                  label={t('members.birthDate')}
                                  value={ch.birth_date}
                                  onChange={(iso) =>
                                    updateChild(ch.localId, { birth_date: iso })
                                  }
                                />
                                <div>
                                  <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                                    {t('family.baptismStatus')}
                                  </label>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {(
                                      ['Baptized', 'Unbaptized'] as BaptismStatus[]
                                    ).map((bs) => (
                                      <button
                                        key={bs}
                                        type="button"
                                        onClick={() =>
                                          updateChild(ch.localId, {
                                            baptism_status: bs,
                                            baptism_date:
                                              bs === 'Unbaptized'
                                                ? ''
                                                : ch.baptism_date,
                                          })
                                        }
                                        className={`h-9 rounded-2xl text-xs font-semibold transition ${
                                          ch.baptism_status === bs
                                            ? bs === 'Baptized'
                                              ? 'bg-[#22C55E] text-[#080B11]'
                                              : 'bg-slate-600 text-white dark:bg-white/20'
                                            : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                                        }`}
                                      >
                                        {t(`family.baptismOptions.${bs}`)}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {ch.baptism_status === 'Baptized' && (
                                <DualDateInput
                                  id={`child-baptism-${ch.localId}`}
                                  label={t('members.baptismDate')}
                                  value={ch.baptism_date}
                                  onChange={(iso) =>
                                    updateChild(ch.localId, {
                                      baptism_date: iso,
                                    })
                                  }
                                />
                              )}

                              <div>
                                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                                  {t('members.category')}
                                </label>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {ATTENDANCE_OPTIONS.map((cat) => (
                                    <button
                                      key={cat}
                                      type="button"
                                      onClick={() =>
                                        updateChild(ch.localId, {
                                          attendance_category: cat,
                                        })
                                      }
                                      className={`h-8 rounded-2xl text-[11px] font-semibold transition ${attendancePillStyle(
                                        cat,
                                        ch.attendance_category === cat
                                      )}`}
                                    >
                                      {t(`members.filter${cat}`)}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setChildren((prev) => [...prev, createEmptyChild()])
                    }
                    className="app-btn-secondary h-9 w-full text-xs"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#06B6D4]" />
                    <span>{t('family.addChild')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {formBundle && formBundle.myRole !== 'Owner' && (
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

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="app-btn-secondary h-10 px-4 text-xs sm:text-sm"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="app-btn-primary h-10 px-5 text-xs sm:text-sm"
            >
              {saving
                ? t('common.loading')
                : formBundle?.myRole === 'Owner'
                  ? isNewFamilyMode
                    ? t('family.saveFamilyMember')
                    : t('common.save')
                  : t('common.submitForApproval')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
