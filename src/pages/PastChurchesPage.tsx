import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ExternalLink,
  Lock,
  MapPin,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { fetchPastChurchArchives } from '../services/transfers';
import type { PastChurchArchive } from '../types';
import { formatINR } from '../utils/helpers';

type ArchiveTab = 'info' | 'members' | 'visits' | 'attendance' | 'offerings';

export const PastChurchesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { firebaseUser } = useApp();

  const [archives, setArchives] = useState<PastChurchArchive[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PastChurchArchive | null>(null);
  const [tab, setTab] = useState<ArchiveTab>('info');

  useEffect(() => {
    if (!firebaseUser) return;
    setLoading(true);
    fetchPastChurchArchives(firebaseUser.uid)
      .then(setArchives)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  if (selected) {
    const totalOfferings = (selected.frozen_offerings || [])
      .filter((o) => o.status === 'Confirmed')
      .reduce((acc, o) => acc + o.amount, 0);

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {selected.church_name}
            </h1>
            <p className="text-xs text-slate-500">
              {t('transfer.transferredTo', { email: selected.transferred_to_email })}
            </p>
          </div>
        </div>

        {/* Read-Only Frozen Banner */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            {t('transfer.archiveBanner', {
              date: selected.transferred_at.slice(0, 10),
            })}
          </span>
        </div>

        {/* Read-Only Tabs */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {(
            [
              ['info', 'Info'],
              ['members', `${t('nav.members')} (${selected.frozen_members?.length || 0})`],
              ['visits', `${t('nav.visits')} (${selected.frozen_visits?.length || 0})`],
              ['attendance', `${t('nav.attendance')} (${selected.frozen_attendance?.length || 0})`],
              ['offerings', `${t('nav.offerings')} (${selected.frozen_offerings?.length || 0})`],
            ] as [ArchiveTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[38px] shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
                tab === key
                  ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'info' && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {selected.address}
            </p>
            <p className="text-xs text-slate-500">
              {selected.main_worship?.name}: {selected.main_worship?.day}{' '}
              {selected.main_worship?.time}
            </p>
            {selected.maps_link && (
              <a
                href={selected.maps_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600/15 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300"
              >
                <MapPin className="h-4 w-4" />
                <span>{t('common.openMaps')}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {tab === 'members' && (
          <div className="space-y-2">
            {(selected.frozen_members || []).map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-[#111827]"
              >
                <p className="font-bold text-slate-900 dark:text-white">{m.name}</p>
                <p className="text-xs text-slate-500">
                  {m.village} • {m.phone} • {m.attendance_category}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'visits' && (
          <div className="space-y-2">
            {(selected.frozen_visits || []).map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-[#111827]"
              >
                <p className="font-bold text-slate-900 dark:text-white">
                  {v.member_name} — {v.purpose}
                </p>
                <p className="text-xs text-slate-500">{v.visit_date}</p>
                {v.notes && (
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                    {v.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'attendance' && (
          <div className="space-y-2">
            {(selected.frozen_attendance || []).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-[#111827]"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {s.worship_name}
                  </p>
                  <p className="text-xs text-slate-500">{s.date}</p>
                </div>
                <span className="font-bold text-teal-600 dark:text-teal-400">
                  {s.total_headcount}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'offerings' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                {t('offerings.totalConfirmed')}
              </p>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatINR(totalOfferings)}
              </p>
            </div>
            {(selected.frozen_offerings || []).map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-[#111827]"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {o.fund_category}
                  </p>
                  <p className="text-xs text-slate-500">
                    {o.date} • {o.payment_mode}
                  </p>
                </div>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatINR(o.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/churches')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {t('transfer.archiveTitle')}
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">{t('common.loading')}</p>
      ) : archives.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-[#111827]">
          <Archive className="mx-auto h-9 w-9 text-slate-400" />
          <p className="mt-2 text-sm text-slate-500">{t('transfer.noArchives')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {archives.map((arch) => (
            <button
              key={arch.id}
              type="button"
              onClick={() => {
                setSelected(arch);
                setTab('info');
              }}
              className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {arch.church_name}
                </h2>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Read Only
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {t('transfer.transferredTo', { email: arch.transferred_to_email })} •{' '}
                {arch.transferred_at.slice(0, 10)}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
