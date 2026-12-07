import React, { useMemo } from 'react';
import {
  Building2,
  CheckSquare,
  ChevronRight,
  FileBarChart,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const MorePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, theme, setTheme } = useApp();

  const isOwnerOfAny = useMemo(
    () => bundles.some((b) => b.myRole === 'Owner'),
    [bundles]
  );

  const pendingApprovalsCount = useMemo(() => {
    return bundles
      .filter((b) => b.myRole === 'Owner')
      .reduce(
        (acc, b) =>
          acc + b.pendingChanges.filter((p) => p.status === 'pending').length,
        0
      );
  }, [bundles]);

  const items = [
    {
      to: '/reports',
      label: t('nav.reports'),
      icon: FileBarChart,
      show: true,
      glow: 'neon-glow-blue',
      iconColor: 'text-[#0082E6] dark:text-[#60A5FA]',
    },
    {
      to: '/approvals',
      label: t('nav.approvals'),
      icon: CheckSquare,
      show: isOwnerOfAny,
      badge: pendingApprovalsCount,
      glow: 'neon-glow-amber',
      iconColor: 'text-amber-600 dark:text-[#FCD34D]',
    },
    {
      to: '/churches',
      label: t('nav.churches'),
      icon: Building2,
      show: true,
      glow: 'neon-glow-cyan',
      iconColor: 'text-[#0082E6] dark:text-[#2DD4BF]',
    },
    {
      to: '/settings',
      label: t('nav.settings'),
      icon: Settings,
      show: true,
      glow: 'neon-glow-green',
      iconColor: 'text-emerald-600 dark:text-[#4ADE80]',
    },
  ];

  return (
    <div className="space-y-3 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
        {t('nav.more')}
      </h1>

      <div className="space-y-2">
        {items
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className={`app-section ${item.glow} flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition active:scale-[0.99]`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-[18px] w-[18px] ${item.iconColor}`} />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.badge ? (
                    <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold text-[#080B11] shadow-[0_0_10px_rgba(245,158,11,0.45)]">
                      {item.badge}
                    </span>
                  ) : null}
                  <ChevronRight className="h-4 w-4 text-slate-400 dark:text-[#94A3B8]" />
                </div>
              </button>
            );
          })}
      </div>

      {/* Quick Theme Switch */}
      <div className="app-section flex items-center justify-between px-4 py-3">
        <span className="text-sm font-semibold text-slate-900 dark:text-white">
          {t('settings.appearance')}
        </span>
        <div className="flex items-center gap-1 rounded-full border border-slate-200/80 bg-[#F1F5F9] p-1 dark:border-white/[0.08] dark:bg-[#0D0E13]">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
              theme === 'dark'
                ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                : 'text-slate-500 dark:text-[#94A3B8]'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>Dark</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
              theme === 'light'
                ? 'bg-[#0082E6] text-white shadow-sm'
                : 'text-slate-500 dark:text-[#94A3B8]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Day</span>
          </button>
        </div>
      </div>
    </div>
  );
};
