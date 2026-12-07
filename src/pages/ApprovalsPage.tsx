import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { approvePendingChange, denyPendingChange } from '../services/approvals';
import type { PendingChange, PendingStatus } from '../types';

export const ApprovalsPage: React.FC = () => {
  const { t } = useTranslation();
  const { bundles, showToast } = useApp();

  const [statusFilter, setStatusFilter] = useState<PendingStatus>('pending');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pastorNotes, setPastorNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const items = useMemo(() => {
    const list: PendingChange[] = [];
    for (const b of bundles) {
      if (b.myRole !== 'Owner') continue;
      for (const ch of b.pendingChanges) {
        if (ch.status === statusFilter) {
          list.push(ch);
        }
      }
    }
    return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [bundles, statusFilter]);

  const handleApprove = async (change: PendingChange) => {
    if (!change.church_id) return;
    setBusyId(change.id);
    try {
      await approvePendingChange({
        churchId: change.church_id,
        change,
        pastorNote: pastorNotes[change.id] || '',
      });
      showToast(t('approvals.approvedToast'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeny = async (change: PendingChange) => {
    if (!change.church_id) return;
    setBusyId(change.id);
    try {
      await denyPendingChange({
        churchId: change.church_id,
        changeId: change.id,
        pastorNote: pastorNotes[change.id] || '',
      });
      showToast(t('approvals.deniedToast'), 'info');
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const formatVal = (val: unknown): string => {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  };

  return (
    <div className="space-y-2.5 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
        {t('approvals.title')}
      </h1>

      <div className="app-section grid grid-cols-3 overflow-hidden">
        {(['pending', 'approved', 'denied'] as PendingStatus[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`border-b-2 py-3 text-xs font-semibold transition sm:text-sm ${
              statusFilter === st
                ? st === 'pending'
                  ? 'border-[#F59E0B] bg-amber-500/5 text-amber-700 dark:border-[#F59E0B] dark:bg-[#D97706]/10 dark:text-[#FCD34D] dark:shadow-[inset_0_-2px_10px_-2px_rgba(245,158,11,0.45)]'
                  : st === 'approved'
                    ? 'border-[#22C55E] bg-emerald-500/5 text-emerald-700 dark:border-[#22C55E] dark:bg-[#15803D]/15 dark:text-[#4ADE80] dark:shadow-[inset_0_-2px_10px_-2px_rgba(34,197,94,0.45)]'
                    : 'border-[#EF4444] bg-red-500/5 text-red-600 dark:border-[#EF4444] dark:bg-[#DC2626]/15 dark:text-[#F87171] dark:shadow-[inset_0_-2px_10px_-2px_rgba(239,68,68,0.45)]'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-white'
            }`}
          >
            {t(`approvals.${st}`)}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="app-section p-8 text-center">
          <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300 dark:text-[#06B6D4]/50" />
          <p className="mt-2 text-xs text-slate-500 dark:text-[#94A3B8] sm:text-sm">
            {t('approvals.empty')}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const expanded = expandedId === item.id || statusFilter === 'pending';
            const actionLabel =
              item.action_type === 'create'
                ? t('approvals.actionCreate')
                : item.action_type === 'update'
                  ? t('approvals.actionUpdate')
                  : t('approvals.actionDelete');
            const cardGlow =
              item.status === 'approved'
                ? 'neon-glow-green'
                : item.status === 'denied'
                  ? 'neon-glow-red'
                  : 'neon-glow-amber';

            const displayKeys =
              item.action_type === 'delete'
                ? Object.keys(item.before_data || {}).filter(
                    (k) => !['id', 'created_at', 'updated_at'].includes(k)
                  )
                : item.changed_fields.length > 0
                  ? item.changed_fields
                  : Object.keys(item.after_data || {});

            return (
              <div key={item.id} className={`app-section ${cardGlow} overflow-hidden`}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(expandedId === item.id ? null : item.id)
                  }
                  className="flex w-full items-center justify-between gap-2.5 px-4 py-3 text-left"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-[#06B6D4]/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-[#0070CC] dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF]">
                        {item.target_collection}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.action_type === 'delete'
                            ? 'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]'
                            : item.action_type === 'create'
                              ? 'bg-emerald-500/12 text-emerald-700 dark:bg-[#15803D]/25 dark:text-[#4ADE80]'
                              : 'bg-amber-500/12 text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]'
                        }`}
                      >
                        {actionLabel}
                      </span>
                      <span className="text-[11px] font-medium text-[#3B82F6] dark:text-[#60A5FA]">
                        {item.church_name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                      {t('approvals.submittedBy', {
                        name: item.submitted_by_name,
                        role: item.submitted_by_role,
                      })}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-[#94A3B8]">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-slate-400 dark:text-[#94A3B8]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400 dark:text-[#94A3B8]" />
                  )}
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-slate-100 px-4 py-3 dark:border-white/[0.07]">
                    {item.manager_note && (
                      <div className="app-subcard p-2.5 text-xs">
                        <span className="font-semibold text-slate-600 dark:text-[#FCD34D]">
                          {t('approvals.managerNote')}:{' '}
                        </span>
                        <span className="text-slate-700 dark:text-slate-200">
                          {item.manager_note}
                        </span>
                      </div>
                    )}

                    {/* Field-by-Field Visual Diff */}
                    <div className="app-subcard overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200/70 text-slate-500 dark:border-white/[0.07] dark:text-[#94A3B8]">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t('approvals.field')}
                            </th>
                            {item.action_type !== 'create' && (
                              <th className="px-3 py-2 font-semibold">
                                {t('approvals.oldValue')}
                              </th>
                            )}
                            {item.action_type !== 'delete' && (
                              <th className="px-3 py-2 font-semibold">
                                {t('approvals.newValue')}
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                          {displayKeys.map((field) => (
                            <tr key={field}>
                              <td className="px-3 py-2 font-medium text-slate-600 dark:text-slate-300">
                                {field}
                              </td>
                              {item.action_type !== 'create' && (
                                <td className="bg-red-500/5 px-3 py-2 text-red-600 line-through dark:bg-[#DC2626]/10 dark:text-[#F87171]">
                                  {formatVal(item.before_data?.[field])}
                                </td>
                              )}
                              {item.action_type !== 'delete' && (
                                <td className="bg-emerald-500/5 px-3 py-2 font-semibold text-emerald-700 dark:bg-[#15803D]/15 dark:text-[#4ADE80]">
                                  {formatVal(item.after_data?.[field])}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {item.status === 'pending' && (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={pastorNotes[item.id] || ''}
                          onChange={(e) =>
                            setPastorNotes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder={t('approvals.pastorNote')}
                          className="app-input"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDeny(item)}
                            className="flex h-9 items-center justify-center gap-1 rounded-full border border-[#EF4444]/40 bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500/20 disabled:opacity-50 dark:bg-[#DC2626]/20 dark:text-[#F87171]"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{t('approvals.deny')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleApprove(item)}
                            className="flex h-9 items-center justify-center gap-1 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 dark:bg-[#22C55E] dark:text-[#080B11] dark:shadow-[0_0_15px_-3px_rgba(34,197,94,0.5)]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{t('approvals.approve')}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {item.status !== 'pending' && item.pastor_note && (
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        {t('approvals.pastorNote')}: {item.pastor_note}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
