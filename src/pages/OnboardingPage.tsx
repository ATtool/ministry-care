import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Building2,
  LogOut,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchFormModal } from '../components/ChurchFormModal';
import { acceptManagerInvite } from '../services/managers';
import { acceptAndImportTransfer, verifyTransferCode } from '../services/transfers';
import type { ChurchTransfer, ManagerInvite } from '../types';

export const OnboardingPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    firebaseUser,
    profile,
    language,
    setLanguage,
    pendingInvites,
    pendingIncomingTransfers,
    refreshIncomingInvites,
    signOut,
    showToast,
  } = useApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [transferCode, setTransferCode] = useState('');
  const [previewTransfer, setPreviewTransfer] = useState<ChurchTransfer | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !transferCode.trim()) return;
    setError('');
    setBusy(true);
    try {
      const tr = await verifyTransferCode(
        transferCode,
        firebaseUser.email || profile?.email || ''
      );
      setPreviewTransfer(tr);
    } catch (err: unknown) {
      setPreviewTransfer(null);
      setError((err as Error)?.message || t('common.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptTransfer = async (transfer: ChurchTransfer) => {
    if (!firebaseUser) return;
    setError('');
    setBusy(true);
    try {
      await acceptAndImportTransfer({
        transfer,
        incomingUid: firebaseUser.uid,
        incomingEmail: firebaseUser.email || profile?.email || '',
        incomingName: profile?.display_name || firebaseUser.displayName || 'Pastor',
      });
      await refreshIncomingInvites();
      showToast(t('invites.transferAccepted'));
    } catch (err: unknown) {
      setError((err as Error)?.message || t('common.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInvite = async (inv: ManagerInvite | string) => {
    if (!firebaseUser) return;
    setError('');
    setBusy(true);
    try {
      const code = typeof inv === 'string' ? inv.trim().toUpperCase() : inv.invite_code;
      await acceptManagerInvite({
        inviteCode: code,
        userUid: firebaseUser.uid,
        userEmail: firebaseUser.email || profile?.email || '',
        userName: profile?.display_name || firebaseUser.displayName || 'Manager',
      });
      await refreshIncomingInvites();
      showToast(t('invites.inviteAccepted'));
    } catch (err: unknown) {
      setError((err as Error)?.message || t('common.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {t('onboarding.title')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t('onboarding.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  language === 'en'
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  language === 'ta'
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <LogOut className="h-4 w-4" />
              <span>{t('auth.signOut')}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Auto-detected transfers or manager invites */}
        {(pendingIncomingTransfers.length > 0 || pendingInvites.length > 0) && (
          <div className="space-y-3 rounded-2xl border border-teal-500/30 bg-teal-500/10 p-5">
            <h2 className="text-sm font-semibold text-teal-800 dark:text-teal-200">
              {t('invites.pendingBannerTitle')}
            </h2>
            {pendingIncomingTransfers.map((tr) => (
              <div
                key={tr.transfer_code}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {tr.church_names.join(', ')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('invites.transferFrom', {
                      name: tr.from_pastor_name,
                      email: tr.from_pastor_email,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAcceptTransfer(tr)}
                  className="min-h-[42px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  {t('invites.acceptImport')}
                </button>
              </div>
            ))}
            {pendingInvites.map((inv) => (
              <div
                key={inv.invite_code}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {inv.church_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('invites.managerInviteFrom', {
                      role: t(`managers.roles.${inv.role}`),
                      church: inv.church_name,
                      name: inv.pastor_name,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAcceptInvite(inv)}
                  className="min-h-[42px] rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
                >
                  {t('invites.acceptInvite')}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Two Primary Action Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Card 1: Import Church(es) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
            <div>
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
                <ArrowRightLeft className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('onboarding.importCardTitle')}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {t('onboarding.importCardDesc')}
              </p>

              <form onSubmit={handleVerifyCode} className="mt-4 space-y-3">
                <input
                  type="text"
                  value={transferCode}
                  onChange={(e) => setTransferCode(e.target.value.toUpperCase())}
                  placeholder={t('onboarding.enterCodePlaceholder')}
                  maxLength={8}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-mono uppercase tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy || transferCode.trim().length < 6}
                  className="min-h-[44px] w-full rounded-xl border border-blue-600/30 bg-blue-600/10 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-600/20 disabled:opacity-50 dark:text-blue-300"
                >
                  {t('onboarding.previewAndImport')}
                </button>
              </form>

              {previewTransfer && (
                <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {previewTransfer.church_names.join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {t('invites.transferFrom', {
                      name: previewTransfer.from_pastor_name,
                      email: previewTransfer.from_pastor_email,
                    })}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAcceptTransfer(previewTransfer)}
                    className="mt-3 min-h-[42px] w-full rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
                  >
                    {t('transfer.acceptImport')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Create Church Manually */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
            <div>
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                <Building2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('onboarding.createCardTitle')}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {t('onboarding.createCardDesc')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
            >
              <PlusCircle className="h-5 w-5" />
              <span>{t('church.createTitle')}</span>
            </button>
          </div>
        </div>

        {/* Optional Manager Invite Code entry for invited church helpers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <ShieldCheck className="h-4 w-4 text-teal-500" />
            <span>{t('managers.inviteCodeLabel')}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="ABCD1234"
              maxLength={8}
              className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-mono uppercase tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              disabled={busy || inviteCode.trim().length < 6}
              onClick={() => handleAcceptInvite(inviteCode)}
              className="min-h-[42px] rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-slate-700"
            >
              {t('invites.acceptInvite')}
            </button>
          </div>
        </div>
      </div>

      <ChurchFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
};
