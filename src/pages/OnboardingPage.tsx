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
    <div className="min-h-screen bg-[#F8FAFC] px-3 py-5 text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC] sm:px-4 sm:py-8">
      <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white sm:text-2xl">
              {t('onboarding.title')}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:mt-1 sm:text-sm">
              {t('onboarding.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:text-xs"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{t('auth.signOut')}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm">
            {error}
          </div>
        )}

        {/* Auto-detected transfers or manager invites */}
        {(pendingIncomingTransfers.length > 0 || pendingInvites.length > 0) && (
          <div className="space-y-2.5 rounded-xl border border-teal-500/30 bg-teal-500/10 p-3.5 sm:space-y-3 sm:rounded-2xl sm:p-5">
            <h2 className="text-xs font-semibold text-teal-800 dark:text-teal-200 sm:text-sm">
              {t('invites.pendingBannerTitle')}
            </h2>
            {pendingIncomingTransfers.map((tr) => (
              <div
                key={tr.transfer_code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3 shadow-sm dark:bg-slate-900 sm:gap-3 sm:rounded-xl sm:p-4"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                    {tr.church_names.join(', ')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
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
                  className="h-8 rounded-lg bg-blue-600 px-3 text-[11px] font-semibold text-white hover:bg-blue-500 sm:min-h-[42px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
                >
                  {t('invites.acceptImport')}
                </button>
              </div>
            ))}
            {pendingInvites.map((inv) => (
              <div
                key={inv.invite_code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3 shadow-sm dark:bg-slate-900 sm:gap-3 sm:rounded-xl sm:p-4"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                    {inv.church_name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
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
                  className="h-8 rounded-lg bg-teal-600 px-3 text-[11px] font-semibold text-white hover:bg-teal-500 sm:min-h-[42px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
                >
                  {t('invites.acceptInvite')}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Two Primary Action Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:gap-5 md:grid-cols-2">
          {/* Card 1: Import Church(es) */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-6">
            <div>
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 sm:mb-4 sm:h-12 sm:w-12 sm:rounded-2xl">
                <ArrowRightLeft className="h-4 w-4 sm:h-6 sm:w-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {t('onboarding.importCardTitle')}
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 sm:mt-2 sm:text-sm">
                {t('onboarding.importCardDesc')}
              </p>

              <form onSubmit={handleVerifyCode} className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                <input
                  type="text"
                  value={transferCode}
                  onChange={(e) => setTransferCode(e.target.value.toUpperCase())}
                  placeholder={t('onboarding.enterCodePlaceholder')}
                  maxLength={8}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-xs uppercase tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={busy || transferCode.trim().length < 6}
                  className="h-9 w-full rounded-lg border border-blue-600/30 bg-blue-600/10 px-4 text-xs font-semibold text-blue-700 hover:bg-blue-600/20 disabled:opacity-50 dark:text-blue-300 sm:min-h-[44px] sm:rounded-xl sm:py-2 sm:text-sm"
                >
                  {t('onboarding.previewAndImport')}
                </button>
              </form>

              {previewTransfer && (
                <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 sm:mt-4 sm:rounded-xl sm:p-3.5">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {previewTransfer.church_names.join(', ')}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 sm:text-xs">
                    {t('invites.transferFrom', {
                      name: previewTransfer.from_pastor_name,
                      email: previewTransfer.from_pastor_email,
                    })}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAcceptTransfer(previewTransfer)}
                    className="mt-2.5 h-9 w-full rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 sm:mt-3 sm:min-h-[42px] sm:rounded-xl sm:py-2 sm:text-sm"
                  >
                    {t('transfer.acceptImport')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Create Church Manually */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-6">
            <div>
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 sm:mb-4 sm:h-12 sm:w-12 sm:rounded-2xl">
                <Building2 className="h-4 w-4 sm:h-6 sm:w-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {t('onboarding.createCardTitle')}
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 sm:mt-2 sm:text-sm">
                {t('onboarding.createCardDesc')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950 sm:mt-6 sm:min-h-[48px] sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
            >
              <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5" />
              <span>{t('church.createTitle')}</span>
            </button>
          </div>
        </div>

        {/* Optional Manager Invite Code entry for invited church helpers */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
            <ShieldCheck className="h-4 w-4 text-teal-500" />
            <span>{t('managers.inviteCodeLabel')}</span>
          </div>
          <div className="mt-2.5 flex gap-2 sm:mt-3">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="ABCD1234"
              maxLength={8}
              className="h-9 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-xs uppercase tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
            />
            <button
              type="button"
              disabled={busy || inviteCode.trim().length < 6}
              onClick={() => handleAcceptInvite(inviteCode)}
              className="h-9 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white disabled:opacity-50 dark:bg-slate-700 sm:min-h-[42px] sm:rounded-xl sm:px-4 sm:py-2"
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
