import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import {
  buildReportSummary,
  exportReportExcel,
  exportReportPDF,
  formatWhatsAppReportText,
} from '../services/reports';
import { makeWhatsAppShareTextLink } from '../utils/helpers';

type RangePreset = 'currentMonth' | 'lastMonth' | 'custom';

function getMonthBounds(offsetMonths = 0): { start: string; end: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + offsetMonths;
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  return { start: fmt(first), end: fmt(last) };
}

export const ReportsPage: React.FC = () => {
  const { t } = useTranslation();
  const { bundles, selectedChurchId, profile, firebaseUser, showToast } = useApp();

  const [preset, setPreset] = useState<RangePreset>('currentMonth');
  const initialBounds = getMonthBounds(0);
  const [startDate, setStartDate] = useState(initialBounds.start);
  const [endDate, setEndDate] = useState(initialBounds.end);

  const applyPreset = (p: RangePreset) => {
    setPreset(p);
    if (p === 'currentMonth') {
      const b = getMonthBounds(0);
      setStartDate(b.start);
      setEndDate(b.end);
    } else if (p === 'lastMonth') {
      const b = getMonthBounds(-1);
      setStartDate(b.start);
      setEndDate(b.end);
    }
  };

  const report = useMemo(() => {
    return buildReportSummary({
      bundles,
      selectedChurchId,
      pastorName: profile?.display_name || firebaseUser?.displayName || 'Pastor',
      startDate,
      endDate,
    });
  }, [
    bundles,
    selectedChurchId,
    profile?.display_name,
    firebaseUser?.displayName,
    startDate,
    endDate,
  ]);

  const handleShareWhatsApp = async () => {
    const text = formatWhatsAppReportText(report);
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('common.copied'));
    } catch {
      // ignore clipboard errors
    }
    window.open(makeWhatsAppShareTextLink(text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <ChurchSelectorBar />

      <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
        {t('reports.title')}
      </h1>

      {/* Controls */}
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:space-y-3 sm:rounded-2xl sm:p-4">
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {(['currentMonth', 'lastMonth', 'customRange'] as const).map((key) => {
            const pKey: RangePreset =
              key === 'customRange' ? 'custom' : key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(pKey)}
                className={`h-7 rounded-full px-2.5 text-[11px] font-semibold sm:min-h-[38px] sm:px-3.5 sm:py-1.5 sm:text-xs ${
                  preset === pKey
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {t(`reports.${key}`)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 sm:text-xs">
              {t('reports.startDate')}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPreset('custom');
                setStartDate(e.target.value);
              }}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 sm:text-xs">
              {t('reports.endDate')}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPreset('custom');
                setEndDate(e.target.value);
              }}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* 3 Export Buttons */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
        <button
          type="button"
          onClick={() => exportReportPDF(report)}
          className="flex min-h-[42px] flex-col items-center justify-center gap-1 rounded-xl bg-red-600 px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-white hover:bg-red-500 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm"
        >
          <FileText className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>{t('reports.downloadPdf')}</span>
        </button>
        <button
          type="button"
          onClick={() => exportReportExcel(report)}
          className="flex min-h-[42px] flex-col items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-white hover:bg-emerald-500 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>{t('reports.downloadExcel')}</span>
        </button>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="flex min-h-[42px] flex-col items-center justify-center gap-1 rounded-xl bg-teal-600 px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>{t('reports.shareWhatsapp')}</span>
        </button>
      </div>

      {/* Live Preview Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            {t('reports.mainServicesAvg')}
          </p>
          <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white sm:mt-1 sm:text-xl">
            {t('reports.servicesCount', {
              count: report.mainServicesCount,
              avg: report.mainAvgAttendance,
            })}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            {t('reports.totalVisits')}
          </p>
          <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white sm:mt-1 sm:text-xl">
            {report.totalVisits} ({t('reports.absenteeFollowups')}:{' '}
            {report.absenteeFollowupsCount})
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            {t('reports.otherWorshipsSummary')}
          </p>
          {report.otherWorships.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">{t('reports.noData')}</p>
          ) : (
            <div className="mt-1 space-y-1 sm:mt-1.5">
              {report.otherWorships.map((ow) => (
                <p
                  key={ow.name}
                  className="text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm"
                >
                  {ow.name}:{' '}
                  {t('reports.servicesCount', {
                    count: ow.count,
                    avg: ow.avgAttendance,
                  })}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            {t('reports.newVisitors')}
          </p>
          <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white sm:mt-1 sm:text-xl">
            {report.newVisitorsList.reduce((a, v) => a + v.count, 0)}
          </p>
          {report.newVisitorsList.slice(0, 3).map((nv, i) => (
            <p key={i} className="mt-1 text-[11px] text-slate-500 sm:text-xs">
              {nv.date} ({nv.worshipName}): {nv.notes || `${nv.count}`}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};
