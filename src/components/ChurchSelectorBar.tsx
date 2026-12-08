import React from 'react';
import { Building2 } from 'lucide-react';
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
          className={`inline-flex h-8 shrink-0 items-center rounded-full px-4 text-xs transition duration-150 ${
            selectedChurchId === 'all' ? 'app-pill-active' : 'app-pill'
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
            className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full pl-2 pr-3.5 text-xs transition duration-150 ${
              active ? 'app-pill-active' : 'app-pill'
            }`}
          >
            {ch.photo_url ? (
              <img
                src={ch.photo_url}
                alt={ch.name}
                className="h-5 w-5 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/20"
              />
            ) : (
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                  active
                    ? 'bg-[#0F1E2E]/15 text-[#0F1E2E] dark:bg-[#0F1E2E]/15 dark:text-[#0F1E2E]'
                    : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-[#94AFC4]'
                }`}
              >
                <Building2 className="h-3 w-3" />
              </span>
            )}
            <span>{ch.name}</span>
          </button>
        );
      })}
    </div>
  );
};
