import React from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

interface ChurchSelectorBarProps {
  allowAll?: boolean;
}

export const ChurchSelectorBar: React.FC<ChurchSelectorBarProps> = ({ allowAll = true }) => {
  const { churches, selectedChurchId, setSelectedChurchId } = useApp();
  const { t } = useTranslation();

  // Hidden completely when user has 0 or 1 church
  if (churches.length <= 1) return null;

  return (
    <div className="no-scrollbar hidden items-center gap-2 overflow-x-auto pb-0.5 lg:flex">
      {allowAll && (
        <button
          type="button"
          onClick={() => setSelectedChurchId('all')}
          className={`h-8 shrink-0 rounded-full px-4 text-xs font-semibold transition duration-150 ${
            selectedChurchId === 'all'
              ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
              : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8] dark:hover:border-[#14B8A6]/40 dark:hover:text-white'
          }`}
        >
          {t('church.allChurches')}
        </button>
      )}
      {churches.map((ch) => {
        const active = selectedChurchId === ch.id;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => setSelectedChurchId(ch.id)}
            className={`h-8 shrink-0 rounded-full px-4 text-xs font-semibold transition duration-150 ${
              active
                ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_15px_-3px_rgba(20,184,166,0.55)]'
                : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#111317] dark:text-[#94A3B8] dark:hover:border-[#14B8A6]/40 dark:hover:text-white'
            }`}
          >
            {ch.name}
          </button>
        );
      })}
    </div>
  );
};
