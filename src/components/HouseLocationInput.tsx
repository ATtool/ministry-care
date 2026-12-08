import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { makeMemberMapsLink } from '../utils/helpers';

interface HouseLocationInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export const HouseLocationInput: React.FC<HouseLocationInputProps> = ({
  value,
  onChange,
  label,
}) => {
  const { t } = useTranslation();
  const { showToast } = useApp();
  const [locating, setLocating] = useState(false);
  const [gpsCaptured, setGpsCaptured] = useState(false);

  const validMapsUrl = makeMemberMapsLink(value);

  const handleGetCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast(t('location.gpsUnsupported'), 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        onChange(`https://www.google.com/maps?q=${lat},${lng}`);
        setGpsCaptured(true);
        setLocating(false);
        showToast(t('location.gpsCaptured'));
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast(t('location.gpsPermissionDenied'), 'error');
        } else if (err.code === err.TIMEOUT) {
          showToast(t('location.gpsTimeout'), 'error');
        } else {
          showToast(t('location.gpsError'), 'error');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
          <MapPin className="h-3.5 w-3.5 text-[#0082E6] dark:text-[#06B6D4]" />
          <span>{label || t('members.village')}</span>
        </label>
        {gpsCaptured && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/40 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-[#15803D]/30 dark:text-[#4ADE80]">
            <CheckCircle2 className="h-3 w-3 text-[#22C55E]" />
            <span>{t('location.gpsCaptured')}</span>
          </span>
        )}
      </div>

      {/* Action Buttons: Get Current Location / Pick on Map / Test Pin */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          disabled={locating}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-emerald-500/10 px-3 text-[11px] font-semibold text-emerald-700 transition active:scale-95 disabled:opacity-60 dark:bg-[#15803D]/25 dark:text-[#4ADE80] dark:hover:bg-[#15803D]/40"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Navigation className="h-3.5 w-3.5" />
          )}
          <span>
            {locating ? t('location.locating') : t('location.getCurrent')}
          </span>
        </button>

        <a
          href="https://www.google.com/maps"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#06B6D4]/35 bg-cyan-500/10 px-3 text-[11px] font-semibold text-[#0082E6] transition active:scale-95 dark:bg-[#06B6D4]/15 dark:text-[#2DD4BF] dark:hover:bg-[#06B6D4]/25"
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>{t('location.pickOnMap')}</span>
          <ExternalLink className="h-3 w-3 opacity-70" />
        </a>

        {validMapsUrl && (
          <a
            href={validMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#3B82F6]/35 bg-blue-500/10 px-3 text-[11px] font-semibold text-blue-700 transition active:scale-95 dark:bg-[#2563EB]/25 dark:text-[#60A5FA]"
          >
            <ExternalLink className="h-3 w-3" />
            <span>{t('location.testPin')}</span>
          </a>
        )}
      </div>

      {/* Manual Paste / Type Field */}
      <input
        type="text"
        value={value}
        onChange={(e) => {
          setGpsCaptured(false);
          onChange(e.target.value);
        }}
        placeholder={t('location.pastePlaceholder')}
        className="app-input"
      />
    </div>
  );
};
