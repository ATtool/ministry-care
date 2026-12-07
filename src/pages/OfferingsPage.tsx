import React, { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  IndianRupee,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import {
  deleteOfferingDirect,
  proposeOfferingChange,
  saveOfferingDirect,
  type OfferingFormInput,
} from '../services/offerings';
import type {
  ChurchDataBundle,
  FundCategory,
  Offering,
  OfferingEntryType,
  PaymentMode,
} from '../types';
import { currentMonthISO, formatINR, todayISO } from '../utils/helpers';

const ENTRY_TYPES: OfferingEntryType[] = [
  'Weekly Offering',
  'Monthly Summary',
  'Special Offering',
];
const FUNDS: FundCategory[] = [
  'Tithe',
  'General Offering',
  'Building Fund',
  'Welfare & Mission',
  'Custom',
];
const MODES: PaymentMode[] = ['Cash', 'UPI', 'Bank'];

export const OfferingsPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    bundles,
    selectedChurchId,
    firebaseUser,
    profile,
    hideAmounts,
    setHideAmounts,
    showToast,
  } = useApp();

  const [monthFilter, setMonthFilter] = useState(currentMonthISO());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<{
    offering: Offering;
    bundle: ChurchDataBundle;
  } | null>(null);

  const [targetChurchId, setTargetChurchId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [entryType, setEntryType] = useState<OfferingEntryType>('Weekly Offering');
  const [fundCategory, setFundCategory] = useState<FundCategory>('General Offering');
  const [customFundName, setCustomFundName] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [notes, setNotes] = useState('');
  const [managerNote, setManagerNote] = useState('');
  const [saving, setSaving] = useState(false);

  const scopedBundles = useMemo(() => {
    const base =
      selectedChurchId === 'all'
        ? bundles
        : bundles.filter((b) => b.church.id === selectedChurchId);
    return base.filter(
      (b) =>
        b.myRole === 'Owner' ||
        b.myPermissions.can_view_offerings ||
        b.myPermissions.can_submit_offerings
    );
  }, [bundles, selectedChurchId]);

  const canViewAny = useMemo(
    () =>
      scopedBundles.some(
        (b) => b.myRole === 'Owner' || b.myPermissions.can_view_offerings
      ),
    [scopedBundles]
  );

  const canSubmitAny = useMemo(
    () =>
      scopedBundles.some(
        (b) => b.myRole === 'Owner' || b.myPermissions.can_submit_offerings
      ),
    [scopedBundles]
  );

  const monthOfferings = useMemo(() => {
    const items: { offering: Offering; bundle: ChurchDataBundle }[] = [];
    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_offerings) continue;
      for (const o of b.offerings) {
        if (monthFilter && !o.date.startsWith(monthFilter)) continue;
        items.push({ offering: o, bundle: b });
      }
    }
    return items.sort((a, b) => b.offering.date.localeCompare(a.offering.date));
  }, [scopedBundles, monthFilter]);

  const { totalConfirmed, byFund } = useMemo(() => {
    let total = 0;
    const map: Record<string, number> = {};
    for (const { offering } of monthOfferings) {
      if (offering.status !== 'Confirmed') continue;
      total += offering.amount;
      const key =
        offering.fund_category === 'Custom' && offering.custom_fund_name
          ? offering.custom_fund_name
          : t(`offerings.funds.${offering.fund_category}`);
      map[key] = (map[key] || 0) + offering.amount;
    }
    return { totalConfirmed: total, byFund: map };
  }, [monthOfferings, t]);

  const openAdd = () => {
    const submittable = scopedBundles.filter(
      (b) => b.myRole === 'Owner' || b.myPermissions.can_submit_offerings
    );
    if (!submittable[0]) return;
    setEditing(null);
    setTargetChurchId(submittable[0].church.id);
    setDate(todayISO());
    setEntryType('Weekly Offering');
    setFundCategory('General Offering');
    setCustomFundName('');
    setAmount('');
    setPaymentMode('Cash');
    setNotes('');
    setManagerNote('');
    setFormOpen(true);
  };

  const openEdit = (offering: Offering, bundle: ChurchDataBundle) => {
    setEditing({ offering, bundle });
    setTargetChurchId(bundle.church.id);
    setDate(offering.date);
    setEntryType(offering.entry_type);
    setFundCategory(offering.fund_category);
    setCustomFundName(offering.custom_fund_name || '');
    setAmount(String(offering.amount));
    setPaymentMode(offering.payment_mode);
    setNotes(offering.notes || '');
    setManagerNote('');
    setFormOpen(true);
  };

  const formBundle = useMemo(
    () => bundles.find((b) => b.church.id === targetChurchId) || null,
    [bundles, targetChurchId]
  );

  // Editing/deleting confirmed offering by a Manager ALWAYS routes through pending_changes
  const canDirectSubmit = useMemo(() => {
    if (!formBundle) return false;
    if (formBundle.myRole === 'Owner') return true;
    if (editing) return false; // Manager edits ALWAYS require Pastor Diff Approval
    return (
      formBundle.myPermissions.can_submit_offerings &&
      formBundle.myPermissions.direct_submit_routine_offerings
    );
  }, [formBundle, editing]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBundle || !firebaseUser) return;
    if (!canDirectSubmit && !managerNote.trim()) {
      showToast(t('members.managerNote'), 'error');
      return;
    }

    const input: OfferingFormInput = {
      date,
      entry_type: entryType,
      fund_category: fundCategory,
      custom_fund_name: customFundName,
      amount: Number(amount) || 0,
      payment_mode: paymentMode,
      notes,
    };

    setSaving(true);
    try {
      if (canDirectSubmit) {
        await saveOfferingDirect({
          churchId: formBundle.church.id,
          input,
          enteredByUid: firebaseUser.uid,
          enteredByName: profile?.display_name || firebaseUser.displayName || 'Pastor',
          existingId: editing?.offering.id,
        });
        showToast(t('common.saved'));
      } else {
        await proposeOfferingChange({
          churchId: formBundle.church.id,
          churchName: formBundle.church.name,
          actionType: editing ? 'update' : 'create',
          existingOffering: editing?.offering || null,
          input,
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

  const handleDelete = async (offering: Offering, bundle: ChurchDataBundle) => {
    if (!firebaseUser) return;
    if (bundle.myRole === 'Owner') {
      if (!window.confirm(t('offerings.deleteConfirm'))) return;
      try {
        await deleteOfferingDirect(bundle.church.id, offering.id);
        showToast(t('common.saved'));
      } catch {
        showToast(t('common.errorGeneric'), 'error');
      }
    } else {
      const reason = window.prompt(t('members.managerNote'));
      if (!reason?.trim()) return;
      try {
        await proposeOfferingChange({
          churchId: bundle.church.id,
          churchName: bundle.church.name,
          actionType: 'delete',
          existingOffering: offering,
          input: {
            date: offering.date,
            entry_type: offering.entry_type,
            fund_category: offering.fund_category,
            custom_fund_name: offering.custom_fund_name,
            amount: offering.amount,
            payment_mode: offering.payment_mode,
            notes: offering.notes,
          },
          submittedByUid: firebaseUser.uid,
          submittedByName: profile?.display_name || firebaseUser.displayName || 'Manager',
          submittedByRole: bundle.myRole,
          managerNote: reason,
        });
        showToast(t('common.submittedForApproval'));
      } catch {
        showToast(t('common.errorGeneric'), 'error');
      }
    }
  };

  if (scopedBundles.length === 0) {
    return (
      <div className="space-y-4">
        <ChurchSelectorBar />
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111827]">
          <Lock className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {t('offerings.noAccess')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ChurchSelectorBar />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {t('offerings.title')}
        </h1>
        {canSubmitAny && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
          >
            <Plus className="h-4 w-4" />
            <span>{t('offerings.addOffering')}</span>
          </button>
        )}
      </div>

      {canViewAny && (
        <>
          {/* Month Selector & Total Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('offerings.totalConfirmed')}
              </p>
              <div className="mt-1 flex items-center gap-3">
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  {hideAmounts ? '₹ •••••' : formatINR(totalConfirmed)}
                </p>
                <button
                  type="button"
                  onClick={() => setHideAmounts(!hideAmounts)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={hideAmounts ? t('home.showAmount') : t('home.hideAmount')}
                >
                  {hideAmounts ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                {t('offerings.month')}
              </label>
              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Fund Breakdown */}
          {Object.keys(byFund).length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(byFund).map(([fundName, sum]) => (
                <div
                  key={fundName}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                    {fundName}
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {hideAmounts ? '₹ •••' : formatINR(sum)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Chronological Entry Cards */}
          {monthOfferings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-[#111827]">
              <IndianRupee className="mx-auto h-9 w-9 text-slate-400" />
              <p className="mt-2 text-sm text-slate-500">{t('offerings.empty')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {monthOfferings.map(({ offering, bundle }) => {
                const fundLabel =
                  offering.fund_category === 'Custom' && offering.custom_fund_name
                    ? offering.custom_fund_name
                    : t(`offerings.funds.${offering.fund_category}`);
                return (
                  <div
                    key={`${bundle.church.id}_${offering.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {fundLabel}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {t(`offerings.entryTypes.${offering.entry_type}`)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            offering.status === 'Confirmed'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {offering.status === 'Confirmed'
                            ? t('offerings.confirmed')
                            : t('offerings.pendingApproval')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {offering.date} • {t(`offerings.modes.${offering.payment_mode}`)}
                        {scopedBundles.length > 1 ? ` • ${bundle.church.name}` : ''}
                        {offering.entered_by_name ? ` • ${offering.entered_by_name}` : ''}
                      </p>
                      {offering.notes && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {offering.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-slate-900 dark:text-white">
                        {hideAmounts ? '₹ ••••' : formatINR(offering.amount)}
                      </span>
                      {(bundle.myRole === 'Owner' ||
                        bundle.myPermissions.can_submit_offerings) && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(offering, bundle)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label={t('common.edit')}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(offering, bundle)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                            aria-label={t('common.delete')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Offering Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? t('offerings.editOffering') : t('offerings.addOffering')}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-5">
              {!editing && scopedBundles.length > 1 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('visits.selectChurch')}
                  </label>
                  <select
                    value={targetChurchId}
                    onChange={(e) => setTargetChurchId(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {scopedBundles
                      .filter(
                        (b) =>
                          b.myRole === 'Owner' || b.myPermissions.can_submit_offerings
                      )
                      .map((b) => (
                        <option key={b.church.id} value={b.church.id}>
                          {b.church.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('offerings.date')}
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('offerings.amount')} (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('offerings.entryType')}
                  </label>
                  <select
                    value={entryType}
                    onChange={(e) =>
                      setEntryType(e.target.value as OfferingEntryType)
                    }
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {ENTRY_TYPES.map((et) => (
                      <option key={et} value={et}>
                        {t(`offerings.entryTypes.${et}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('offerings.paymentMode')}
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {MODES.map((m) => (
                      <option key={m} value={m}>
                        {t(`offerings.modes.${m}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('offerings.fundCategory')}
                </label>
                <select
                  value={fundCategory}
                  onChange={(e) => setFundCategory(e.target.value as FundCategory)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {FUNDS.map((f) => (
                    <option key={f} value={f}>
                      {t(`offerings.funds.${f}`)}
                    </option>
                  ))}
                </select>
              </div>

              {fundCategory === 'Custom' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('offerings.customFundName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={customFundName}
                    onChange={(e) => setCustomFundName(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('offerings.notes')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {!canDirectSubmit && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <label className="mb-1 block text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {t('members.managerNote')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={managerNote}
                    onChange={(e) => setManagerNote(e.target.value)}
                    placeholder={t('members.managerNotePlaceholder')}
                    className="min-h-[40px] w-full rounded-lg border border-amber-500/30 bg-white px-3 py-1.5 text-sm text-slate-900 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
                >
                  {saving
                    ? t('common.loading')
                    : canDirectSubmit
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
