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
      <div className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-5">
        <div className="mb-3 flex items-center justify-between sm:mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
            {t('invites.pendingBannerTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 sm:p-2"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-2.5 overflow-y-auto sm:space-y-3">
          {pendingIncomingTransfers.map((tr) => (
            <div
              key={tr.transfer_code}
              className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 sm:p-4"
            >
              <div className="flex items-start gap-2.5 sm:gap-3">
                <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0 text-blue-500 sm:h-5 sm:w-5" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {tr.church_names.join(', ')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 sm:text-xs">
                    {t('invites.transferFrom', {
                      name: tr.from_pastor_name,
                      email: tr.from_pastor_email,
                    })}
                  </p>
                  <button
                    type="button"
                    disabled={busyId === tr.transfer_code}
                    onClick={() => handleAcceptTransfer(tr)}
                    className="mt-2.5 h-8 rounded-lg bg-blue-600 px-3 text-[11px] font-semibold text-white hover:bg-blue-500 disabled:opacity-50 sm:mt-3 sm:min-h-[40px] sm:px-4 sm:py-1.5 sm:text-xs"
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
              className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3 sm:p-4"
            >
              <div className="flex items-start gap-2.5 sm:gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-500 sm:h-5 sm:w-5" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {inv.church_name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 sm:text-xs">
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
                    className="mt-2.5 h-8 rounded-lg bg-teal-600 px-3 text-[11px] font-semibold text-white hover:bg-teal-500 disabled:opacity-50 sm:mt-3 sm:min-h-[40px] sm:px-4 sm:py-1.5 sm:text-xs"
                  >
                    {busyId === inv.invite_code ? t('common.loading') : t('invites.acceptInvite')}
                  </button>
                </div>
              </div>
            </div>
          ))}

          <form onSubmit={handleManualInvite} className="border-t border-slate-200 pt-3 dark:border-slate-800 sm:pt-4">
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t('managers.inviteCodeLabel')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualInviteCode}
                onChange={(e) => setManualInviteCode(e.target.value.toUpperCase())}
                placeholder="ABCD1234"
                maxLength={8}
                className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs uppercase tracking-wider text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
              />
              <button
                type="submit"
                disabled={busyId === 'manual' || manualInviteCode.trim().length < 6}
                className="h-9 rounded-lg bg-teal-600 px-3.5 text-xs font-semibold text-white disabled:opacity-50 sm:min-h-[42px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm"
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
