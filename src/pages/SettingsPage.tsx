import React from 'react';
import {
  LogOut,
  Mail,
  Moon,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { SyncBadge } from '../components/SyncBadge';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    theme,
    setTheme,
    profile,
    firebaseUser,
    signOut,
  } = useApp();

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-xl">
        {t('settings.title')}
      </h1>

      {/* Appearance */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-5">
        <h2 className="mb-2.5 text-xs font-bold text-slate-900 dark:text-white sm:mb-3 sm:text-sm">
          {t('settings.appearance')}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition sm:min-h-[52px] sm:gap-2 sm:rounded-xl sm:p-3 sm:text-sm ${
              theme === 'dark'
                ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{t('settings.darkMode')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition sm:min-h-[52px] sm:gap-2 sm:rounded-xl sm:p-3 sm:text-sm ${
              theme === 'light'
                ? 'border-teal-600 bg-teal-500/15 text-teal-800 dark:text-teal-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{t('settings.dayMode')}</span>
          </button>
        </div>
      </div>

      {/* Offline & Account */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:space-y-4 sm:rounded-2xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
            {t('settings.offlineSync')}
          </h2>
          <SyncBadge />
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
          {t('settings.offlineDesc')}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 pt-3 dark:border-slate-800 sm:gap-3 sm:pt-4">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <UserCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <div className="text-[11px] sm:text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">
                {profile?.display_name || firebaseUser?.displayName}
              </p>
              <p className="text-slate-500">{firebaseUser?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-[11px] font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-400 sm:min-h-[42px] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
          >
            <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{t('auth.signOut')}</span>
          </button>
        </div>
      </div>

      {/* Developer & Support Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-5">
        <h2 className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
          {t('settings.aboutCard')}
        </h2>
        <div className="mt-2 space-y-0.5 text-xs text-slate-600 dark:text-slate-300 sm:mt-3 sm:space-y-1 sm:text-sm">
          <p className="font-semibold text-slate-900 dark:text-white">
            {t('app.name')} — Personal Mode
          </p>
          <p>{t('auth.developerCredit')}</p>
        </div>
        <a
          href="mailto:adventisttamiltool@gmail.com"
          className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-600/15 px-3 text-[11px] font-semibold text-teal-700 hover:bg-teal-600/25 dark:text-teal-300 sm:mt-4 sm:min-h-[42px] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
        >
          <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="truncate">
            {t('settings.contactSupport')}: adventisttamiltool@gmail.com
          </span>
        </a>
      </div>
    </div>
  );
};
