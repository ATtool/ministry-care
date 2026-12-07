import React from 'react';
import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const SyncBadge: React.FC = () => {
  const { syncStatus } = useApp();
  const { t } = useTranslation();

  if (syncStatus === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 shadow-[0_0_12px_-3px_rgba(245,158,11,0.35)] dark:text-[#FCD34D] sm:text-[11px]">
        <CloudOff className="h-3 w-3 text-[#F59E0B]" />
        <span className="hidden sm:inline">{t('sync.offlineSaved')}</span>
        <span className="sm:hidden">Offline</span>
      </span>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/40 bg-[#06B6D4]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#0070CC] shadow-[0_0_12px_-3px_rgba(6,182,212,0.4)] dark:text-[#2DD4BF] sm:text-[11px]">
        <RefreshCw className="h-3 w-3 animate-spin text-[#06B6D4]" />
        <span>{t('sync.syncing')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/35 bg-[#15803D]/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-[0_0_12px_-3px_rgba(34,197,94,0.28)] dark:bg-[#15803D]/20 dark:text-[#4ADE80] sm:text-[11px]">
      <CheckCircle2 className="h-3 w-3 text-[#22C55E]" />
      <span>{t('sync.synced')}</span>
    </span>
  );
};
