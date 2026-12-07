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
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
        ? 'h-14 w-14 text-lg'
        : 'h-11 w-11 text-sm';

  return (
    <div
      className={`${color} ${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide shadow-sm`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};
