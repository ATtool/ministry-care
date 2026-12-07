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
    },
    {
      to: '/approvals',
      label: t('nav.approvals'),
      icon: CheckSquare,
      show: isOwnerOfAny,
      badge: pendingApprovalsCount,
    },
    {
      to: '/churches',
      label: t('nav.churches'),
      icon: Building2,
      show: true,
    },
    {
      to: '/settings',
      label: t('nav.settings'),
      icon: Settings,
      show: true,
    },
  ];

  return (
    <div className="space-y-2.5 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
        {t('nav.more')}
      </h1>

      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
        {items
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left transition active:bg-slate-50 dark:active:bg-white/[0.03]"
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px] text-[#0082E6] dark:text-zinc-300" />
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.badge ? (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-black">
                      {item.badge}
                    </span>
                  ) : null}
                  <ChevronRight className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                </div>
              </button>
            );
          })}
      </div>

      {/* Quick Theme Switch */}
      <div className="app-section flex items-center justify-between px-4 py-3">
        <span className="text-sm font-medium text-slate-900 dark:text-white">
          {t('settings.appearance')}
        </span>
        <div className="flex items-center gap-1 rounded-full bg-[#F1F5F9] p-1 dark:bg-[#18181B]">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
              theme === 'dark'
                ? 'bg-white text-black shadow-sm'
                : 'text-slate-500 dark:text-zinc-400'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>Dark</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
              theme === 'light'
                ? 'bg-[#0082E6] text-white shadow-sm'
                : 'text-slate-500 dark:text-zinc-400'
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
