import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Database,
  Globe2,
  Languages,
  LogOut,
  Mail,
  Moon,
  Sun,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { SyncBadge } from '../components/SyncBadge';
import { deleteChurchCascade } from '../services/churches';
import { AUTO_TIME_ZONE, getTimeZoneOptions } from '../utils/helpers';
import type { ChurchDataBundle } from '../types';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    profile,
    firebaseUser,
    signOut,
    bundles,
    showToast,
    timezone,
    timezonePreference,
    setTimezone,
    specialDaysWindow,
    setSpecialDaysWindow,
  } = useApp();

  const timeZoneOptions = useMemo(() => getTimeZoneOptions(), []);

  const ownedBundles = bundles.filter((b) => b.myRole === 'Owner');
  const [deletingBundle, setDeletingBundle] = useState<ChurchDataBundle | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingBusy, setDeletingBusy] = useState(false);

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingBundle) return;
    const church = deletingBundle.church;
    if (deleteConfirmText.trim() !== church.name.trim()) return;

    setDeletingBusy(true);
    try {
      await deleteChurchCascade(church.id);
      showToast(t('settings.churchDeleted'));
      setDeletingBundle(null);
      setDeleteConfirmText('');
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-3 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
        {t('settings.title')}
      </h1>

      {/* Appearance */}
      <div className="app-section neon-glow-cyan p-4">
        <h2 className="mb-2.5 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
          {t('settings.appearance')}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
              theme === 'dark'
                ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
                : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>{t('settings.darkMode')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
              theme === 'light'
                ? 'bg-[#0082E6] text-white shadow-sm'
                : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>{t('settings.dayMode')}</span>
          </button>
        </div>
      </div>

      {/* Language */}
      <div className="app-section neon-glow-amber p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <Languages className="h-4 w-4 text-amber-600 dark:text-[#FCD34D]" />
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
            {t('settings.language')}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`flex h-9 items-center justify-center rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
              language === 'en'
                ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
                : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`flex h-9 items-center justify-center rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
              language === 'ta'
                ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
                : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
            }`}
          >
            தமிழ் (Tamil)
          </button>
        </div>
      </div>

      {/* Time Zone */}
      <div className="app-section neon-glow-cyan p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-[#0082E6] dark:text-[#2DD4BF]" />
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
            {t('settings.timeZone')}
          </h2>
        </div>
        <p className="mb-2 text-xs text-slate-500 dark:text-[#94A3B8]">
          {t('settings.timeZoneDesc')}
        </p>
        <select
          value={timezonePreference}
          onChange={(e) => {
            void setTimezone(e.target.value);
          }}
          className="app-input"
        >
          <option value={AUTO_TIME_ZONE}>
            {t('settings.timeZoneAuto', { zone: timezone })}
          </option>
          {timeZoneOptions.map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
          {t('settings.timeZoneCurrent', { zone: timezone })}
        </p>
      </div>

      {/* Home Screen */}
      <div className="app-section neon-glow-amber p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-amber-600 dark:text-[#FCD34D]" />
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
            {t('settings.homeScreen')}
          </h2>
        </div>
        <p className="mb-2 text-xs text-slate-500 dark:text-[#94A3B8]">
          {t('settings.specialDaysWindowDesc')}
        </p>
        <div className="grid grid-cols-6 gap-1.5">
          {[2, 3, 4, 5, 6, 7].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                void setSpecialDaysWindow(days);
              }}
              className={`flex h-9 items-center justify-center rounded-full text-xs font-semibold transition ${
                specialDaysWindow === days
                  ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
                  : 'border border-slate-200/80 bg-[#F1F5F9] text-slate-600 dark:border-white/[0.08] dark:bg-[#0D0E13] dark:text-[#94A3B8]'
              }`}
            >
              {t('settings.daysShort', { count: days })}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
          {t('settings.specialDaysWindowCurrent', { count: specialDaysWindow })}
        </p>
      </div>

      {/* Offline & Account */}
      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.07]">
        <div className="neon-glow-green space-y-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
              {t('settings.offlineSync')}
            </h2>
            <SyncBadge />
          </div>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
            {t('settings.offlineDesc')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 p-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-4 w-4 text-[#0082E6] dark:text-[#2DD4BF]" />
            <div className="text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">
                {profile?.display_name || firebaseUser?.displayName}
              </p>
              <p className="text-slate-500 dark:text-[#94A3B8]">{firebaseUser?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:bg-[#DC2626]/20 dark:text-[#F87171]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('auth.signOut')}</span>
          </button>
        </div>
      </div>

      {/* Church Data Management */}
      <div className="app-section neon-glow-red p-4">
        <div className="mb-1 flex items-center gap-2">
          <Database className="h-4 w-4 text-red-600 dark:text-[#F87171]" />
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
            {t('settings.churchData')}
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
          {t('settings.churchDataDesc')}
        </p>

        {ownedBundles.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-slate-200/80 p-3 text-xs text-slate-500 dark:border-white/[0.08] dark:text-[#94A3B8]">
            {t('settings.noOwnedChurches')}
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {ownedBundles.map((b) => (
              <li
                key={b.church.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 dark:border-white/[0.08] dark:bg-[#0D0E13]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                    {b.church.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {t('settings.dataSummary', {
                      members: b.members.length,
                      sessions: b.sessions.length,
                      visits: b.visits.length,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeletingBundle(b);
                    setDeleteConfirmText('');
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-[11px] font-semibold text-red-600 hover:bg-red-500/20 dark:bg-[#DC2626]/20 dark:text-[#F87171]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{t('settings.deleteChurchData')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Developer & Support Card */}
      <div className="app-section neon-glow-blue p-4">
        <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
          {t('settings.aboutCard')}
        </h2>
        <div className="mt-2 space-y-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
          <p className="font-semibold text-slate-900 dark:text-white">
            {t('app.name')} — Personal Mode
          </p>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{t('auth.developerCredit')}</p>
        </div>
        <a
          href="mailto:adventisttamiltool@gmail.com"
          className="app-btn-secondary mt-3 h-8 px-3 text-xs"
        >
          <Mail className="h-3.5 w-3.5 text-[#0082E6] dark:text-[#06B6D4]" />
          <span className="truncate">
            {t('settings.contactSupport')}: adventisttamiltool@gmail.com
          </span>
        </a>
      </div>

      {/* Delete Church & Saved Data Confirmation */}
      {deletingBundle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4">
          <div className="app-modal-panel neon-glow-red max-w-md p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-red-600 dark:text-[#F87171] sm:text-base">
                {t('settings.deleteDataTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDeletingBundle(null)}
                className="rounded-full p-1.5 text-slate-400 dark:text-[#94A3B8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
              {t('settings.deleteDataDesc', { name: deletingBundle.church.name })}
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <li>
                • {t('settings.deleteDataMembers', { count: deletingBundle.members.length })}
              </li>
              <li>
                •{' '}
                {t('settings.deleteDataAttendance', {
                  count: deletingBundle.sessions.length,
                })}
              </li>
              <li>
                • {t('settings.deleteDataVisits', { count: deletingBundle.visits.length })}
              </li>
              <li>• {t('settings.deleteDataManagers')}</li>
            </ul>
            <form
              onSubmit={handleConfirmDelete}
              className="mt-3 space-y-3 sm:mt-4 sm:space-y-4"
            >
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('settings.deleteDataConfirmHint', {
                    name: deletingBundle.church.name,
                  })}
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deletingBundle.church.name}
                  className="app-input"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingBundle(null)}
                  className="app-btn-secondary h-9 px-3.5 text-xs"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingBusy ||
                    deleteConfirmText.trim() !== deletingBundle.church.name.trim()
                  }
                  className="h-9 rounded-full bg-red-600 px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {deletingBusy ? t('common.loading') : t('church.deleteChurch')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
