import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Camera,
  Database,
  Globe2,
  Languages,
  LogOut,
  Mail,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { SyncBadge } from '../components/SyncBadge';
import { deleteChurchCascade } from '../services/churches';
import {
  AUTO_TIME_ZONE,
  getInitials,
  getTimeZoneOptions,
} from '../utils/helpers';
import { compressImageToDataUrl } from '../utils/image';
import type { ChurchDataBundle } from '../types';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    profile,
    firebaseUser,
    signOut,
    bundles,
    showToast,
    timezone,
    timezonePreference,
    setTimezone,
    specialDaysWindow,
    setSpecialDaysWindow,
    updateProfileData,
  } = useApp();

  const timeZoneOptions = useMemo(() => getTimeZoneOptions(), []);

  const currentDisplayName =
    profile?.display_name ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    '';
  const currentPhotoUrl =
    profile?.photo_url !== undefined
      ? profile.photo_url
      : firebaseUser?.photoURL || '';
  const googlePhotoUrl =
    firebaseUser?.photoURL || profile?.google_photo_url || '';

  const [displayNameInput, setDisplayNameInput] = useState(currentDisplayName);
  const [photoInput, setPhotoInput] = useState(currentPhotoUrl);
  const [photoError, setPhotoError] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDisplayNameInput(currentDisplayName);
  }, [currentDisplayName]);

  useEffect(() => {
    setPhotoInput(currentPhotoUrl);
    setPhotoError(false);
  }, [currentPhotoUrl]);

  const ownedBundles = bundles.filter((b) => b.myRole === 'Owner');
  const [deletingBundle, setDeletingBundle] = useState<ChurchDataBundle | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingBusy, setDeletingBusy] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayNameInput.trim()) return;
    setSavingProfile(true);
    try {
      await updateProfileData({
        display_name: displayNameInput.trim(),
        photo_url: photoInput,
      });
      showToast(t('settings.profileSaved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadProfilePhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file, 200, 120 * 1024);
      setPhotoInput(compressed);
      setPhotoError(false);
      await updateProfileData({ photo_url: compressed });
      showToast(t('settings.profileSaved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handleResetGooglePhoto = async () => {
    if (!googlePhotoUrl) return;
    setSavingProfile(true);
    try {
      setPhotoInput(googlePhotoUrl);
      setPhotoError(false);
      await updateProfileData({ photo_url: googlePhotoUrl });
      showToast(t('settings.profileSaved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingBundle) return;
    const church = deletingBundle.church;
    if (deleteConfirmText.trim() !== church.name.trim()) return;

    setDeletingBusy(true);
    try {
      await deleteChurchCascade(church.id);
      showToast(t('settings.churchDeleted'));
      setDeletingBundle(null);
      setDeleteConfirmText('');
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-3.5 lg:space-y-4">
      <h1 className="hidden text-lg font-bold text-[#0F1E2E] dark:text-[#F8FAFC] lg:block">
        {t('settings.title')}
      </h1>

      {/* Profile Settings Card */}
      <form onSubmit={handleSaveProfile} className="app-section space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
            {t('settings.profileTitle')}
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-[#94AFC4]">
            {firebaseUser?.email}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {photoInput && !photoError ? (
            <img
              src={photoInput}
              alt={displayNameInput || 'Profile'}
              onError={() => setPhotoError(true)}
              className="h-16 w-16 shrink-0 rounded-2xl border border-slate-300/70 object-cover shadow-sm dark:border-white/20"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-300/70 bg-gradient-to-br from-[#E2E8F0] to-[#CBD5E1] text-base font-bold text-[#0F1E2E] dark:border-white/20 dark:from-[#223A4E] dark:to-[#162A3A] dark:text-[#F8FAFC]">
              {getInitials(displayNameInput || 'P')}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadProfilePhoto}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={compressingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="app-btn-secondary h-8 px-3 text-xs"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>
                  {compressingPhoto
                    ? t('common.loading')
                    : t('settings.changePhoto')}
                </span>
              </button>

              {googlePhotoUrl && photoInput !== googlePhotoUrl && (
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={handleResetGooglePhoto}
                  className="app-btn-secondary h-8 px-3 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t('settings.resetGooglePhoto')}</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#94AFC4]">
              {t('settings.photoHint')}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94AFC4]">
              {t('settings.displayName')}
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              placeholder={t('settings.displayNamePlaceholder')}
              className="app-input"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile || !displayNameInput.trim()}
            className="app-btn-primary h-10 px-4 text-xs sm:text-sm"
          >
            <Save className="h-3.5 w-3.5" />
            <span>
              {savingProfile ? t('common.loading') : t('settings.saveProfile')}
            </span>
          </button>
        </div>
      </form>

      {/* Appearance & Language (2-Box-Per-Row on Desktop, Stacked Cleanly on Small Screens) */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {/* Appearance */}
        <div className="app-frost-card p-4">
          <h2 className="mb-2.5 text-xs font-semibold text-[#0F1E2E] sm:text-sm">
            {t('settings.appearance')}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
                theme === 'dark'
                  ? 'bg-[#0F1E2E] text-[#F8FAFC] shadow-sm'
                  : 'border border-[#0F1E2E]/15 bg-white/60 text-[#475569] hover:text-[#0F1E2E]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>{t('settings.darkMode')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition sm:h-10 sm:text-sm ${
                theme === 'light'
                  ? 'bg-[#0F1E2E] text-[#F8FAFC] shadow-sm'
                  : 'border border-[#0F1E2E]/15 bg-white/60 text-[#475569] hover:text-[#0F1E2E]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>{t('settings.dayMode')}</span>
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="app-section p-4">
          <div className="mb-2.5 flex items-center gap-2">
            <Languages className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
            <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
              {t('settings.language')}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`flex h-9 items-center justify-center rounded-full text-xs transition sm:h-10 sm:text-sm ${
                language === 'en' ? 'app-pill-active' : 'app-pill'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`flex h-9 items-center justify-center rounded-full text-xs transition sm:h-10 sm:text-sm ${
                language === 'ta' ? 'app-pill-active' : 'app-pill'
              }`}
            >
              தமிழ் (Tamil)
            </button>
          </div>
        </div>
      </div>

      {/* Time Zone */}
      <div className="app-section p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
          <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
            {t('settings.timeZone')}
          </h2>
        </div>
        <p className="mb-2 text-xs text-slate-500 dark:text-[#94AFC4]">
          {t('settings.timeZoneDesc')}
        </p>
        <select
          value={timezonePreference}
          onChange={(e) => {
            void setTimezone(e.target.value);
          }}
          className="app-input"
        >
          <option value={AUTO_TIME_ZONE}>
            {t('settings.timeZoneAuto', { zone: timezone })}
          </option>
          {timeZoneOptions.map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#94AFC4]">
          {t('settings.timeZoneCurrent', { zone: timezone })}
        </p>
      </div>

      {/* Home Screen */}
      <div className="app-section p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#D97706] dark:text-[#EAB308]" />
          <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
            {t('settings.homeScreen')}
          </h2>
        </div>
        <p className="mb-2 text-xs text-slate-500 dark:text-[#94AFC4]">
          {t('settings.specialDaysWindowDesc')}
        </p>
        <div className="grid grid-cols-6 gap-1.5">
          {[2, 3, 4, 5, 6, 7].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                void setSpecialDaysWindow(days);
              }}
              className={`flex h-9 items-center justify-center rounded-full text-xs transition ${
                specialDaysWindow === days ? 'app-pill-active' : 'app-pill'
              }`}
            >
              {t('settings.daysShort', { count: days })}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#94AFC4]">
          {t('settings.specialDaysWindowCurrent', { count: specialDaysWindow })}
        </p>
      </div>

      {/* Offline & Account */}
      <div className="app-section divide-y divide-slate-200/70 overflow-hidden dark:divide-[rgba(148,179,204,0.14)]">
        <div className="space-y-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
              {t('settings.offlineSync')}
            </h2>
            <SyncBadge />
          </div>
          <p className="text-xs text-slate-500 dark:text-[#94AFC4]">
            {t('settings.offlineDesc')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 p-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
            <div className="text-xs">
              <p className="font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
                {currentDisplayName}
              </p>
              <p className="text-slate-500 dark:text-[#94AFC4]">
                {firebaseUser?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('auth.signOut')}</span>
          </button>
        </div>
      </div>

      {/* Church Data Management */}
      <div className="app-section p-4">
        <div className="mb-1 flex items-center gap-2">
          <Database className="h-4 w-4 text-red-600 dark:text-[#EF4444]" />
          <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
            {t('settings.churchData')}
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-[#94AFC4]">
          {t('settings.churchDataDesc')}
        </p>

        {ownedBundles.length === 0 ? (
          <p className="app-subcard mt-3 border-dashed p-3 text-xs text-slate-500 dark:text-[#94AFC4]">
            {t('settings.noOwnedChurches')}
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {ownedBundles.map((b) => (
              <li
                key={b.church.id}
                className="app-subcard flex flex-wrap items-center justify-between gap-2 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
                    {b.church.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94AFC4]">
                    {t('settings.dataSummary', {
                      members: b.members.length,
                      sessions: b.sessions.length,
                      visits: b.visits.length,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeletingBundle(b);
                    setDeleteConfirmText('');
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-[11px] font-semibold text-red-600 hover:bg-red-500/20 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{t('settings.deleteChurchData')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Developer & Support Card */}
      <div className="app-section p-4">
        <h2 className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
          {t('settings.aboutCard')}
        </h2>
        <div className="mt-2 space-y-0.5 text-xs text-slate-600 dark:text-[#94AFC4] sm:text-sm">
          <p className="font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
            {t('app.name')} — Personal Mode
          </p>
          <p className="text-xs text-slate-500 dark:text-[#94AFC4]">
            {t('auth.developerCredit')}
          </p>
        </div>
        <a
          href="mailto:adventisttamiltool@gmail.com"
          className="app-btn-secondary mt-3 h-8 px-3 text-xs"
        >
          <Mail className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#7DD3FC]" />
          <span className="truncate">
            {t('settings.contactSupport')}: adventisttamiltool@gmail.com
          </span>
        </a>
      </div>

      {/* Delete Church & Saved Data Confirmation */}
      {deletingBundle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4">
          <div className="app-modal-panel max-w-md p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-red-600 dark:text-[#FCA5A5] sm:text-base">
                {t('settings.deleteDataTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDeletingBundle(null)}
                className="rounded-full p-1.5 text-slate-400 dark:text-[#94AFC4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-[#94AFC4] sm:text-sm">
              {t('settings.deleteDataDesc', { name: deletingBundle.church.name })}
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-[#94AFC4]">
              <li>
                • {t('settings.deleteDataMembers', { count: deletingBundle.members.length })}
              </li>
              <li>
                •{' '}
                {t('settings.deleteDataAttendance', {
                  count: deletingBundle.sessions.length,
                })}
              </li>
              <li>
                • {t('settings.deleteDataVisits', { count: deletingBundle.visits.length })}
              </li>
              <li>• {t('settings.deleteDataManagers')}</li>
            </ul>
            <form
              onSubmit={handleConfirmDelete}
              className="mt-3 space-y-3 sm:mt-4 sm:space-y-4"
            >
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-[#94AFC4]">
                  {t('settings.deleteDataConfirmHint', {
                    name: deletingBundle.church.name,
                  })}
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deletingBundle.church.name}
                  className="app-input"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingBundle(null)}
                  className="app-btn-secondary h-9 px-3.5 text-xs"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingBusy ||
                    deleteConfirmText.trim() !== deletingBundle.church.name.trim()
                  }
                  className="h-9 rounded-full bg-red-600 px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {deletingBusy ? t('common.loading') : t('church.deleteChurch')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
