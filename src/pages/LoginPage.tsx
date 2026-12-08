import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { CrossLogo } from '../components/CrossLogo';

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
    <div className="app-canvas flex min-h-screen flex-col items-center justify-center px-4 py-6 transition-colors duration-200">
      {/* Top quick theme toggle */}
      <div className="mb-4 flex w-full max-w-sm items-center justify-end">
        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="app-btn-secondary h-8 px-3 text-xs"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#EAB308]" />
              <span>Day</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#0F1E2E]" />
              <span>Dark</span>
            </>
          )}
        </button>
      </div>

      {/* Main Card */}
      <div className="app-section w-full max-w-sm rounded-[24px] p-6 sm:p-7">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F1E2E] text-white shadow-sm dark:bg-[rgba(34,58,78,0.85)] dark:text-[#7DD3FC]">
            <CrossLogo className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
            {t('auth.welcomeTitle')}
          </h1>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#7DD3FC]">
            {t('app.subtitle')}
          </p>
          <p className="mt-2.5 text-xs text-slate-500 dark:text-[#94AFC4]">
            {t('auth.welcomeDesc')}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-[16px] border border-red-300/60 bg-red-500/10 px-3.5 py-2 text-xs text-red-600 dark:border-[#EF4444]/30 dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="app-btn-primary h-11 w-full text-sm"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>{loading ? t('auth.signingIn') : t('auth.continueGoogle')}</span>
        </button>

        <div className="mt-5 border-t border-slate-200/70 pt-3.5 text-center dark:border-[rgba(148,179,204,0.14)]">
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#94AFC4]">
            {t('auth.developerCredit')}
          </p>
        </div>
      </div>
    </div>
  );
};
