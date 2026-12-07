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
    <div className="space-y-2.5 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-slate-900 dark:text-white lg:block">
        {t('settings.title')}
      </h1>

      {/* Appearance */}
      <div className="app-section p-4">
        <h2 className="mb-2.5 text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
          {t('settings.appearance')}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
              theme === 'dark'
                ? 'bg-white text-black'
                : 'bg-[#F1F5F9] text-slate-600 dark:bg-[#18181B] dark:text-zinc-400'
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
                ? 'bg-[#0082E6] text-white'
                : 'bg-[#F1F5F9] text-slate-600 dark:bg-[#18181B] dark:text-zinc-400'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>{t('settings.dayMode')}</span>
          </button>
        </div>
      </div>

      {/* Offline & Account */}
      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
        <div className="space-y-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
              {t('settings.offlineSync')}
            </h2>
            <SyncBadge />
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            {t('settings.offlineDesc')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 p-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-4 w-4 text-[#0082E6] dark:text-white" />
            <div className="text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">
                {profile?.display_name || firebaseUser?.displayName}
              </p>
              <p className="text-slate-500 dark:text-zinc-400">{firebaseUser?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('auth.signOut')}</span>
          </button>
        </div>
      </div>

      {/* Developer & Support Card */}
      <div className="app-section p-4">
        <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
          {t('settings.aboutCard')}
        </h2>
        <div className="mt-2 space-y-0.5 text-xs text-slate-600 dark:text-zinc-300 sm:text-sm">
          <p className="font-semibold text-slate-900 dark:text-white">
            {t('app.name')} — Personal Mode
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">{t('auth.developerCredit')}</p>
        </div>
        <a
          href="mailto:adventisttamiltool@gmail.com"
          className="app-btn-secondary mt-3 h-8 px-3 text-xs"
        >
          <Mail className="h-3.5 w-3.5 text-[#0082E6] dark:text-white" />
          <span className="truncate">
            {t('settings.contactSupport')}: adventisttamiltool@gmail.com
          </span>
        </a>
      </div>
    </div>
  );
};
