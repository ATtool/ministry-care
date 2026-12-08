import React from 'react';

interface CrossLogoProps {
  className?: string;
}

/**
 * Christian cross mark used across the app (matching the app icon),
 * replacing the old sparkle/star logo.
 */
export const CrossLogo: React.FC<CrossLogoProps> = ({ className }) => (
  <svg
    viewBox="0 0 512 512"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M232 120h48v96h96v48h-96v128h-48V264h-96v-48h96z" />
  </svg>
);
