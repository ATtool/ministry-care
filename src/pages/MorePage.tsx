import React, { useMemo } from 'react';
import {
  Building2,
  CheckSquare,
  ChevronRight,
  FileBarChart,
  Settings,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const MorePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles } = useApp();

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
    <div className="space-y-3 sm:space-y-4">
      <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
        {t('nav.more')}
      </h1>

      <div className="mc-sheet divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
        {items
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="flex min-h-[50px] w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03] sm:min-h-[56px] sm:px-4"
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px] text-[#0082E6] dark:text-zinc-300" />
                  <span className="text-xs font-medium text-slate-900 dark:text-white sm:text-sm">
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
    </div>
  );
};
