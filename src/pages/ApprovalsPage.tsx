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
    <div className="space-y-3 sm:space-y-4">
      <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
        {t('approvals.title')}
      </h1>

      <div className="grid grid-cols-3 border-b border-slate-200 dark:border-white/[0.08]">
        {(['pending', 'approved', 'denied'] as PendingStatus[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`border-b-2 py-2 text-xs font-semibold transition sm:py-2.5 sm:text-sm ${
              statusFilter === st
                ? 'border-[#0082E6] text-[#0082E6] dark:border-white dark:text-white'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            {t(`approvals.${st}`)}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="mc-sheet p-6 text-center">
          <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300 dark:text-zinc-600" />
          <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            {t('approvals.empty')}
          </p>
        </div>
      ) : (
        <div className="mc-sheet divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
          {items.map((item) => {
            const expanded = expandedId === item.id || statusFilter === 'pending';
            const actionLabel =
              item.action_type === 'create'
                ? t('approvals.actionCreate')
                : item.action_type === 'update'
                  ? t('approvals.actionUpdate')
                  : t('approvals.actionDelete');

            const displayKeys =
              item.action_type === 'delete'
                ? Object.keys(item.before_data || {}).filter(
                    (k) => !['id', 'created_at', 'updated_at'].includes(k)
                  )
                : item.changed_fields.length > 0
                  ? item.changed_fields
                  : Object.keys(item.after_data || {});

            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(expandedId === item.id ? null : item.id)
                  }
                  className="flex w-full items-center justify-between gap-2.5 px-3.5 py-3 text-left sm:px-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#0082E6]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0070CC] dark:bg-white/[0.08] dark:text-zinc-200">
                        {item.target_collection}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.action_type === 'delete'
                            ? 'bg-red-500/12 text-red-600 dark:text-red-400'
                            : item.action_type === 'create'
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {actionLabel}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        {item.church_name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                      {t('approvals.submittedBy', {
                        name: item.submitted_by_name,
                        role: item.submitted_by_role,
                      })}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  )}
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-slate-100 px-3.5 py-3 dark:border-white/[0.06] sm:px-4">
                    {item.manager_note && (
                      <div className="rounded-xl bg-[#F8FAFC] p-2.5 text-xs dark:bg-[#141416]">
                        <span className="font-semibold text-slate-600 dark:text-zinc-300">
                          {t('approvals.managerNote')}:{' '}
                        </span>
                        <span className="text-slate-700 dark:text-zinc-200">
                          {item.manager_note}
                        </span>
                      </div>
                    )}

                    {/* Field-by-Field Visual Diff */}
                    <div className="overflow-x-auto rounded-xl bg-[#F8FAFC] dark:bg-[#141416]">
                      <table className="w-full text-left text-[11px] sm:text-xs">
                        <thead className="border-b border-slate-200/70 text-slate-500 dark:border-white/[0.06] dark:text-zinc-400">
                          <tr>
                            <th className="px-2.5 py-1.5 font-semibold sm:px-3 sm:py-2">
                              {t('approvals.field')}
                            </th>
                            {item.action_type !== 'create' && (
                              <th className="px-2.5 py-1.5 font-semibold sm:px-3 sm:py-2">
                                {t('approvals.oldValue')}
                              </th>
                            )}
                            {item.action_type !== 'delete' && (
                              <th className="px-2.5 py-1.5 font-semibold sm:px-3 sm:py-2">
                                {t('approvals.newValue')}
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05]">
                          {displayKeys.map((field) => (
                            <tr key={field}>
                              <td className="px-2.5 py-1.5 font-medium text-slate-600 dark:text-zinc-300 sm:px-3 sm:py-2">
                                {field}
                              </td>
                              {item.action_type !== 'create' && (
                                <td className="bg-red-500/5 px-2.5 py-1.5 text-red-600 line-through dark:text-red-400 sm:px-3 sm:py-2">
                                  {formatVal(item.before_data?.[field])}
                                </td>
                              )}
                              {item.action_type !== 'delete' && (
                                <td className="bg-emerald-500/5 px-2.5 py-1.5 font-semibold text-emerald-700 dark:text-emerald-300 sm:px-3 sm:py-2">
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
                          className="mc-input"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDeny(item)}
                            className="flex h-9 items-center justify-center gap-1 rounded-xl bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500/20 disabled:opacity-50 dark:text-red-400"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{t('approvals.deny')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleApprove(item)}
                            className="mc-btn-primary h-9 px-3 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{t('approvals.approve')}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {item.status !== 'pending' && item.pastor_note && (
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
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
