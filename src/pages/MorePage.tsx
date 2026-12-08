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
      cardClass: 'app-frost-card',
      lightInk: true,
    },
    {
      to: '/approvals',
      label: t('nav.approvals'),
      icon: CheckSquare,
      show: isOwnerOfAny,
      badge: pendingApprovalsCount,
      cardClass: 'app-section',
      lightInk: false,
    },
    {
      to: '/churches',
      label: t('nav.churches'),
      icon: Building2,
      show: true,
      cardClass: 'app-section',
      lightInk: false,
    },
    {
      to: '/settings',
      label: t('nav.settings'),
      icon: Settings,
      show: true,
      cardClass: 'app-lavender-card',
      lightInk: true,
    },
  ];

  return (
    <div className="space-y-3.5 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-[#0F1E2E] dark:text-[#F8FAFC] lg:block">
        {t('nav.more')}
      </h1>

      <div className="grid grid-cols-2 gap-3.5">
        {items
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className={`${item.cardClass} flex min-h-[96px] flex-col justify-between p-4 text-left transition active:scale-[0.98]`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-2xl ${
                      item.lightInk
                        ? 'bg-[#0F1E2E]/10 text-[#0F1E2E]'
                        : 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-[#EAB308] px-2 py-0.5 text-[10px] font-bold text-[#0F1E2E]">
                      {item.badge}
                    </span>
                  ) : (
                    <ChevronRight
                      className={`h-4 w-4 ${
                        item.lightInk
                          ? 'text-[#475569]'
                          : 'text-slate-400 dark:text-[#94AFC4]'
                      }`}
                    />
                  )}
                </div>
                <span
                  className={`mt-2 text-xs font-bold sm:text-sm ${
                    item.lightInk
                      ? 'text-[#0F1E2E]'
                      : 'text-[#0F1E2E] dark:text-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
      </div>

      {/* Quick Theme Switch */}
      <div className="app-section flex items-center justify-between px-4 py-3.5">
        <span className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
          {t('settings.appearance')}
        </span>
        <div className="flex items-center gap-1 rounded-full border border-slate-200/80 bg-[#F1F5F9] p-1 dark:border-[rgba(148,179,204,0.16)] dark:bg-[#0F202E]">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
              theme === 'dark'
                ? 'bg-[#DCE4EC] text-[#0F1E2E] shadow-sm'
                : 'text-slate-500 dark:text-[#94AFC4]'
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
                ? 'bg-[#0F1E2E] text-white shadow-sm'
                : 'text-slate-500 dark:text-[#94AFC4]'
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
