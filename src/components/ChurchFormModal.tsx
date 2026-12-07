import React, { useEffect, useState } from 'react';
import { ExternalLink, MapPin, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { createChurch, updateChurch } from '../services/churches';
import {
  DAYS_OF_WEEK,
  type Church,
  type DayOfWeek,
  type WorshipSchedule,
} from '../types';
import { isValidMapsUrl } from '../utils/helpers';

interface ChurchFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingChurch?: Church | null;
  onSaved?: (churchId: string) => void;
}

export const ChurchFormModal: React.FC<ChurchFormModalProps> = ({
  isOpen,
  onClose,
  existingChurch,
  onSaved,
}) => {
  const { t } = useTranslation();
  const { firebaseUser, profile, showToast, setSelectedChurchId } = useApp();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [mainName, setMainName] = useState('Main Worship');
  const [mainDay, setMainDay] = useState<DayOfWeek>('Sunday');
  const [mainTime, setMainTime] = useState('09:30');
  const [otherWorships, setOtherWorships] = useState<WorshipSchedule[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (existingChurch) {
      setName(existingChurch.name);
      setAddress(existingChurch.address);
      setMapsLink(existingChurch.maps_link || '');
      setMainName(existingChurch.main_worship?.name || 'Main Worship');
      setMainDay(existingChurch.main_worship?.day || 'Sunday');
      setMainTime(existingChurch.main_worship?.time || '09:30');
      setOtherWorships(existingChurch.other_worships ? [...existingChurch.other_worships] : []);
    } else {
      setName('');
      setAddress('');
      setMapsLink('');
      setMainName('Main Worship');
      setMainDay('Sunday');
      setMainTime('09:30');
      setOtherWorships([]);
    }
  }, [isOpen, existingChurch]);

  if (!isOpen) return null;

  const addOtherWorship = () => {
    setOtherWorships((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        day: 'Friday',
        time: '10:00',
      },
    ]);
  };

  const updateOtherWorship = (
    idx: number,
    patch: Partial<WorshipSchedule>
  ) => {
    setOtherWorships((prev) =>
      prev.map((w, i) => (i === idx ? { ...w, ...patch } : w))
    );
  };

  const removeOtherWorship = (idx: number) => {
    setOtherWorships((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !address.trim()) {
      setError(t('common.required'));
      return;
    }
    if (mapsLink.trim() && !isValidMapsUrl(mapsLink)) {
      setError('Please enter a valid Google Maps URL starting with https://');
      return;
    }

    const cleanedOthers = otherWorships.filter((w) => w.name.trim().length > 0);
    if (!firebaseUser) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        address: address.trim(),
        maps_link: mapsLink.trim(),
        main_worship: {
          id: 'main',
          name: mainName.trim() || 'Main Worship',
          day: mainDay,
          time: mainTime || '09:30',
        },
        other_worships: cleanedOthers,
      };

      if (existingChurch) {
        await updateChurch(existingChurch.id, payload);
        showToast(t('common.saved'));
        onSaved?.(existingChurch.id);
      } else {
        const created = await createChurch(
          payload,
          firebaseUser.uid,
          firebaseUser.email || profile?.email || '',
          profile?.display_name || firebaseUser.displayName || 'Pastor'
        );
        setSelectedChurchId(created.id);
        showToast(t('common.saved'));
        onSaved?.(created.id);
      }
      onClose();
    } catch {
      setError(t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5 sm:py-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
            {existingChurch ? t('church.editTitle') : t('church.createTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 sm:p-2"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:space-y-4 sm:p-5">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300 sm:mb-1.5 sm:text-sm">
              {t('church.name')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('church.namePlaceholder')}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300 sm:mb-1.5 sm:text-sm">
              {t('church.address')} *
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('church.addressPlaceholder')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:mb-1.5 sm:text-sm">
              <MapPin className="h-3.5 w-3.5 text-blue-500 sm:h-4 sm:w-4" />
              <span>{t('church.mapsLink')}</span>
            </label>
            <input
              type="url"
              value={mapsLink}
              onChange={(e) => setMapsLink(e.target.value)}
              placeholder={t('church.mapsLinkPlaceholder')}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[44px] sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
            />
            {mapsLink.trim() && isValidMapsUrl(mapsLink) && (
              <a
                href={mapsLink.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 sm:mt-1.5"
              >
                <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                {t('common.openMaps')}
              </a>
            )}
          </div>

          <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-3 sm:p-4">
            <h3 className="mb-2 text-xs font-semibold text-teal-700 dark:text-teal-300 sm:mb-3 sm:text-sm">
              {t('church.mainWorship')}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('church.worshipName')}
                </label>
                <input
                  type="text"
                  value={mainName}
                  onChange={(e) => setMainName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:px-3 sm:py-2 sm:text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('church.worshipDay')}
                  </label>
                  <select
                    value={mainDay}
                    onChange={(e) => setMainDay(e.target.value as DayOfWeek)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:px-3 sm:py-2 sm:text-sm"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {t(`days.${d}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('church.worshipTime')}
                  </label>
                  <input
                    type="time"
                    value={mainTime}
                    onChange={(e) => setMainTime(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:min-h-[42px] sm:px-3 sm:py-2 sm:text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
                {t('church.otherWorships')}
              </h3>
              <button
                type="button"
                onClick={addOtherWorship}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-100 px-2.5 text-[11px] font-semibold text-teal-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-slate-700 sm:min-h-[38px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {t('church.addOtherWorship')}
              </button>
            </div>

            {otherWorships.map((w, idx) => (
              <div
                key={w.id}
                className="grid grid-cols-12 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50 sm:gap-2 sm:p-3"
              >
                <input
                  type="text"
                  value={w.name}
                  onChange={(e) => updateOtherWorship(idx, { name: e.target.value })}
                  placeholder={t('church.otherWorshipPlaceholder')}
                  className="col-span-12 h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-5 sm:min-h-[40px] sm:px-3 sm:py-1.5 sm:text-sm"
                />
                <select
                  value={w.day}
                  onChange={(e) =>
                    updateOtherWorship(idx, { day: e.target.value as DayOfWeek })
                  }
                  className="col-span-5 h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-3 sm:min-h-[40px] sm:px-2.5 sm:py-1.5 sm:text-sm"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {t(`days.${d}`)}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={w.time}
                  onChange={(e) => updateOtherWorship(idx, { time: e.target.value })}
                  className="col-span-5 h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-3 sm:min-h-[40px] sm:px-2.5 sm:py-1.5 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeOtherWorship(idx)}
                  aria-label={t('church.remove')}
                  className="col-span-2 inline-flex h-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 sm:col-span-1 sm:min-h-[40px]"
                >
                  <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:gap-3 sm:pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-300 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:min-h-[44px] sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 sm:min-h-[44px] sm:rounded-xl sm:px-5 sm:py-2 sm:text-sm"
            >
              {saving ? t('common.loading') : t('church.saveChurch')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
