import React, { useMemo } from 'react';
import {
  Building2,
  CheckSquare,
  ChevronRight,
  FileBarChart,
  IndianRupee,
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

  const canSeeOfferings = useMemo(
    () =>
      bundles.some(
        (b) =>
          b.myRole === 'Owner' ||
          b.myPermissions.can_view_offerings ||
          b.myPermissions.can_submit_offerings
      ),
    [bundles]
  );

  const items = [
    {
      to: '/offerings',
      label: t('nav.offerings'),
      icon: IndianRupee,
      show: canSeeOfferings,
      color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    },
    {
      to: '/reports',
      label: t('nav.reports'),
      icon: FileBarChart,
      show: true,
      color: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    },
    {
      to: '/approvals',
      label: t('nav.approvals'),
      icon: CheckSquare,
      show: isOwnerOfAny,
      badge: pendingApprovalsCount,
      color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    },
    {
      to: '/churches',
      label: t('nav.churches'),
      icon: Building2,
      show: true,
      color: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
    },
    {
      to: '/settings',
      label: t('nav.settings'),
      icon: Settings,
      show: true,
      color: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">
        {t('nav.more')}
      </h1>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
        {items
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="flex min-h-[64px] w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {item.badge ? (
                    <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-slate-950">
                      {item.badge}
                    </span>
                  ) : null}
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );
};
