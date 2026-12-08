import React, { useMemo, useState } from 'react';
import { CalendarCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ChurchDataBundle } from '../types';
import type { FamilyGroup } from '../utils/helpers';
import { Avatar } from './Avatar';
import { AnalyticsFilterControls } from './AnalyticsFilterControls';
import { AttendanceSplineChart, type SplineChartPoint } from './AttendanceSplineChart';
import {
  buildServiceFilterOptions,
  computeFamilyAttendanceStats,
  getAnalyticsDateBounds,
  type AnalyticsDateRangePreset,
  type AnalyticsServiceFilter,
  type DateBounds,
} from '../utils/attendanceAnalytics';

interface FamilyAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  family: FamilyGroup | null;
  bundle: ChurchDataBundle | null;
}

export const FamilyAttendanceModal: React.FC<FamilyAttendanceModalProps> = ({
  isOpen,
  onClose,
  family,
  bundle,
}) => {
  const { t } = useTranslation();

  const [serviceFilter, setServiceFilter] =
    useState<AnalyticsServiceFilter>('all');
  const [datePreset, setDatePreset] =
    useState<AnalyticsDateRangePreset>('currentMonth');
  const [customBounds, setCustomBounds] = useState<DateBounds>(() =>
    getAnalyticsDateBounds('currentMonth')
  );

  const activeBounds = useMemo(
    () =>
      datePreset === 'custom'
        ? customBounds
        : getAnalyticsDateBounds(datePreset),
    [datePreset, customBounds]
  );

  const otherServiceOptions = useMemo(
    () =>
      bundle ? buildServiceFilterOptions([bundle.church], bundle.sessions) : [],
    [bundle]
  );

  const stats = useMemo(() => {
    if (!family || !bundle) return null;
    return computeFamilyAttendanceStats(
      family.members,
      bundle.sessions,
      serviceFilter,
      activeBounds
    );
  }, [family, bundle, serviceFilter, activeBounds]);

  const chartPoints: SplineChartPoint[] = useMemo(() => {
    if (!stats) return [];
    return stats.sessionPoints.map((pt) => ({
      id: pt.session.id,
      date: pt.session.date,
      value: pt.ratePercent,
      displayValue: `${pt.presentCount}/${pt.recordedCount} (${pt.ratePercent}%)`,
      subtitle: pt.session.worship_name,
    }));
  }, [stats]);

  if (!isOpen || !family || !bundle || !stats) return null;

  const title = family.isMultiMember
    ? t('family.familyTitle', { name: family.headName })
    : family.headName;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="app-modal-panel max-w-xl">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20 sm:hidden" />
        <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3.5 dark:border-[rgba(148,179,204,0.16)] sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0F1E2E]/10 text-[#0F1E2E] dark:bg-[#7DD3FC]/15 dark:text-[#7DD3FC]">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[#0F1E2E] dark:text-[#F8FAFC]">
                {title}
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-[#94AFC4]">
                {t('analytics.familyAttendanceTitle')} · {bundle.church.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94AFC4] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <AnalyticsFilterControls
            serviceFilter={serviceFilter}
            onServiceFilterChange={setServiceFilter}
            otherServiceOptions={otherServiceOptions}
            datePreset={datePreset}
            onDatePresetChange={(p) => {
              setDatePreset(p);
              if (p !== 'custom') setCustomBounds(getAnalyticsDateBounds(p));
            }}
            customBounds={customBounds}
            onCustomBoundsChange={setCustomBounds}
          />

          {/* 2-Box-Per-Row Family Summary */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="app-frost-card rounded-[20px] p-3.5">
              <p className="text-[11px] font-medium text-[#475569]">
                {t('analytics.familyAttendanceRate')}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E]">
                {stats.totalSessionsRecorded > 0
                  ? `${stats.overallRatePercent}%`
                  : '—'}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#475569]">
                {t('church.membersCount', { count: family.members.length })}
              </p>
            </div>

            <div className="app-subcard rounded-[20px] p-3.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#94AFC4]">
                {t('analytics.totalServicesRecorded')}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
                {stats.totalSessionsRecorded}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94AFC4]">
                {bundle.church.name}
              </p>
            </div>
          </div>

          {/* Combined Family Attendance Spline Chart */}
          <div className="app-subcard rounded-[20px] p-3.5">
            <p className="mb-2 text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
              {t('analytics.familyAttendanceTrend')}
            </p>
            <AttendanceSplineChart
              points={chartPoints}
              emptyMessage={t('analytics.noSessionsInPeriod')}
              height={190}
              yMaxOverride={100}
              yUnitSuffix="%"
            />
          </div>

          {/* Side-by-Side Comparison of Each Family Member in 2-Box-Per-Row Cards */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94AFC4]">
              {t('analytics.memberComparison')}
            </h3>
            <div className="grid grid-cols-2 gap-3.5">
              {stats.memberBreakdown.map((item, idx) => {
                const isFrost = idx % 2 === 0;
                return (
                  <div
                    key={item.member.id}
                    className={`rounded-[20px] p-3.5 ${
                      isFrost ? 'app-frost-card' : 'app-subcard'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Avatar name={item.member.name} size="sm" />
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-bold sm:text-sm ${
                            isFrost
                              ? 'text-[#0F1E2E]'
                              : 'text-[#0F1E2E] dark:text-[#F8FAFC]'
                          }`}
                        >
                          {item.member.name}
                        </p>
                        {item.member.family_role && (
                          <p
                            className={`text-[10px] font-semibold ${
                              isFrost
                                ? 'text-[#475569]'
                                : 'text-slate-500 dark:text-[#94AFC4]'
                            }`}
                          >
                            {t(`family.roles.${item.member.family_role}`)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-baseline justify-between gap-1">
                      <span
                        className={`text-xl font-bold ${
                          isFrost
                            ? 'text-[#0F1E2E]'
                            : 'text-[#0F1E2E] dark:text-[#7DD3FC]'
                        }`}
                      >
                        {item.totalCount > 0 ? `${item.ratePercent}%` : '—'}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isFrost
                            ? 'text-[#475569]'
                            : 'text-slate-500 dark:text-[#94AFC4]'
                        }`}
                      >
                        {item.presentCount}/{item.totalCount}
                      </span>
                    </div>

                    {/* Subtle Progress Bar */}
                    <div
                      className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${
                        isFrost
                          ? 'bg-[#0F1E2E]/15'
                          : 'bg-slate-200 dark:bg-white/10'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${
                          isFrost
                            ? 'bg-[#0F1E2E]'
                            : 'bg-[#0284C7] dark:bg-[#7DD3FC]'
                        }`}
                        style={{
                          width: `${item.totalCount > 0 ? item.ratePercent : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
