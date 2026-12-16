import React, { useEffect } from 'react';
import { Code2, Layers, ShieldCheck, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';

export const WHATSAPP_CHAT_URL = 'https://wa.me/201271203502';

export const WhatsAppGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.02c-.24.68-1.39 1.3-1.93 1.38-.51.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.38.79-.38h.57c.18 0 .43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.16 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.22.57.35.08.13.08.73-.16 1.41z" />
  </svg>
);

interface DeveloperModalProps {
  isOpen: boolean;
  publishedAppsCount: number;
  t: Translations;
  onClose: () => void;
}

export const DeveloperModal: React.FC<DeveloperModalProps> = ({
  isOpen,
  publishedAppsCount,
  t,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-6 animate-backdrop-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="developer-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm sm:max-w-md rounded-t-[26px] sm:rounded-[28px] bg-[#1C1C1E] text-white shadow-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5 animate-sheet-up"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[16px] sm:rounded-[18px] bg-gradient-to-br from-[#0A84FF] to-[#1E1B4B] flex items-center justify-center shadow-lg shrink-0">
              <Code2 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div>
              <h2 id="developer-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                {t.developerTitle}
              </h2>
              <p className="text-xs font-medium text-[#38BDF8]">
                {t.developerRole}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full bg-white/[0.1] flex items-center justify-center hover:bg-white/20 active:scale-[0.94] transition-transform duration-150 transform-gpu shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#D1D1D6]">
          {t.developerBio}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[18px] sm:rounded-[20px] bg-[#2C2C2E]/80 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#98989D]">
              <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{t.publishedAppsCount}</span>
            </div>
            <p className="mt-1 text-base font-extrabold text-white tabular-nums">
              {publishedAppsCount.toLocaleString('ar-EG')}
            </p>
          </div>

          <div className="rounded-[18px] sm:rounded-[20px] bg-[#2C2C2E]/80 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#98989D]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#25D366]" />
              <span>{t.directSupport}</span>
            </div>
            <p className="mt-1 text-xs font-bold text-[#25D366]">
              {t.availableNow}
            </p>
          </div>
        </div>

        <a
          href={WHATSAPP_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.developerContactWhatsapp}
          className="w-full h-11 rounded-full bg-[#25D366] hover:bg-[#22C35E] text-[#052E16] text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(37,211,102,0.28)] active:scale-[0.98] transition-transform duration-150 transform-gpu"
        >
          <WhatsAppGlyph className="w-4 h-4" />
          <span>{t.developerContactWhatsapp}</span>
        </a>
      </div>
    </div>
  );
};
