import React from 'react';
import {
  Languages,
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
    language,
    setLanguage,
    profile,
    firebaseUser,
    signOut,
  } = useApp();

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
    </div>
  );
};
