import React from 'react';
import {
  Languages,
  LogOut,
  Mail,
  Moon,
  Shield,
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
    language,
    setLanguage,
    hideAmounts,
    setHideAmounts,
    profile,
    firebaseUser,
    signOut,
  } = useApp();

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">
        {t('settings.title')}
      </h1>

      {/* Appearance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
          {t('settings.appearance')}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
              theme === 'dark'
                ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>{t('settings.darkMode')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
              theme === 'light'
                ? 'border-teal-600 bg-teal-500/15 text-teal-800 dark:text-teal-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>{t('settings.dayMode')}</span>
          </button>
        </div>
      </div>

      {/* Language */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="mb-3 flex items-center gap-2">
          <Languages className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {t('settings.language')}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`min-h-[48px] rounded-xl border p-3 text-sm font-semibold ${
              language === 'en'
                ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`min-h-[48px] rounded-xl border p-3 text-sm font-semibold ${
              language === 'ta'
                ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            தமிழ் (Tamil)
          </button>
        </div>
      </div>

      {/* Privacy Preference */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('settings.privacy')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('settings.hideAmountsDefault')}
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={hideAmounts}
            onChange={(e) => setHideAmounts(e.target.checked)}
            className="h-5 w-5 accent-teal-600"
          />
        </div>
      </div>

      {/* Offline & Account */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {t('settings.offlineSync')}
          </h2>
          <SyncBadge />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('settings.offlineDesc')}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <div className="text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">
                {profile?.display_name || firebaseUser?.displayName}
              </p>
              <p className="text-slate-500">{firebaseUser?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            <span>{t('auth.signOut')}</span>
          </button>
        </div>
      </div>

      {/* Developer & Support Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {t('settings.aboutCard')}
        </h2>
        <div className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white">
            {t('app.name')} — Personal Mode
          </p>
          <p>{t('auth.developerCredit')}</p>
        </div>
        <a
          href="mailto:adventisttamiltool@gmail.com"
          className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-600/15 px-4 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-600/25 dark:text-teal-300"
        >
          <Mail className="h-4 w-4" />
          <span>
            {t('settings.contactSupport')}: adventisttamiltool@gmail.com
          </span>
        </a>
      </div>
    </div>
  );
};
