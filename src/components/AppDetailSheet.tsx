import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Download, Share2, X } from 'lucide-react';
import type { AppVersion, Language, OrbitApp } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import { fetchAppVersionHistory } from '../services/orbitService';
import { formatDownloads, getShareUrl } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';
import { ScreenshotCard } from './ScreenshotCard';

interface AppDetailSheetProps {
  app: OrbitApp | null;
  isRemote: boolean;
  lang: Language;
  t: Translations;
  isDownloaded: boolean;
  isDownloading: boolean;
  onClose: () => void;
  onDownload: (app: OrbitApp) => void;
}

export const AppDetailSheet: React.FC<AppDetailSheetProps> = ({
  app,
  isRemote,
  lang,
  t,
  isDownloaded,
  isDownloading,
  onClose,
  onDownload,
}) => {
  const [versions, setVersions] = useState<AppVersion[]>([]);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!app) return;
    setCopied(false);
    setShowAllHistory(false);
    setVersions(app.versionHistory || []);

    let cancelled = false;
    fetchAppVersionHistory(app, isRemote)
      .then((loaded) => {
        if (!cancelled && loaded.length > 0) {
          setVersions(loaded);
        }
      })
      .catch(() => {});

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [app, isRemote, onClose]);

  if (!app) return null;

  const title = lang === 'ar' ? app.nameAr : app.name;
  const subtitle = lang === 'ar' ? app.subtitleAr : app.subtitle;
  const description = lang === 'ar' ? app.descriptionAr : app.description;
  const whatsNew = lang === 'ar' ? app.whatsNewAr || app.whatsNew : app.whatsNew;
  const hasPackage = Boolean(app.downloadUrl && !app.downloadUrl.startsWith('#'));

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const handleShare = async () => {
    const shareUrl = getShareUrl(app.id, window.location.origin, window.location.pathname);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${title} — أوربت`,
          text: subtitle,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        await navigator.clipboard?.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        // Ignore clipboard errors in restricted frames
      }
    }
  };

  const displayedVersions = showAllHistory ? versions : versions.slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-6 animate-backdrop-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-app-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] sm:max-h-[86dvh] rounded-t-[26px] sm:rounded-[28px] bg-[#1C1C1E] text-white shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
      >
        {/* Top Grab Handle & Close Button */}
        <div className="relative pt-3 pb-2.5 px-4 sm:px-5 bg-[#1C1C1E]/95 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="w-9" />
          <div className="w-10 h-1.5 rounded-full bg-white/20" aria-hidden="true" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full bg-white/[0.12] flex items-center justify-center hover:bg-white/20 active:scale-[0.94] transition-transform duration-150 transform-gpu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-7 space-y-5 sm:space-y-6">
          {/* App Header */}
          <div className="flex items-start gap-4 sm:gap-5">
            <AppIcon
              iconUrl={app.iconUrl}
              preset={app.iconPreset}
              name={title}
              size="xl"
            />
            <div className="min-w-0 flex-1 pt-0.5">
              <h2
                id="detail-app-title"
                className="text-xl sm:text-2xl font-extrabold tracking-tight text-balance"
              >
                {title}
              </h2>
              <p className="mt-1 text-sm text-[#98989D]">
                {subtitle}
              </p>

              <div className="mt-4 flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onDownload(app)}
                  disabled={isDownloading || !hasPackage}
                  className={`h-10 px-6 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-150 transform-gpu whitespace-nowrap ${
                    hasPackage
                      ? 'bg-[#0A84FF] hover:bg-[#007AFF] text-white active:scale-[0.95]'
                      : 'bg-white/[0.1] text-[#98989D] cursor-default'
                  }`}
                >
                  {!hasPackage ? (
                    <span>{t.noDownloadUrl}</span>
                  ) : isDownloading ? (
                    <span>{t.downloading}</span>
                  ) : isDownloaded ? (
                    <>
                      <Download className="w-4 h-4 stroke-[2.2]" />
                      <span>{t.reDownload}</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 stroke-[2.2]" />
                      <span>{app.isNew ? t.update : t.get}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={t.share}
                  className="h-10 px-4 rounded-full bg-[#2C2C2E] text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-white/[0.08] active:scale-[0.95] transition-transform duration-150 transform-gpu whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">{t.copiedLink}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-[#0A84FF]" />
                      <span>{t.share}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Borderless Tonal Metadata Strip */}
          <div className="grid grid-cols-4 gap-2 py-3.5 px-2 rounded-[20px] bg-[#2C2C2E]/60 text-center">
            <div>
              <p className="text-[11px] font-medium text-[#8E8E93]">{t.version}</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold tabular-nums"><bdi>v{app.version}</bdi></p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#8E8E93]">{t.size}</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold tabular-nums"><bdi>{app.size}</bdi></p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#8E8E93]">{t.downloads}</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold tabular-nums" data-testid="detail-downloads-count">
                <bdi>{formatDownloads(app.downloads, lang)}</bdi>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#8E8E93]">{t.category}</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold truncate px-1">{t.categories[app.category]}</p>
            </div>
          </div>

          {/* Screenshots Carousel */}
          {app.screenshots && app.screenshots.length > 0 && (
            <section aria-label={t.screenshots}>
              <h3 className="text-base font-bold tracking-tight mb-3">{t.screenshots}</h3>
              <div className="flex gap-3 sm:gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
                {app.screenshots.map((shot, idx) => (
                  <ScreenshotCard
                    key={`${app.id}-shot-${idx}`}
                    source={shot}
                    appName={title}
                    index={idx}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Description */}
          <section className="rounded-[22px] bg-[#2C2C2E]/70 p-4 sm:p-5">
            <h3 className="text-base font-bold tracking-tight mb-2">{t.aboutApp}</h3>
            <p className="text-sm leading-relaxed text-[#D1D1D6]">
              {description}
            </p>
          </section>

          {/* What's New & Version History */}
          <section className="rounded-[22px] bg-[#2C2C2E]/70 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold tracking-tight">{t.whatsNew}</h3>
              <span className="text-xs font-semibold text-[#38BDF8] tabular-nums">
                v{app.version} · {formatDate(app.updatedAt)}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#D1D1D6]">
              {whatsNew}
            </p>

            {versions.length > 0 && (
              <div className="pt-3">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-xs font-bold text-[#98989D]">
                    {t.versionHistory}
                  </h4>
                  {versions.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllHistory((v) => !v)}
                      className="text-xs font-semibold text-[#38BDF8] inline-flex items-center gap-1"
                    >
                      <span>{t.seeAll}</span>
                      {showAllHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {displayedVersions.map((ver) => (
                    <div
                      key={ver.id}
                      className="flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white tabular-nums">
                          v{ver.version} · {ver.size}
                        </p>
                        <p className="mt-0.5 text-[#A1A1AA] leading-relaxed">
                          {ver.notesAr || ver.notes}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#8E8E93] whitespace-nowrap shrink-0 tabular-nums">
                        {formatDate(ver.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
