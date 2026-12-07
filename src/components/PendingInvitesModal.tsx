import React, { useState } from 'react';
import { ArrowRightLeft, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { acceptManagerInvite } from '../services/managers';
import { acceptAndImportTransfer } from '../services/transfers';
import type { ChurchTransfer, ManagerInvite } from '../types';

interface PendingInvitesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PendingInvitesModal: React.FC<PendingInvitesModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const {
    firebaseUser,
    profile,
    pendingInvites,
    pendingIncomingTransfers,
    refreshIncomingInvites,
    showToast,
  } = useApp();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [manualInviteCode, setManualInviteCode] = useState('');

  if (!isOpen) return null;

  const handleAcceptInvite = async (invite: ManagerInvite) => {
    if (!firebaseUser) return;
    setBusyId(invite.invite_code);
    try {
      await acceptManagerInvite({
        inviteCode: invite.invite_code,
        userUid: firebaseUser.uid,
        userEmail: firebaseUser.email || profile?.email || '',
        userName: profile?.display_name || firebaseUser.displayName || 'Manager',
      });
      await refreshIncomingInvites();
      showToast(t('invites.inviteAccepted'));
    } catch (err: unknown) {
      showToast((err as Error)?.message || t('common.errorGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleManualInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !manualInviteCode.trim()) return;
    setBusyId('manual');
    try {
      await acceptManagerInvite({
        inviteCode: manualInviteCode.trim().toUpperCase(),
        userUid: firebaseUser.uid,
        userEmail: firebaseUser.email || profile?.email || '',
        userName: profile?.display_name || firebaseUser.displayName || 'Manager',
      });
      setManualInviteCode('');
      await refreshIncomingInvites();
      showToast(t('invites.inviteAccepted'));
      onClose();
    } catch (err: unknown) {
      showToast((err as Error)?.message || t('common.errorGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptTransfer = async (transfer: ChurchTransfer) => {
    if (!firebaseUser) return;
    setBusyId(transfer.transfer_code);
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
      showToast((err as Error)?.message || t('common.errorGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-2xl bg-white p-4 shadow-2xl dark:bg-[#0D0D0F] dark:ring-1 dark:ring-white/10 sm:rounded-2xl sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            {t('invites.pendingBannerTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-2.5 overflow-y-auto">
          {pendingIncomingTransfers.map((tr) => (
            <div
              key={tr.transfer_code}
              className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#141416]"
            >
              <div className="flex items-start gap-2.5">
                <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0 text-[#0082E6] dark:text-white" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {tr.church_names.join(', ')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                    {t('invites.transferFrom', {
                      name: tr.from_pastor_name,
                      email: tr.from_pastor_email,
                    })}
                  </p>
                  <button
                    type="button"
                    disabled={busyId === tr.transfer_code}
                    onClick={() => handleAcceptTransfer(tr)}
                    className="mc-btn-primary mt-2.5 h-8 px-3 text-[11px]"
                  >
                    {busyId === tr.transfer_code ? t('common.loading') : t('invites.acceptImport')}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {pendingInvites.map((inv) => (
            <div
              key={inv.invite_code}
              className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#141416]"
            >
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0082E6] dark:text-white" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {inv.church_name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                    {t('invites.managerInviteFrom', {
                      role: t(`managers.roles.${inv.role}`),
                      church: inv.church_name,
                      name: inv.pastor_name,
                    })}
                  </p>
                  <button
                    type="button"
                    disabled={busyId === inv.invite_code}
                    onClick={() => handleAcceptInvite(inv)}
                    className="mc-btn-primary mt-2.5 h-8 px-3 text-[11px]"
                  >
                    {busyId === inv.invite_code ? t('common.loading') : t('invites.acceptInvite')}
                  </button>
                </div>
              </div>
            </div>
          ))}

          <form onSubmit={handleManualInvite} className="border-t border-slate-100 pt-3 dark:border-white/[0.08]">
            <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-zinc-400">
              {t('managers.inviteCodeLabel')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualInviteCode}
                onChange={(e) => setManualInviteCode(e.target.value.toUpperCase())}
                placeholder="ABCD1234"
                maxLength={8}
                className="mc-input flex-1 font-mono uppercase tracking-wider"
              />
              <button
                type="submit"
                disabled={busyId === 'manual' || manualInviteCode.trim().length < 6}
                className="mc-btn-primary h-9 px-3.5 text-xs sm:h-10"
              >
                {t('invites.acceptInvite')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
