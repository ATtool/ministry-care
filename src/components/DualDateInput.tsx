import React, { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DualDateInputProps {
  value: string; // ISO YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  label?: string;
  id?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

function isoToDisplay(iso: string): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function formatDigitsToDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseDisplayToIso(display: string): { valid: boolean; iso: string } {
  const digits = display.replace(/\D/g, '');
  if (digits.length === 0) return { valid: true, iso: '' };
  if (digits.length < 8) return { valid: false, iso: '' };

  const dd = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const yyyy = Number(digits.slice(4, 8));

  if (yyyy < 1900 || yyyy > 2100 || mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return { valid: false, iso: '' };
  }

  const check = new Date(yyyy, mm - 1, dd);
  if (
    check.getFullYear() !== yyyy ||
    check.getMonth() !== mm - 1 ||
    check.getDate() !== dd
  ) {
    return { valid: false, iso: '' };
  }

  const iso = `${String(yyyy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  return { valid: true, iso };
}

export const DualDateInput: React.FC<DualDateInputProps> = ({
  value,
  onChange,
  label,
  id,
  placeholder = 'DD/MM/YYYY',
  required,
  disabled,
  className = '',
}) => {
  const { t } = useTranslation();
  const [display, setDisplay] = useState<string>(() => isoToDisplay(value));
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    const expected = isoToDisplay(value);
    if (value) {
      setDisplay(expected);
      setInvalid(false);
    } else if (display.replace(/\D/g, '').length === 8) {
      setDisplay('');
      setInvalid(false);
    } else if (value === '' && display === '') {
      setInvalid(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    // Handle smooth backspace over slash
    const prevDigits = display.replace(/\D/g, '');
    let rawDigits = nextVal.replace(/\D/g, '');
    if (
      nextVal.length < display.length &&
      display.endsWith('/') &&
      rawDigits === prevDigits
    ) {
      rawDigits = rawDigits.slice(0, -1);
    }

    const formatted = formatDigitsToDisplay(rawDigits);
    setDisplay(formatted);

    if (rawDigits.length === 0) {
      setInvalid(false);
      onChange('');
      return;
    }

    if (rawDigits.length === 8) {
      const parsed = parseDisplayToIso(formatted);
      if (parsed.valid) {
        setInvalid(false);
        onChange(parsed.iso);
      } else {
        setInvalid(true);
      }
    } else {
      setInvalid(false);
    }
  };

  const handleBlur = () => {
    const digits = display.replace(/\D/g, '');
    if (digits.length > 0 && digits.length < 8) {
      setInvalid(true);
    }
  };

  const handleNativeDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const iso = e.target.value;
    setDisplay(isoToDisplay(iso));
    setInvalid(false);
    onChange(iso);
  };

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#94A3B8]"
        >
          {label}
          {required ? ' *' : ''}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={display}
          onChange={handleTextChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          maxLength={10}
          className={`app-input pr-10 font-mono text-xs sm:text-sm ${
            invalid
              ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/30 dark:border-[#EF4444]'
              : ''
          }`}
        />
        <div
          className={`absolute inset-y-0 right-1 flex items-center ${
            disabled ? 'pointer-events-none opacity-40' : ''
          }`}
        >
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl text-[#0082E6] transition hover:bg-slate-200/70 dark:text-[#06B6D4] dark:hover:bg-white/10">
            <Calendar className="h-4 w-4" />
            <input
              type="date"
              value={value || ''}
              onChange={handleNativeDateChange}
              disabled={disabled}
              aria-label={label || t('common.pickDate')}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        </div>
      </div>
      {invalid && (
        <p className="mt-0.5 text-[10px] font-medium text-red-600 dark:text-[#F87171]">
          {t('common.invalidDate')}
        </p>
      )}
    </div>
  );
};
