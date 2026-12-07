import React, { useState } from 'react';
import { Moon, Sparkles, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const { signIn, theme, setTheme } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signIn();
    } catch {
      setError(t('auth.authError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-3 py-6 text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC] sm:px-4 sm:py-8">
      {/* Top quick theme toggle */}
      <div className="mb-4 flex w-full max-w-md items-center justify-end sm:mb-6">
        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:h-10 sm:gap-2 sm:rounded-xl sm:px-3 sm:text-xs"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" />
              <span>Day</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-slate-600 sm:h-4 sm:w-4" />
              <span>Dark</span>
            </>
          )}
        </button>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#111827] sm:rounded-3xl sm:p-7">
        <div className="mb-5 flex flex-col items-center text-center sm:mb-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-800 text-white shadow-lg shadow-teal-500/20 sm:mb-4 sm:h-16 sm:w-16 sm:rounded-2xl">
            <Sparkles className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {t('auth.welcomeTitle')}
          </h1>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400 sm:text-xs">
            {t('app.subtitle')}
          </p>
          <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 sm:mt-3 sm:text-sm">
            {t('auth.welcomeDesc')}
          </p>
        </div>

        {error && (
          <div className="mb-3.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400 sm:mb-4 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white shadow-md transition hover:bg-teal-500 disabled:opacity-60 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 sm:min-h-[50px] sm:gap-3 sm:rounded-2xl sm:px-5 sm:py-3 sm:text-sm"
        >
          <svg className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>{loading ? t('auth.signingIn') : t('auth.continueGoogle')}</span>
        </button>

        <div className="mt-5 border-t border-slate-200 pt-3.5 text-center dark:border-slate-800 sm:mt-6 sm:pt-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
            {t('auth.developerCredit')}
          </p>
        </div>
      </div>
    </div>
  );
};
