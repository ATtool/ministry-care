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
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {existingChurch ? t('church.editTitle') : t('church.createTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('church.name')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('church.namePlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('church.address')} *
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('church.addressPlaceholder')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-blue-500" />
              <span>{t('church.mapsLink')}</span>
            </label>
            <input
              type="url"
              value={mapsLink}
              onChange={(e) => setMapsLink(e.target.value)}
              placeholder={t('church.mapsLinkPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {mapsLink.trim() && isValidMapsUrl(mapsLink) && (
              <a
                href={mapsLink.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t('common.openMaps')}
              </a>
            )}
          </div>

          <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-4">
            <h3 className="mb-3 text-sm font-semibold text-teal-700 dark:text-teal-300">
              {t('church.mainWorship')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('church.worshipName')}
                </label>
                <input
                  type="text"
                  value={mainName}
                  onChange={(e) => setMainName(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t('church.worshipDay')}
                </label>
                <select
                  value={mainDay}
                  onChange={(e) => setMainDay(e.target.value as DayOfWeek)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {t('church.otherWorships')}
              </h3>
              <button
                type="button"
                onClick={addOtherWorship}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-slate-700"
              >
                <Plus className="h-4 w-4" />
                {t('church.addOtherWorship')}
              </button>
            </div>

            {otherWorships.map((w, idx) => (
              <div
                key={w.id}
                className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50 sm:grid-cols-12 sm:items-center"
              >
                <input
                  type="text"
                  value={w.name}
                  onChange={(e) => updateOtherWorship(idx, { name: e.target.value })}
                  placeholder={t('church.otherWorshipPlaceholder')}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-5"
                />
                <select
                  value={w.day}
                  onChange={(e) =>
                    updateOtherWorship(idx, { day: e.target.value as DayOfWeek })
                  }
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-3"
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
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-3"
                />
                <button
                  type="button"
                  onClick={() => removeOtherWorship(idx)}
                  aria-label={t('church.remove')}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
            >
              {saving ? t('common.loading') : t('church.saveChurch')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
