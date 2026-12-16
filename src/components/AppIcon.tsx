import React, { useEffect, useState } from 'react';

interface AppIconProps {
  iconUrl?: string;
  preset?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppIconProps['size']>, string> = {
  sm: 'w-11 h-11 sm:w-12 sm:h-12 rounded-[13px]',
  md: 'w-13 h-13 sm:w-14 sm:h-14 rounded-[15px]',
  lg: 'w-15 h-15 sm:w-16 sm:h-16 rounded-[18px]',
  xl: 'w-20 h-20 sm:w-24 sm:h-24 rounded-[22px] sm:rounded-[24px]',
};

export const AppIcon: React.FC<AppIconProps> = ({
  iconUrl,
  preset = 'orbit',
  name,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [iconUrl]);

  const sizeClass = SIZE_CLASSES[size];

  if (iconUrl && !imgFailed) {
    return (
      <div
        className={`${sizeClass} relative shrink-0 overflow-hidden bg-[#1C1C1E] shadow-[0_6px_18px_rgba(0,0,0,0.35)] ${className}`}
      >
        <img
          src={iconUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const gradId = `orbit-icon-${preset}-${size}`;

  return (
    <div
      className={`${sizeClass} relative shrink-0 overflow-hidden shadow-[0_6px_18px_rgba(0,0,0,0.35)] ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 76 76" className="w-full h-full">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="76" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0A84FF" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="76" height="76" fill={`url(#${gradId})`} />
        <g fill="none" stroke="white" strokeWidth="3.6">
          <circle cx="38" cy="38" r="16" strokeOpacity="0.9" />
          <ellipse cx="38" cy="38" rx="24" ry="9" transform="rotate(-25 38 38)" strokeOpacity="0.6" />
          <circle cx="38" cy="38" r="4.5" fill="white" stroke="none" />
        </g>
      </svg>
    </div>
  );
};
