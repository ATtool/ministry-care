import React from 'react';
import { getAvatarColor, getInitials } from '../utils/helpers';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Avatar: React.FC<AvatarProps> = ({ name, size = 'md' }) => {
  const color = getAvatarColor(name || 'Member');
  const initials = getInitials(name);
  const sizeClass =
    size === 'sm'
      ? 'h-7 w-7 text-[11px] sm:h-9 sm:w-9 sm:text-xs'
      : size === 'lg'
        ? 'h-11 w-11 text-base sm:h-14 sm:w-14 sm:text-lg'
        : 'h-9 w-9 text-xs sm:h-11 sm:w-11 sm:text-sm';

  return (
    <div
      className={`${color} ${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide shadow-sm`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};
