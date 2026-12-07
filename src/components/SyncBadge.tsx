import React from 'react';
import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const SyncBadge: React.FC = () => {
  const { syncStatus } = useApp();
  const { t } = useTranslation();

  if (syncStatus === 'offline') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs">
        <CloudOff className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        <span className="hidden sm:inline">{t('sync.offlineSaved')}</span>
        <span className="sm:hidden">Offline</span>
      </span>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs">
        <RefreshCw className="h-3 w-3 animate-spin sm:h-3.5 sm:w-3.5" />
        <span>{t('sync.syncing')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs">
      <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
      <span>{t('sync.synced')}</span>
    </span>
  );
};
