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
      <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
        {t('approvals.title')}
      </h1>

      <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827] sm:gap-2 sm:rounded-2xl sm:p-1.5">
        {(['pending', 'approved', 'denied'] as PendingStatus[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`h-8 rounded-lg px-2 text-xs font-semibold sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm ${
              statusFilter === st
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t(`approvals.${st}`)}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-[#111827] sm:rounded-2xl sm:p-8">
          <ClipboardCheck className="mx-auto h-8 w-8 text-slate-400 sm:h-9 sm:w-9" />
          <p className="mt-2 text-xs text-slate-500 sm:text-sm">{t('approvals.empty')}</p>
        </div>
      ) : (
        <div className="space-y-2.5 sm:space-y-3">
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
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(expandedId === item.id ? null : item.id)
                  }
                  className="flex w-full items-center justify-between gap-2.5 p-3 text-left sm:gap-3 sm:p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:text-teal-300 sm:px-2.5 sm:text-[11px]">
                        {item.target_collection}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:text-[11px] ${
                          item.action_type === 'delete'
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : item.action_type === 'create'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {actionLabel}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 sm:text-xs">
                        {item.church_name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      {t('approvals.submittedBy', {
                        name: item.submitted_by_name,
                        role: item.submitted_by_role,
                      })}
                    </p>
                    <p className="text-[11px] text-slate-500 sm:text-xs">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-slate-400 sm:h-5 sm:w-5" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400 sm:h-5 sm:w-5" />
                  )}
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-slate-200 p-3 dark:border-slate-800 sm:space-y-4 sm:p-4">
                    {item.manager_note && (
                      <div className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60 sm:rounded-xl sm:p-3">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {t('approvals.managerNote')}:{' '}
                        </span>
                        <span className="text-slate-800 dark:text-slate-200">
                          {item.manager_note}
                        </span>
                      </div>
                    )}

                    {/* Field-by-Field Visual Diff */}
                    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 sm:rounded-xl">
                      <table className="w-full text-left text-[11px] sm:text-xs">
                        <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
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
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {displayKeys.map((field) => (
                            <tr key={field}>
                              <td className="px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-300 sm:px-3 sm:py-2">
                                {field}
                              </td>
                              {item.action_type !== 'create' && (
                                <td className="bg-red-500/10 px-2.5 py-1.5 text-red-700 line-through dark:text-red-300 sm:px-3 sm:py-2">
                                  {formatVal(item.before_data?.[field])}
                                </td>
                              )}
                              {item.action_type !== 'delete' && (
                                <td className="bg-emerald-500/10 px-2.5 py-1.5 font-semibold text-emerald-700 dark:text-emerald-300 sm:px-3 sm:py-2">
                                  {formatVal(item.after_data?.[field])}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {item.status === 'pending' && (
                      <div className="space-y-2.5 sm:space-y-3">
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
                          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[40px] sm:rounded-xl sm:px-3 sm:py-1.5"
                        />
                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDeny(item)}
                            className="flex h-9 items-center justify-center gap-1 rounded-lg bg-red-600/15 px-3 text-xs font-bold text-red-600 hover:bg-red-600/25 disabled:opacity-50 dark:text-red-400 sm:min-h-[44px] sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2"
                          >
                            <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <span>{t('approvals.deny')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleApprove(item)}
                            className="flex h-9 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 sm:min-h-[44px] sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2"
                          >
                            <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <span>{t('approvals.approve')}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {item.status !== 'pending' && item.pastor_note && (
                      <p className="text-xs text-slate-500">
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
