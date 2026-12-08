import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ChurchDataBundle, Member } from '../types';
import { AnalyticsFilterControls } from './AnalyticsFilterControls';
import { AttendanceSplineChart, type SplineChartPoint } from './AttendanceSplineChart';
import {
  buildServiceFilterOptions,
  computeMemberAttendanceStats,
  formatShortChartDate,
  getAnalyticsDateBounds,
  type AnalyticsDateRangePreset,
  type AnalyticsServiceFilter,
  type DateBounds,
} from '../utils/attendanceAnalytics';

interface MemberAttendanceSectionProps {
  member: Member;
  bundle: ChurchDataBundle;
}

export const MemberAttendanceSection: React.FC<MemberAttendanceSectionProps> = ({
  member,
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
    () => buildServiceFilterOptions([bundle.church], bundle.sessions),
    [bundle.church, bundle.sessions]
  );

  const stats = useMemo(
    () =>
      computeMemberAttendanceStats(
        member.id,
        bundle.sessions,
        serviceFilter,
        activeBounds
      ),
    [member.id, bundle.sessions, serviceFilter, activeBounds]
  );

  const chartPoints: SplineChartPoint[] = useMemo(
    () =>
      stats.records.map((rec) => ({
        id: rec.session.id,
        date: rec.session.date,
        value: rec.status === 'Present' ? 100 : 0,
        displayValue:
          rec.status === 'Present'
            ? t('attendance.present')
            : t('attendance.absent'),
        subtitle: rec.session.worship_name,
      })),
    [stats.records, t]
  );

  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94AFC4]">
        {t('analytics.memberOverview')}
      </h3>

      <AnalyticsFilterControls
        compact
        serviceFilter={serviceFilter}
        onServiceFilterChange={setServiceFilter}
        otherServiceOptions={otherServiceOptions}
        datePreset={datePreset}
        onDatePresetChange={(p) => {
          setDatePreset(p);
          if (p !== 'custom') {
            setCustomBounds(getAnalyticsDateBounds(p));
          }
        }}
        customBounds={customBounds}
        onCustomBoundsChange={setCustomBounds}
      />

      {/* 2-Box-Per-Row Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5">
        <div className="app-frost-card rounded-[20px] p-3.5">
          <p className="text-[11px] font-medium text-[#475569]">
            {t('analytics.attendanceRate')}
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E]">
            {stats.totalCount > 0 ? `${stats.ratePercent}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#475569]">
            {stats.totalCount > 0
              ? t('analytics.sessionsRecordedCount', { count: stats.totalCount })
              : t('analytics.noSessionsInPeriod')}
          </p>
        </div>

        <div className="app-subcard rounded-[20px] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#94AFC4]">
            {t('analytics.servicesAttended')}
          </p>
          <p className="mt-1 text-lg font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
            {stats.presentCount} / {stats.totalCount}{' '}
            <span className="text-xs font-semibold text-emerald-600 dark:text-[#10B981]">
              {t('attendance.present')}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-red-600 dark:text-[#EF4444]">
            {stats.absentCount} {t('attendance.absent')}
          </p>
        </div>
      </div>

      {/* Smooth Spline Attendance Chart */}
      <div className="app-subcard rounded-[20px] p-3">
        <AttendanceSplineChart
          points={chartPoints}
          emptyMessage={t('analytics.noSessionsInPeriod')}
          height={176}
          yMaxOverride={100}
          yUnitSuffix="%"
        />
      </div>

      {/* Chronological Service-by-Service Present/Absent Pills */}
      {stats.records.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {stats.records.map((rec) => {
            const isPresent = rec.status === 'Present';
            return (
              <span
                key={rec.session.id}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  isPresent
                    ? 'bg-emerald-500/15 text-emerald-700 dark:bg-[#10B981]/20 dark:text-[#6EE7B7]'
                    : 'bg-red-500/12 text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]'
                }`}
              >
                {isPresent ? (
                  <Check className="h-3 w-3" strokeWidth={2.6} />
                ) : (
                  <X className="h-3 w-3" strokeWidth={2.6} />
                )}
                <span>{formatShortChartDate(rec.session.date)}</span>
                <span className="opacity-75">· {rec.session.worship_name}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
