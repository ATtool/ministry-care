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

type ArchiveTab = 'info' | 'members' | 'visits' | 'attendance';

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
    return (
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 sm:h-10 sm:w-10 sm:rounded-xl"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
              {selected.church_name}
            </h1>
            <p className="text-[11px] text-slate-500 sm:text-xs">
              {t('transfer.transferredTo', { email: selected.transferred_to_email })}
            </p>
          </div>
        </div>

        {/* Read-Only Frozen Banner */}
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200 sm:gap-2.5 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-xs">
          <Lock className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>
            {t('transfer.archiveBanner', {
              date: selected.transferred_at.slice(0, 10),
            })}
          </span>
        </div>

        {/* Read-Only Tabs */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:pb-1">
          {(
            [
              ['info', 'Info'],
              ['members', `${t('nav.members')} (${selected.frozen_members?.length || 0})`],
              ['visits', `${t('nav.visits')} (${selected.frozen_visits?.length || 0})`],
              ['attendance', `${t('nav.attendance')} (${selected.frozen_attendance?.length || 0})`],
            ] as [ArchiveTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`h-7 shrink-0 rounded-full px-3 text-[11px] font-semibold sm:min-h-[38px] sm:px-4 sm:py-1.5 sm:text-xs ${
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
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:space-y-3 sm:rounded-2xl sm:p-5">
            <p className="text-xs text-slate-700 dark:text-slate-300 sm:text-sm">
              {selected.address}
            </p>
            <p className="text-[11px] text-slate-500 sm:text-xs">
              {selected.main_worship?.name}: {selected.main_worship?.day}{' '}
              {selected.main_worship?.time}
            </p>
            {selected.maps_link && (
              <a
                href={selected.maps_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600/15 px-2.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
              >
                <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{t('common.openMaps')}</span>
                <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              </a>
            )}
          </div>
        )}

        {tab === 'members' && (
          <div className="space-y-1.5 sm:space-y-2">
            {(selected.frozen_members || []).map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-[#111827] sm:rounded-xl sm:p-3.5 sm:text-sm"
              >
                <p className="font-bold text-slate-900 dark:text-white">{m.name}</p>
                <p className="text-[11px] text-slate-500 sm:text-xs">
                  {m.village} • {m.phone} • {m.attendance_category}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'visits' && (
          <div className="space-y-1.5 sm:space-y-2">
            {(selected.frozen_visits || []).map((v) => (
              <div
                key={v.id}
                className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-[#111827] sm:rounded-xl sm:p-3.5 sm:text-sm"
              >
                <p className="font-bold text-slate-900 dark:text-white">
                  {v.member_name} — {v.purpose}
                </p>
                <p className="text-[11px] text-slate-500 sm:text-xs">{v.visit_date}</p>
                {v.notes && (
                  <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300 sm:text-xs">
                    {v.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'attendance' && (
          <div className="space-y-1.5 sm:space-y-2">
            {(selected.frozen_attendance || []).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-[#111827] sm:rounded-xl sm:p-3.5 sm:text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {s.worship_name}
                  </p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">{s.date}</p>
                </div>
                <span className="font-bold text-teal-600 dark:text-teal-400">
                  {s.total_headcount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/churches')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 sm:h-10 sm:w-10 sm:rounded-xl"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
        <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
          {t('transfer.archiveTitle')}
        </h1>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500 sm:text-sm">{t('common.loading')}</p>
      ) : archives.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-[#111827] sm:rounded-2xl sm:p-8">
          <Archive className="mx-auto h-8 w-8 text-slate-400 sm:h-9 sm:w-9" />
          <p className="mt-2 text-xs text-slate-500 sm:text-sm">{t('transfer.noArchives')}</p>
        </div>
      ) : (
        <div className="space-y-2 sm:space-y-3">
          {archives.map((arch) => (
            <button
              key={arch.id}
              type="button"
              onClick={() => {
                setSelected(arch);
                setTab('info');
              }}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  {arch.church_name}
                </h2>
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 sm:px-2.5 sm:text-[11px]">
                  Read Only
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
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
