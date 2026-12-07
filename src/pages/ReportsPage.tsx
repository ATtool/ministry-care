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
    <div className="space-y-2.5 lg:space-y-4">
      <ChurchSelectorBar />

      <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
        {t('reports.title')}
      </h1>

      {/* Controls */}
      <div className="app-section space-y-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap gap-1.5">
          {(['currentMonth', 'lastMonth', 'customRange'] as const).map((key) => {
            const pKey: RangePreset =
              key === 'customRange' ? 'custom' : key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(pKey)}
                className={`h-7 rounded-full px-3 text-[11px] font-medium transition ${
                  preset === pKey
                    ? 'bg-[#0082E6] text-white dark:bg-white dark:text-black'
                    : 'bg-[#F1F5F9] text-slate-600 dark:bg-[#18181B] dark:text-zinc-300'
                }`}
              >
                {t(`reports.${key}`)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              {t('reports.startDate')}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPreset('custom');
                setStartDate(e.target.value);
              }}
              className="app-input px-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              {t('reports.endDate')}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPreset('custom');
                setEndDate(e.target.value);
              }}
              className="app-input px-2"
            />
          </div>
        </div>
      </div>

      {/* 3 Export Actions (Paytm-style strip) */}
      <div className="app-section grid grid-cols-3 divide-x divide-slate-100 py-3 dark:divide-white/[0.06]">
        <button
          type="button"
          onClick={() => exportReportPDF(report)}
          className="flex flex-col items-center justify-center gap-1.5 px-2 py-1 text-center transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:bg-[#161618] dark:text-red-400">
            <FileText className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-medium leading-tight text-slate-700 dark:text-zinc-300">
            {t('reports.downloadPdf')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => exportReportExcel(report)}
          className="flex flex-col items-center justify-center gap-1.5 px-2 py-1 text-center transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:bg-[#161618] dark:text-emerald-400">
            <FileSpreadsheet className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-medium leading-tight text-slate-700 dark:text-zinc-300">
            {t('reports.downloadExcel')}
          </span>
        </button>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="flex flex-col items-center justify-center gap-1.5 px-2 py-1 text-center transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0082E6] dark:bg-[#161618] dark:text-white">
            <MessageCircle className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-medium leading-tight text-slate-700 dark:text-zinc-300">
            {t('reports.shareWhatsapp')}
          </span>
        </button>
      </div>

      {/* Live Summary Sheet */}
      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
        <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-white/[0.06]">
          <div className="p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              {t('reports.mainServicesAvg')}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              {t('reports.servicesCount', {
                count: report.mainServicesCount,
                avg: report.mainAvgAttendance,
              })}
            </p>
          </div>
          <div className="p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              {t('reports.totalVisits')}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              {report.totalVisits}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-zinc-400">
                ({t('reports.absenteeFollowups')}: {report.absenteeFollowupsCount})
              </span>
            </p>
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            {t('reports.otherWorshipsSummary')}
          </p>
          {report.otherWorships.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{t('reports.noData')}</p>
          ) : (
            <div className="mt-1.5 space-y-1">
              {report.otherWorships.map((ow) => (
                <p
                  key={ow.name}
                  className="text-xs font-semibold text-slate-800 dark:text-zinc-200 sm:text-sm"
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

        <div className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            {t('reports.newVisitors')}
          </p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            {report.newVisitorsList.reduce((a, v) => a + v.count, 0)}
          </p>
          {report.newVisitorsList.slice(0, 3).map((nv, i) => (
            <p key={i} className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              {nv.date} ({nv.worshipName}): {nv.notes || `${nv.count}`}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};
