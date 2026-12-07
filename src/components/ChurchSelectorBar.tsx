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
    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:pb-1">
      {allowAll && (
        <button
          type="button"
          onClick={() => setSelectedChurchId('all')}
          className={`h-7 shrink-0 rounded-full px-3 text-xs font-medium transition sm:min-h-[40px] sm:px-4 sm:py-1.5 sm:text-sm ${
            selectedChurchId === 'all'
              ? 'bg-teal-600 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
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
            className={`h-7 shrink-0 rounded-full px-3 text-xs font-medium transition sm:min-h-[40px] sm:px-4 sm:py-1.5 sm:text-sm ${
              active
                ? 'bg-teal-600 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {ch.name}
          </button>
        );
      })}
    </div>
  );
};
