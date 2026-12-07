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
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">
        {t('approvals.title')}
      </h1>

      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-[#111827]">
        {(['pending', 'approved', 'denied'] as PendingStatus[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold sm:text-sm ${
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
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-[#111827]">
          <ClipboardCheck className="mx-auto h-9 w-9 text-slate-400" />
          <p className="mt-2 text-sm text-slate-500">{t('approvals.empty')}</p>
        </div>
      ) : (
        <div className="space-y-3">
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
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(expandedId === item.id ? null : item.id)
                  }
                  className="flex w-full items-center justify-between gap-3 p-4 text-left"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                        {item.target_collection}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.action_type === 'delete'
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : item.action_type === 'create'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {actionLabel}
                      </span>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {item.church_name}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {t('approvals.submittedBy', {
                        name: item.submitted_by_name,
                        role: item.submitted_by_role,
                      })}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-5 w-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-slate-400" />
                  )}
                </button>

                {expanded && (
                  <div className="space-y-4 border-t border-slate-200 p-4 dark:border-slate-800">
                    {item.manager_note && (
                      <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {t('approvals.managerNote')}:{' '}
                        </span>
                        <span className="text-slate-800 dark:text-slate-200">
                          {item.manager_note}
                        </span>
                      </div>
                    )}

                    {/* Field-by-Field Visual Diff */}
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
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
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {displayKeys.map((field) => (
                            <tr key={field}>
                              <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-300">
                                {field}
                              </td>
                              {item.action_type !== 'create' && (
                                <td className="bg-red-500/10 px-3 py-2 text-red-700 line-through dark:text-red-300">
                                  {formatVal(item.before_data?.[field])}
                                </td>
                              )}
                              {item.action_type !== 'delete' && (
                                <td className="bg-emerald-500/10 px-3 py-2 font-semibold text-emerald-700 dark:text-emerald-300">
                                  {formatVal(item.after_data?.[field])}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {item.status === 'pending' && (
                      <div className="space-y-3">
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
                          className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDeny(item)}
                            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600/15 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-600/25 disabled:opacity-50 dark:text-red-400"
                          >
                            <X className="h-4 w-4" />
                            <span>{t('approvals.deny')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleApprove(item)}
                            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" />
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
