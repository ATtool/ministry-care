import React from 'react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DualDateInput } from './DualDateInput';
import type {
  AnalyticsDateRangePreset,
  AnalyticsServiceFilter,
  DateBounds,
} from '../utils/attendanceAnalytics';

interface AnalyticsFilterControlsProps {
  serviceFilter: AnalyticsServiceFilter;
  onServiceFilterChange: (val: AnalyticsServiceFilter) => void;
  otherServiceOptions: { key: string; worshipName: string }[];
  datePreset: AnalyticsDateRangePreset;
  onDatePresetChange: (preset: AnalyticsDateRangePreset) => void;
  customBounds: DateBounds;
  onCustomBoundsChange: (bounds: DateBounds) => void;
  compact?: boolean;
}

export const AnalyticsFilterControls: React.FC<AnalyticsFilterControlsProps> = ({
  serviceFilter,
  onServiceFilterChange,
  otherServiceOptions,
  datePreset,
  onDatePresetChange,
  customBounds,
  onCustomBoundsChange,
  compact = false,
}) => {
  const { t } = useTranslation();

  const datePresets: { key: AnalyticsDateRangePreset; label: string }[] = [
    { key: 'currentMonth', label: t('analytics.currentMonth') },
    { key: 'lastMonth', label: t('analytics.lastMonth') },
    { key: 'lastYear', label: t('analytics.lastYear') },
    { key: 'custom', label: t('analytics.customDate') },
  ];

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {/* Service Filter Pills */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
        <button
          type="button"
          onClick={() => onServiceFilterChange('all')}
          className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[11px] transition sm:h-8 sm:px-3.5 sm:text-xs ${
            serviceFilter === 'all' ? 'app-pill-active' : 'app-pill'
          }`}
        >
          {t('analytics.allServices')}
        </button>

        <button
          type="button"
          onClick={() => onServiceFilterChange('main')}
          className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] transition sm:h-8 sm:px-3.5 sm:text-xs ${
            serviceFilter === 'main' ? 'app-pill-active' : 'app-pill'
          }`}
        >
          <Star className="h-3 w-3 fill-current text-[#EAB308]" />
          <span>{t('church.mainWorship')}</span>
        </button>

        {otherServiceOptions.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => onServiceFilterChange(opt.key)}
            className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[11px] transition sm:h-8 sm:px-3.5 sm:text-xs ${
              serviceFilter === opt.key ? 'app-pill-active' : 'app-pill'
            }`}
          >
            {opt.worshipName}
          </button>
        ))}
      </div>

      {/* Date Range Filter Pills */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
        {datePresets.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => onDatePresetChange(p.key)}
            className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[11px] transition sm:px-3.5 ${
              datePreset === p.key ? 'app-pill-active' : 'app-pill'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Custom Date Range Pickers via DualDateInput */}
      {datePreset === 'custom' && (
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <DualDateInput
            label={t('reports.startDate')}
            value={customBounds.start}
            onChange={(iso) =>
              onCustomBoundsChange({ ...customBounds, start: iso })
            }
          />
          <DualDateInput
            label={t('reports.endDate')}
            value={customBounds.end}
            onChange={(iso) =>
              onCustomBoundsChange({ ...customBounds, end: iso })
            }
          />
        </div>
      )}
    </div>
  );
};
