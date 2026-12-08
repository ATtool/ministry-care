import React, { useEffect, useRef, useState } from 'react';
import { Building2, Camera, ExternalLink, MapPin, Plus, Trash2, X } from 'lucide-react';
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
import { compressImageToDataUrl } from '../utils/image';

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
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [mainName, setMainName] = useState('Main Worship');
  const [mainDay, setMainDay] = useState<DayOfWeek>('Sunday');
  const [mainTime, setMainTime] = useState('09:30');
  const [otherWorships, setOtherWorships] = useState<WorshipSchedule[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (existingChurch) {
      setName(existingChurch.name);
      setAddress(existingChurch.address);
      setMapsLink(existingChurch.maps_link || '');
      setPhotoUrl(existingChurch.photo_url || '');
      setMainName(existingChurch.main_worship?.name || 'Main Worship');
      setMainDay(existingChurch.main_worship?.day || 'Sunday');
      setMainTime(existingChurch.main_worship?.time || '09:30');
      setOtherWorships(existingChurch.other_worships ? [...existingChurch.other_worships] : []);
    } else {
      setName('');
      setAddress('');
      setMapsLink('');
      setPhotoUrl('');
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

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoProcessing(true);
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file, 320, 150 * 1024);
      setPhotoUrl(compressed);
    } catch {
      setError(t('common.errorGeneric'));
    } finally {
      setPhotoProcessing(false);
    }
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
        photo_url: photoUrl,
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="app-modal-panel max-w-xl">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/20 sm:hidden" />
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/[0.08] sm:px-5 sm:py-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {existingChurch ? t('church.editTitle') : t('church.createTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-3 overflow-y-auto p-4 sm:space-y-4 sm:p-5">
          {error && (
            <div className="rounded-[20px] border border-red-300/60 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:border-[#EF4444]/30 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Church Profile Photo Picker */}
          <div className="app-subcard flex items-center gap-3.5 p-3">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={name || t('church.photoLabel')}
                className="h-16 w-16 shrink-0 rounded-[18px] border border-slate-200 object-cover dark:border-white/20 sm:h-20 sm:w-20"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border border-dashed border-slate-300 bg-slate-100 text-slate-400 dark:border-[rgba(148,179,204,0.28)] dark:bg-[#162A3A] dark:text-[#7DD3FC] sm:h-20 sm:w-20">
                <Building2 className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
                {t('church.photoLabel')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94AFC4]">
                {t('church.photoHint')}
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={photoProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="app-btn-secondary h-8 px-3 text-[11px]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {photoProcessing
                      ? t('common.loading')
                      : photoUrl
                        ? t('church.changePhoto')
                        : t('church.uploadPhoto')}
                  </span>
                </button>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-[11px] font-semibold text-red-600 dark:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{t('church.removePhoto')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('church.name')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('church.namePlaceholder')}
              className="app-input"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              {t('church.address')} *
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('church.addressPlaceholder')}
              className="app-textarea"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              <MapPin className="h-3.5 w-3.5 text-[#0082E6] dark:text-[#06B6D4]" />
              <span>{t('church.mapsLink')}</span>
            </label>
            <input
              type="url"
              value={mapsLink}
              onChange={(e) => setMapsLink(e.target.value)}
              placeholder={t('church.mapsLinkPlaceholder')}
              className="app-input"
            />
            {mapsLink.trim() && isValidMapsUrl(mapsLink) && (
              <a
                href={mapsLink.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0082E6] hover:underline dark:text-[#2DD4BF]"
              >
                <ExternalLink className="h-3 w-3" />
                {t('common.openMaps')}
              </a>
            )}
          </div>

          <div className="app-subcard p-3 sm:p-4">
            <h3 className="mb-2 text-xs font-semibold text-[#0082E6] dark:text-[#2DD4BF] sm:text-sm">
              {t('church.mainWorship')}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('church.worshipName')}
                </label>
                <input
                  type="text"
                  value={mainName}
                  onChange={(e) => setMainName(e.target.value)}
                  className="app-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                    {t('church.worshipDay')}
                  </label>
                  <select
                    value={mainDay}
                    onChange={(e) => setMainDay(e.target.value as DayOfWeek)}
                    className="app-input px-2"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {t(`days.${d}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                    {t('church.worshipTime')}
                  </label>
                  <input
                    type="time"
                    value={mainTime}
                    onChange={(e) => setMainTime(e.target.value)}
                    className="app-input px-2"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                {t('church.otherWorships')}
              </h3>
              <button
                type="button"
                onClick={addOtherWorship}
                className="app-btn-secondary h-7 px-2.5 text-[11px]"
              >
                <Plus className="h-3.5 w-3.5 text-[#06B6D4]" />
                {t('church.addOtherWorship').replace(/^\+\s*/, '')}
              </button>
            </div>

            {otherWorships.map((w, idx) => (
              <div
                key={w.id}
                className="app-subcard grid grid-cols-12 items-center gap-1.5 p-2.5 sm:gap-2"
              >
                <input
                  type="text"
                  value={w.name}
                  onChange={(e) => updateOtherWorship(idx, { name: e.target.value })}
                  placeholder={t('church.otherWorshipPlaceholder')}
                  className="app-input col-span-12 h-9 sm:col-span-5"
                />
                <select
                  value={w.day}
                  onChange={(e) =>
                    updateOtherWorship(idx, { day: e.target.value as DayOfWeek })
                  }
                  className="app-input col-span-5 h-9 px-2 sm:col-span-3"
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
                  className="app-input col-span-5 h-9 px-2 sm:col-span-3"
                />
                <button
                  type="button"
                  onClick={() => removeOtherWorship(idx)}
                  aria-label={t('church.remove')}
                  className="col-span-2 inline-flex h-9 items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="app-btn-secondary h-10 px-4 text-xs sm:text-sm"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="app-btn-primary h-10 px-5 text-xs sm:text-sm"
            >
              {saving ? t('common.loading') : t('church.saveChurch')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
