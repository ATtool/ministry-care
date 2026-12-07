import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Copy,
  Download,
  MessageCircle,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import {
  acceptAndImportTransfer,
  cancelChurchTransfer,
  createChurchTransfer,
  fetchPendingOutgoingTransfers,
  verifyTransferCode,
} from '../services/transfers';
import type { ChurchTransfer } from '../types';
import { makeWhatsAppShareTextLink } from '../utils/helpers';

export const TransferPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    bundles,
    firebaseUser,
    profile,
    pendingIncomingTransfers,
    refreshIncomingInvites,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<'transfer' | 'import'>(
    searchParams.get('mode') === 'import' ? 'import' : 'transfer'
  );

  // Outgoing Transfer state
  const ownedChurches = useMemo(
    () => bundles.filter((b) => b.myRole === 'Owner').map((b) => b.church),
    [bundles]
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toEmail, setToEmail] = useState('');
  const [keepManagers, setKeepManagers] = useState(true);
  const [outgoingList, setOutgoingList] = useState<ChurchTransfer[]>([]);
  const [createdTransfer, setCreatedTransfer] = useState<ChurchTransfer | null>(null);

  // Import state
  const [importCode, setImportCode] = useState('');
  const [verifiedTransfer, setVerifiedTransfer] = useState<ChurchTransfer | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const loadOutgoing = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      const list = await fetchPendingOutgoingTransfers(firebaseUser.uid);
      setOutgoingList(list);
    } catch {
      // ignore offline
    }
  }, [firebaseUser]);

  useEffect(() => {
    loadOutgoing();
  }, [loadOutgoing]);

  const toggleChurchSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || selectedIds.length === 0 || !toEmail.trim()) return;
    const chosen = ownedChurches.filter((c) => selectedIds.includes(c.id));
    setBusy(true);
    try {
      const tr = await createChurchTransfer({
        fromPastorUid: firebaseUser.uid,
        fromPastorEmail: firebaseUser.email || profile?.email || '',
        fromPastorName: profile?.display_name || firebaseUser.displayName || 'Pastor',
        toPastorEmail: toEmail,
        churches: chosen,
        keepManagers,
      });
      setCreatedTransfer(tr);
      setSelectedIds([]);
      setToEmail('');
      await loadOutgoing();
      showToast(t('common.saved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelTransfer = async (tr: ChurchTransfer) => {
    setBusy(true);
    try {
      await cancelChurchTransfer(tr);
      await loadOutgoing();
      showToast(t('common.saved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !importCode.trim()) return;
    setBusy(true);
    try {
      const tr = await verifyTransferCode(
        importCode,
        firebaseUser.email || profile?.email || ''
      );
      setVerifiedTransfer(tr);
    } catch (err: unknown) {
      setVerifiedTransfer(null);
      showToast((err as Error)?.message || t('common.errorGeneric'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptImport = async (tr: ChurchTransfer) => {
    if (!firebaseUser) return;
    setBusy(true);
    try {
      await acceptAndImportTransfer({
        transfer: tr,
        incomingUid: firebaseUser.uid,
        incomingEmail: firebaseUser.email || profile?.email || '',
        incomingName: profile?.display_name || firebaseUser.displayName || 'Pastor',
      });
      await refreshIncomingInvites();
      showToast(t('invites.transferAccepted'));
      navigate('/churches');
    } catch (err: unknown) {
      showToast((err as Error)?.message || t('common.errorGeneric'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const shareText = (tr: ChurchTransfer) =>
    t('transfer.transferShareMsg', {
      churches: tr.church_names.join(', '),
      email: tr.to_pastor_email,
      code: tr.transfer_code,
    });

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/churches')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 sm:h-10 sm:w-10 sm:rounded-xl"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
        <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
          {mode === 'transfer' ? t('transfer.title') : t('transfer.importTitle')}
        </h1>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827] sm:gap-2 sm:rounded-2xl sm:p-1.5">
        <button
          type="button"
          onClick={() => setMode('transfer')}
          className={`flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold sm:min-h-[42px] sm:gap-2 sm:rounded-xl sm:text-sm ${
            mode === 'transfer'
              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <ArrowRightLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>{t('transfer.title')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('import')}
          className={`flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold sm:min-h-[42px] sm:gap-2 sm:rounded-xl sm:text-sm ${
            mode === 'import'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>{t('transfer.importTitle')}</span>
        </button>
      </div>

      {mode === 'transfer' && (
        <div className="space-y-3.5 sm:space-y-5">
          {createdTransfer && (
            <div className="rounded-xl border border-teal-500/40 bg-teal-500/10 p-3.5 text-center sm:rounded-2xl sm:p-5">
              <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-200 sm:text-xs">
                {t('transfer.codeLabel')}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-teal-700 dark:text-teal-300 sm:text-3xl">
                {createdTransfer.transfer_code}
              </p>
              <div className="mt-3 flex justify-center gap-2 sm:mt-4 sm:gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(createdTransfer.transfer_code);
                    showToast(t('common.copied'));
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:min-h-[40px] sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2"
                >
                  <Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>{t('common.copy')}</span>
                </button>
                <a
                  href={makeWhatsAppShareTextLink(shareText(createdTransfer))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white sm:min-h-[40px] sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2"
                >
                  <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>{t('transfer.shareTransfer')}</span>
                </a>
              </div>
            </div>
          )}

          <form
            onSubmit={handleGenerateTransfer}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:space-y-4 sm:rounded-2xl sm:p-5"
          >
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300 sm:mb-2">
                {t('transfer.selectChurches')}
              </label>
              <div className="space-y-1.5 sm:space-y-2">
                {ownedChurches.map((ch) => (
                  <label
                    key={ch.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-2.5 dark:border-slate-800 sm:gap-3 sm:rounded-xl sm:p-3"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(ch.id)}
                      onChange={() => toggleChurchSelection(ch.id)}
                      className="h-4 w-4 accent-teal-600"
                    />
                    <span className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                      {ch.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t('transfer.incomingEmail')} *
              </label>
              <input
                type="email"
                required
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="newpastor@gmail.com"
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setKeepManagers(true)}
                className={`h-9 rounded-lg border px-3 text-xs font-semibold sm:min-h-[44px] sm:rounded-xl sm:py-2 ${
                  keepManagers
                    ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                }`}
              >
                {t('transfer.keepManagers')}
              </button>
              <button
                type="button"
                onClick={() => setKeepManagers(false)}
                className={`h-9 rounded-lg border px-3 text-xs font-semibold sm:min-h-[44px] sm:rounded-xl sm:py-2 ${
                  !keepManagers
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                }`}
              >
                {t('transfer.resetManagers')}
              </button>
            </div>

            <button
              type="submit"
              disabled={busy || selectedIds.length === 0 || !toEmail.trim()}
              className="h-10 w-full rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[48px] sm:px-5 sm:py-3 sm:text-sm"
            >
              {busy ? t('common.loading') : t('transfer.generateCode')}
            </button>
          </form>

          {outgoingList.length > 0 && (
            <div className="space-y-2 sm:space-y-3">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                {t('transfer.pendingOutgoing')}
              </h2>
              {outgoingList.map((tr) => (
                <div
                  key={tr.transfer_code}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-white p-3 dark:bg-[#111827] sm:gap-3 sm:rounded-2xl sm:p-4"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      {tr.church_names.join(', ')}
                    </p>
                    <p className="text-[11px] text-slate-500 sm:text-xs">
                      → {tr.to_pastor_email} • Code:{' '}
                      <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                        {tr.transfer_code}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCancelTransfer(tr)}
                    className="h-8 rounded-lg bg-red-600/15 px-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400 sm:min-h-[38px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs"
                  >
                    {t('transfer.cancelTransfer')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'import' && (
        <div className="space-y-3 sm:space-y-4">
          {pendingIncomingTransfers.map((tr) => (
            <div
              key={tr.transfer_code}
              className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 sm:rounded-2xl sm:p-4"
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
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
                disabled={busy}
                onClick={() => handleAcceptImport(tr)}
                className="mt-2.5 h-8 rounded-lg bg-blue-600 px-3 text-[11px] font-semibold text-white sm:mt-3 sm:min-h-[42px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
              >
                {t('transfer.acceptImport')}
              </button>
            </div>
          ))}

          <form
            onSubmit={handleVerifyImport}
            className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:space-y-3 sm:rounded-2xl sm:p-5"
          >
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t('onboarding.enterCodePlaceholder')}
            </label>
            <input
              type="text"
              value={importCode}
              onChange={(e) => setImportCode(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder="ABCD1234"
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs uppercase tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
            />
            <button
              type="submit"
              disabled={busy || importCode.trim().length < 6}
              className="h-9 w-full rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white disabled:opacity-50 sm:min-h-[44px] sm:rounded-xl sm:py-2 sm:text-sm"
            >
              {t('transfer.verifyCode')}
            </button>

            {verifiedTransfer && (
              <div className="mt-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 sm:mt-3 sm:rounded-xl sm:p-4">
                <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                  {verifiedTransfer.church_names.join(', ')}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 sm:text-xs">
                  {t('invites.transferFrom', {
                    name: verifiedTransfer.from_pastor_name,
                    email: verifiedTransfer.from_pastor_email,
                  })}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAcceptImport(verifiedTransfer)}
                  className="mt-2.5 h-8 w-full rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white sm:mt-3 sm:min-h-[42px] sm:rounded-xl sm:px-4 sm:py-2"
                >
                  {t('transfer.acceptImport')}
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
