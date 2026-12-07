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
    <div className="min-h-screen bg-[#F5F7FA] px-3.5 py-6 text-[#0F172A] dark:bg-[#000000] dark:text-white sm:px-4 sm:py-8">
      <div className="mx-auto max-w-3xl space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white sm:text-2xl">
              {t('onboarding.title')}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
              {t('onboarding.subtitle')}
            </p>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="mc-btn-ghost h-8 rounded-full px-3 text-[11px]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('auth.signOut')}</span>
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Auto-detected transfers or manager invites */}
        {(pendingIncomingTransfers.length > 0 || pendingInvites.length > 0) && (
          <div className="mc-sheet divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            <div className="px-3.5 py-2.5 text-xs font-semibold text-[#0082E6] dark:text-white">
              {t('invites.pendingBannerTitle')}
            </div>
            {pendingIncomingTransfers.map((tr) => (
              <div
                key={tr.transfer_code}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {tr.church_names.join(', ')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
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
                  className="mc-btn-primary h-8 px-3 text-[11px]"
                >
                  {t('invites.acceptImport')}
                </button>
              </div>
            ))}
            {pendingInvites.map((inv) => (
              <div
                key={inv.invite_code}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {inv.church_name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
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
                  className="mc-btn-primary h-8 px-3 text-[11px]"
                >
                  {t('invites.acceptInvite')}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Two Primary Action Cards */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* Card 1: Import Church(es) */}
          <div className="mc-sheet flex flex-col justify-between p-4 sm:p-5">
            <div>
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0082E6]/10 text-[#0082E6] dark:bg-white/[0.08] dark:text-white">
                <ArrowRightLeft className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {t('onboarding.importCardTitle')}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                {t('onboarding.importCardDesc')}
              </p>

              <form onSubmit={handleVerifyCode} className="mt-3 space-y-2">
                <input
                  type="text"
                  value={transferCode}
                  onChange={(e) => setTransferCode(e.target.value.toUpperCase())}
                  placeholder={t('onboarding.enterCodePlaceholder')}
                  maxLength={8}
                  className="mc-input font-mono uppercase tracking-widest"
                />
                <button
                  type="submit"
                  disabled={busy || transferCode.trim().length < 6}
                  className="mc-btn-ghost h-9 w-full text-xs text-[#0082E6] dark:text-white"
                >
                  {t('onboarding.previewAndImport')}
                </button>
              </form>

              {previewTransfer && (
                <div className="mt-3 rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#141416]">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {previewTransfer.church_names.join(', ')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                    {t('invites.transferFrom', {
                      name: previewTransfer.from_pastor_name,
                      email: previewTransfer.from_pastor_email,
                    })}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAcceptTransfer(previewTransfer)}
                    className="mt-2.5 h-8 w-full rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
                  >
                    {t('transfer.acceptImport')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Create Church Manually */}
          <div className="mc-sheet flex flex-col justify-between p-4 sm:p-5">
            <div>
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0082E6]/10 text-[#0082E6] dark:bg-white/[0.08] dark:text-white">
                <Building2 className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {t('onboarding.createCardTitle')}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                {t('onboarding.createCardDesc')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mc-btn-primary mt-4 h-10 w-full text-xs sm:text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{t('church.createTitle')}</span>
            </button>
          </div>
        </div>

        {/* Optional Manager Invite Code entry */}
        <div className="mc-sheet p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-zinc-200">
            <ShieldCheck className="h-4 w-4 text-[#0082E6] dark:text-white" />
            <span>{t('managers.inviteCodeLabel')}</span>
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="ABCD1234"
              maxLength={8}
              className="mc-input flex-1 font-mono uppercase tracking-widest"
            />
            <button
              type="button"
              disabled={busy || inviteCode.trim().length < 6}
              onClick={() => handleAcceptInvite(inviteCode)}
              className="mc-btn-primary h-9 px-3.5 text-xs sm:h-10"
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
