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
import { formatINR, makeWhatsAppShareTextLink } from '../utils/helpers';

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
  const [includeOfferings, setIncludeOfferings] = useState(true);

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

  const canViewAnyOfferings = useMemo(
    () =>
      bundles.some(
        (b) => b.myRole === 'Owner' || b.myPermissions.can_view_offerings
      ),
    [bundles]
  );

  const report = useMemo(() => {
    return buildReportSummary({
      bundles,
      selectedChurchId,
      pastorName: profile?.display_name || firebaseUser?.displayName || 'Pastor',
      startDate,
      endDate,
      includeOfferings: canViewAnyOfferings && includeOfferings,
    });
  }, [
    bundles,
    selectedChurchId,
    profile?.display_name,
    firebaseUser?.displayName,
    startDate,
    endDate,
    canViewAnyOfferings,
    includeOfferings,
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
    <div className="space-y-4">
      <ChurchSelectorBar />

      <h1 className="text-xl font-bold text-slate-900 dark:text-white">
        {t('reports.title')}
      </h1>

      {/* Controls */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap gap-2">
          {(['currentMonth', 'lastMonth', 'customRange'] as const).map((key) => {
            const pKey: RangePreset =
              key === 'customRange' ? 'custom' : key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(pKey)}
                className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold ${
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              {t('reports.startDate')}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPreset('custom');
                setStartDate(e.target.value);
              }}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              {t('reports.endDate')}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPreset('custom');
                setEndDate(e.target.value);
              }}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {canViewAnyOfferings && (
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeOfferings}
              onChange={(e) => setIncludeOfferings(e.target.checked)}
            />
            <span>{t('reports.includeOfferings')}</span>
          </label>
        )}
      </div>

      {/* 3 Export Buttons */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => exportReportPDF(report)}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-500"
        >
          <FileText className="h-4 w-4" />
          <span>{t('reports.downloadPdf')}</span>
        </button>
        <button
          type="button"
          onClick={() => exportReportExcel(report)}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>{t('reports.downloadExcel')}</span>
        </button>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{t('reports.shareWhatsapp')}</span>
        </button>
      </div>

      {/* Live Preview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500">
            {t('reports.mainServicesAvg')}
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {t('reports.servicesCount', {
              count: report.mainServicesCount,
              avg: report.mainAvgAttendance,
            })}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500">
            {t('reports.totalVisits')}
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {report.totalVisits} ({t('reports.absenteeFollowups')}:{' '}
            {report.absenteeFollowupsCount})
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500">
            {t('reports.otherWorshipsSummary')}
          </p>
          {report.otherWorships.length === 0 ? (
            <p className="mt-1 text-sm text-slate-500">{t('reports.noData')}</p>
          ) : (
            <div className="mt-1.5 space-y-1">
              {report.otherWorships.map((ow) => (
                <p
                  key={ow.name}
                  className="text-sm font-semibold text-slate-800 dark:text-slate-200"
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

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500">
            {t('reports.newVisitors')}
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {report.newVisitorsList.reduce((a, v) => a + v.count, 0)}
          </p>
          {report.newVisitorsList.slice(0, 3).map((nv, i) => (
            <p key={i} className="mt-1 text-xs text-slate-500">
              {nv.date} ({nv.worshipName}): {nv.notes || `${nv.count}`}
            </p>
          ))}
        </div>

        {report.includeOfferings && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:col-span-2">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {t('reports.confirmedOfferings')}
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {formatINR(report.confirmedOfferingsTotal)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
