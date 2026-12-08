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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F7FB] px-4 py-6 text-[#0F172A] transition-colors duration-200 dark:bg-[#080B11] dark:text-white">
      {/* Top quick theme toggle */}
      <div className="mb-4 flex w-full max-w-sm items-center justify-end">
        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="app-btn-secondary h-8 px-3 text-xs"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#FCD34D]" />
              <span>Day</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#002E6E]" />
              <span>Dark</span>
            </>
          )}
        </button>
      </div>

      {/* Main Card */}
      <div className="app-section neon-glow-cyan w-full max-w-sm rounded-3xl p-6 sm:p-7">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#002E6E] text-white shadow-sm dark:bg-[#0D0E13] dark:text-[#06B6D4] dark:ring-1 dark:ring-[#06B6D4]/40 dark:shadow-[0_0_18px_-3px_rgba(6,182,212,0.45)]">
            <CrossLogo className="h-6 w-6 text-[#00BAF2] dark:text-[#2DD4BF]" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#002E6E] dark:text-white">
            {t('auth.welcomeTitle')}
          </h1>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#0082E6] dark:text-[#2DD4BF]">
            {t('app.subtitle')}
          </p>
          <p className="mt-2.5 text-xs text-slate-500 dark:text-[#94A3B8]">
            {t('auth.welcomeDesc')}
          </p>
        </div>

        {error && (
          <div className="neon-glow-red mb-4 rounded-2xl px-3.5 py-2 text-xs text-red-600 dark:text-[#F87171]">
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

        <div className="mt-5 border-t border-slate-100 pt-3.5 text-center dark:border-white/[0.08]">
          <p className="text-[11px] font-medium text-slate-400 dark:text-[#94A3B8]">
            {t('auth.developerCredit')}
          </p>
        </div>
      </div>
    </div>
  );
};
