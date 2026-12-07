import React from 'react';
import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const SyncBadge: React.FC = () => {
  const { syncStatus } = useApp();
  const { t } = useTranslation();

  if (syncStatus === 'offline') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300 sm:text-[11px]">
        <CloudOff className="h-3 w-3" />
        <span className="hidden sm:inline">{t('sync.offlineSaved')}</span>
        <span className="sm:hidden">Offline</span>
      </span>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#0082E6]/10 px-2 py-0.5 text-[10px] font-medium text-[#0070CC] dark:bg-white/10 dark:text-white sm:text-[11px]">
        <RefreshCw className="h-3 w-3 animate-spin" />
        <span>{t('sync.syncing')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-white/[0.07] dark:text-zinc-300 sm:text-[11px]">
      <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
      <span>{t('sync.synced')}</span>
    </span>
  );
};
