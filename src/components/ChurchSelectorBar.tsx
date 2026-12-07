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
    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
      {allowAll && (
        <button
          type="button"
          onClick={() => setSelectedChurchId('all')}
          className={`h-7 shrink-0 rounded-full px-3 text-xs font-medium transition sm:h-8 sm:px-3.5 ${
            selectedChurchId === 'all'
              ? 'bg-[#0082E6] text-white dark:bg-white dark:text-black'
              : 'bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:bg-slate-50 dark:bg-[#141416] dark:text-zinc-400 dark:shadow-none dark:hover:text-white'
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
            className={`h-7 shrink-0 rounded-full px-3 text-xs font-medium transition sm:h-8 sm:px-3.5 ${
              active
                ? 'bg-[#0082E6] text-white dark:bg-white dark:text-black'
                : 'bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:bg-slate-50 dark:bg-[#141416] dark:text-zinc-400 dark:shadow-none dark:hover:text-white'
            }`}
          >
            {ch.name}
          </button>
        );
      })}
    </div>
  );
};
