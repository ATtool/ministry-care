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
    <div className="space-y-2.5 lg:space-y-4">
      <div className="hidden items-center gap-2.5 lg:flex">
        <button
          type="button"
          onClick={() => navigate('/churches')}
          className="app-btn-secondary h-8 w-8 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {mode === 'transfer' ? t('transfer.title') : t('transfer.importTitle')}
        </h1>
      </div>

      {/* Segmented Underline Mode Switch */}
      <div className="app-section grid grid-cols-2 overflow-hidden">
        <button
          type="button"
          onClick={() => setMode('transfer')}
          className={`flex items-center justify-center gap-1.5 border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            mode === 'transfer'
              ? 'border-[#0082E6] bg-[#0082E6]/5 text-[#0082E6] dark:border-[#06B6D4] dark:bg-[#06B6D4]/10 dark:text-[#2DD4BF] dark:shadow-[inset_0_-2px_10px_-2px_rgba(6,182,212,0.45)]'
              : 'border-transparent text-slate-500 dark:text-[#94A3B8]'
          }`}
        >
          <ArrowRightLeft className="h-3.5 w-3.5" />
          <span>{t('transfer.title')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('import')}
          className={`flex items-center justify-center gap-1.5 border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
            mode === 'import'
              ? 'border-[#0082E6] bg-[#0082E6]/5 text-[#0082E6] dark:border-[#06B6D4] dark:bg-[#06B6D4]/10 dark:text-[#2DD4BF] dark:shadow-[inset_0_-2px_10px_-2px_rgba(6,182,212,0.45)]'
              : 'border-transparent text-slate-500 dark:text-[#94A3B8]'
          }`}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t('transfer.importTitle')}</span>
        </button>
      </div>

      {mode === 'transfer' && (
        <div className="space-y-3">
          {createdTransfer && (
            <div className="app-section neon-glow-green p-4 text-center">
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('transfer.codeLabel')}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-[#0082E6] dark:text-[#4ADE80] sm:text-3xl">
                {createdTransfer.transfer_code}
              </p>
              <div className="mt-3 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(createdTransfer.transfer_code);
                    showToast(t('common.copied'));
                  }}
                  className="app-btn-secondary h-8 px-3 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t('common.copy')}</span>
                </button>
                <a
                  href={makeWhatsAppShareTextLink(shareText(createdTransfer))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white dark:bg-[#22C55E] dark:text-[#080B11]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{t('transfer.shareTransfer')}</span>
                </a>
              </div>
            </div>
          )}

          <form
            onSubmit={handleGenerateTransfer}
            className="app-section neon-glow-blue space-y-3.5 p-4 sm:p-5"
          >
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('transfer.selectChurches')}
              </label>
              <div className="app-subcard divide-y divide-slate-100 dark:divide-white/[0.06]">
                {ownedChurches.map((ch) => (
                  <label
                    key={ch.id}
                    className="flex cursor-pointer items-center gap-2.5 px-3 py-2.5"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(ch.id)}
                      onChange={() => toggleChurchSelection(ch.id)}
                      className="h-4 w-4 accent-[#14B8A6]"
                    />
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {ch.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                {t('transfer.incomingEmail')} *
              </label>
              <input
                type="email"
                required
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="newpastor@gmail.com"
                className="app-input"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setKeepManagers(true)}
                className={`h-9 rounded-full px-3 text-xs font-semibold transition ${
                  keepManagers
                    ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                    : 'border border-slate-200/70 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                }`}
              >
                {t('transfer.keepManagers')}
              </button>
              <button
                type="button"
                onClick={() => setKeepManagers(false)}
                className={`h-9 rounded-full px-3 text-xs font-semibold transition ${
                  !keepManagers
                    ? 'bg-[#F59E0B] text-[#080B11] shadow-[0_0_12px_-2px_rgba(245,158,11,0.5)]'
                    : 'border border-slate-200/70 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
                }`}
              >
                {t('transfer.resetManagers')}
              </button>
            </div>

            <button
              type="submit"
              disabled={busy || selectedIds.length === 0 || !toEmail.trim()}
              className="app-btn-primary h-10 w-full text-sm sm:h-11"
            >
              {busy ? t('common.loading') : t('transfer.generateCode')}
            </button>
          </form>

          {outgoingList.length > 0 && (
            <div className="space-y-2">
              <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-[#FCD34D]">
                {t('transfer.pendingOutgoing')}
              </h2>
              <div className="space-y-2">
                {outgoingList.map((tr) => (
                  <div
                    key={tr.transfer_code}
                    className="app-section neon-glow-amber flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {tr.church_names.join(', ')}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        → {tr.to_pastor_email} • Code:{' '}
                        <span className="font-mono font-bold text-[#0082E6] dark:text-[#2DD4BF]">
                          {tr.transfer_code}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleCancelTransfer(tr)}
                      className="h-7 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-2.5 text-[11px] font-semibold text-red-600 dark:bg-[#DC2626]/20 dark:text-[#F87171]"
                    >
                      {t('transfer.cancelTransfer')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'import' && (
        <div className="space-y-2.5">
          {pendingIncomingTransfers.map((tr) => (
            <div
              key={tr.transfer_code}
              className="app-section neon-glow-amber p-4"
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {tr.church_names.join(', ')}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                {t('invites.transferFrom', {
                  name: tr.from_pastor_name,
                  email: tr.from_pastor_email,
                })}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAcceptImport(tr)}
                className="app-btn-primary mt-2.5 h-8 px-3 text-xs"
              >
                {t('transfer.acceptImport')}
              </button>
            </div>
          ))}

          <form
            onSubmit={handleVerifyImport}
            className="app-section neon-glow-cyan space-y-3 p-4 sm:p-5"
          >
            <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('onboarding.enterCodePlaceholder')}
            </label>
            <input
              type="text"
              value={importCode}
              onChange={(e) => setImportCode(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder="ABCD1234"
              className="app-input font-mono uppercase tracking-widest"
            />
            <button
              type="submit"
              disabled={busy || importCode.trim().length < 6}
              className="app-btn-primary h-10 w-full text-xs sm:text-sm"
            >
              {t('transfer.verifyCode')}
            </button>

            {verifiedTransfer && (
              <div className="app-subcard neon-glow-green mt-2.5 p-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {verifiedTransfer.church_names.join(', ')}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  {t('invites.transferFrom', {
                    name: verifiedTransfer.from_pastor_name,
                    email: verifiedTransfer.from_pastor_email,
                  })}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAcceptImport(verifiedTransfer)}
                  className="mt-2.5 h-9 w-full rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white dark:bg-[#22C55E] dark:text-[#080B11]"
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
