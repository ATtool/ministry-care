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
      <div className="space-y-2.5 lg:space-y-4">
        <div className="flex items-center gap-2.5 px-3.5 pt-1 lg:px-0 lg:pt-0">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="app-btn-secondary h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              {selected.church_name}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              {t('transfer.transferredTo', { email: selected.transferred_to_email })}
            </p>
          </div>
        </div>

        {/* Read-Only Frozen Banner */}
        <div className="mx-3.5 flex items-center gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2 text-[11px] font-medium text-amber-700 dark:text-amber-300 sm:text-xs lg:mx-0">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            {t('transfer.archiveBanner', {
              date: selected.transferred_at.slice(0, 10),
            })}
          </span>
        </div>

        {/* Read-Only Underline Tabs */}
        <div className="no-scrollbar flex overflow-x-auto border-b border-slate-200/80 bg-white dark:border-white/[0.08] dark:bg-[#000000] lg:bg-transparent lg:dark:bg-transparent">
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
              className={`shrink-0 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition sm:px-4 ${
                tab === key
                  ? 'border-[#0082E6] text-[#0082E6] dark:border-white dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'info' && (
          <div className="app-section space-y-2.5 p-4">
            <p className="text-xs text-slate-700 dark:text-zinc-300 sm:text-sm">
              {selected.address}
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              {selected.main_worship?.name}: {selected.main_worship?.day}{' '}
              {selected.main_worship?.time}
            </p>
            {selected.maps_link && (
              <a
                href={selected.maps_link}
                target="_blank"
                rel="noopener noreferrer"
                className="app-btn-secondary h-8 px-3 text-xs"
              >
                <MapPin className="h-3.5 w-3.5 text-[#0082E6] dark:text-white" />
                <span>{t('common.openMaps')}</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            )}
          </div>
        )}

        {tab === 'members' && (
          <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            {(selected.frozen_members || []).map((m) => (
              <div key={m.id} className="px-4 py-2.5 text-xs sm:text-sm">
                <p className="font-semibold text-slate-900 dark:text-white">{m.name}</p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {m.village} • {m.phone} • {m.attendance_category}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'visits' && (
          <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            {(selected.frozen_visits || []).map((v) => (
              <div key={v.id} className="px-4 py-2.5 text-xs sm:text-sm">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {v.member_name} — {v.purpose}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">{v.visit_date}</p>
                {v.notes && (
                  <p className="mt-1 text-xs text-slate-700 dark:text-zinc-300">
                    {v.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'attendance' && (
          <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            {(selected.frozen_attendance || []).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {s.worship_name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">{s.date}</p>
                </div>
                <span className="font-bold text-[#0082E6] dark:text-white">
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
          {t('transfer.archiveTitle')}
        </h1>
      </div>

      {loading ? (
        <p className="px-4 text-xs text-slate-500 dark:text-zinc-400">{t('common.loading')}</p>
      ) : archives.length === 0 ? (
        <div className="app-section p-8 text-center">
          <Archive className="mx-auto h-8 w-8 text-slate-300 dark:text-zinc-600" />
          <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            {t('transfer.noArchives')}
          </p>
        </div>
      ) : (
        <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
          {archives.map((arch) => (
            <button
              key={arch.id}
              type="button"
              onClick={() => {
                setSelected(arch);
                setTab('info');
              }}
              className="w-full px-4 py-3 text-left transition active:bg-slate-50 dark:active:bg-white/[0.03]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {arch.church_name}
                </h2>
                <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                  Read Only
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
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
