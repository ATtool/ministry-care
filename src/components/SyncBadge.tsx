import React from 'react';
import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const SyncBadge: React.FC = () => {
  const { syncStatus } = useApp();
  const { t } = useTranslation();

  if (syncStatus === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-[#FCD34D] sm:text-[11px]">
        <CloudOff className="h-3 w-3 text-[#F59E0B]" />
        <span className="hidden sm:inline">{t('sync.offlineSaved')}</span>
        <span className="sm:hidden">Offline</span>
      </span>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#0284C7] dark:text-[#7DD3FC] sm:text-[11px]">
        <RefreshCw className="h-3 w-3 animate-spin text-[#38BDF8]" />
        <span>{t('sync.syncing')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/12 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-[#10B981]/18 dark:text-[#6EE7B7] sm:text-[11px]">
      <CheckCircle2 className="h-3 w-3 text-[#10B981]" />
      <span>{t('sync.synced')}</span>
    </span>
  );
};
