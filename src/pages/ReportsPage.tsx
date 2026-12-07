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
      <div className="app-section neon-glow-blue space-y-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap gap-1.5">
          {(['currentMonth', 'lastMonth', 'customRange'] as const).map((key) => {
            const pKey: RangePreset =
              key === 'customRange' ? 'custom' : key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(pKey)}
                className={`h-7 rounded-full px-3.5 text-[11px] font-semibold transition ${
                  preset === pKey
                    ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.55)]'
                    : 'border border-slate-200/70 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8] dark:hover:text-white'
                }`}
              >
                {t(`reports.${key}`)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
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
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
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

      {/* 3 Export Actions Bento Row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => exportReportPDF(report)}
          className="app-section flex flex-col items-center justify-center gap-1.5 border-red-200/90 px-2 py-3 text-center transition active:scale-95 dark:border-[#EF4444]/35 dark:shadow-[0_0_15px_-4px_rgba(239,68,68,0.28)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171] dark:ring-1 dark:ring-[#EF4444]/40">
            <FileText className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
            {t('reports.downloadPdf')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => exportReportExcel(report)}
          className="app-section flex flex-col items-center justify-center gap-1.5 border-emerald-200/90 px-2 py-3 text-center transition active:scale-95 dark:border-[#22C55E]/35 dark:shadow-[0_0_15px_-4px_rgba(34,197,94,0.28)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-[#15803D]/30 dark:text-[#4ADE80] dark:ring-1 dark:ring-[#22C55E]/40">
            <FileSpreadsheet className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
            {t('reports.downloadExcel')}
          </span>
        </button>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="app-section flex flex-col items-center justify-center gap-1.5 border-cyan-200/90 px-2 py-3 text-center transition active:scale-95 dark:border-[#06B6D4]/35 dark:shadow-[0_0_15px_-4px_rgba(6,182,212,0.28)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/12 text-[#0082E6] dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF] dark:ring-1 dark:ring-[#06B6D4]/40">
            <MessageCircle className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
            {t('reports.shareWhatsapp')}
          </span>
        </button>
      </div>

      {/* Live Summary Sheet */}
      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.07]">
        <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-white/[0.07]">
          <div className="neon-glow-green p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('reports.mainServicesAvg')}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-[#4ADE80] sm:text-base">
              {t('reports.servicesCount', {
                count: report.mainServicesCount,
                avg: report.mainAvgAttendance,
              })}
            </p>
          </div>
          <div className="neon-glow-amber p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('reports.totalVisits')}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-[#FCD34D] sm:text-base">
              {report.totalVisits}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-[#94A3B8]">
                ({t('reports.absenteeFollowups')}: {report.absenteeFollowupsCount})
              </span>
            </p>
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
            {t('reports.otherWorshipsSummary')}
          </p>
          {report.otherWorships.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">{t('reports.noData')}</p>
          ) : (
            <div className="mt-1.5 space-y-1">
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

        <div className="neon-glow-cyan p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
            {t('reports.newVisitors')}
          </p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-[#2DD4BF] sm:text-base">
            {report.newVisitorsList.reduce((a, v) => a + v.count, 0)}
          </p>
          {report.newVisitorsList.slice(0, 3).map((nv, i) => (
            <p key={i} className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              {nv.date} ({nv.worshipName}): {nv.notes || `${nv.count}`}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};
