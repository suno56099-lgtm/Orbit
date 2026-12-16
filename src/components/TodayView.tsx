import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Sparkles } from 'lucide-react';
import type { Language, OrbitApp } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import { formatArabicTodayDate, formatDownloads } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';

interface TodayViewProps {
  apps: OrbitApp[];
  loading: boolean;
  lang: Language;
  t: Translations;
  downloadedIds: string[];
  downloadingId: string | null;
  onSelectApp: (app: OrbitApp) => void;
  onDownloadApp: (app: OrbitApp) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  apps,
  loading,
  lang,
  t,
  downloadedIds,
  downloadingId,
  onSelectApp,
  onDownloadApp,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  const todayLabel = useMemo(() => formatArabicTodayDate(), []);
  const publishedApps = apps.filter((a) => a.published);
  const featuredApp = publishedApps.find((a) => a.featured) || publishedApps[0];

  useEffect(() => {
    setHeroImgError(false);
  }, [featuredApp?.heroImageUrl]);
  const recentlyUpdated = publishedApps
    .filter((a) => a.id !== featuredApp?.id)
    .slice(0, 6);
  const essentialReleases = publishedApps
    .filter((a) => a.id !== featuredApp?.id)
    .slice(6, 12);

  const getTitle = (app: OrbitApp) => (lang === 'ar' ? app.nameAr : app.name);
  const getSubtitle = (app: OrbitApp) => (lang === 'ar' ? app.subtitleAr : app.subtitle);

  const renderGetButton = (app: OrbitApp, variant: 'light' | 'default' = 'default') => {
    const isDownloading = downloadingId === app.id;
    const isDownloaded = downloadedIds.includes(app.id);
    const hasPackage = Boolean(app.downloadUrl && !app.downloadUrl.startsWith('#'));

    const baseClasses =
      variant === 'light'
        ? 'bg-white/92 text-[#007AFF] hover:bg-white'
        : isDownloaded
        ? 'bg-white/[0.12] text-[#38BDF8]'
        : 'bg-[#0A84FF]/22 text-[#38BDF8] hover:bg-[#0A84FF]/32';

    return (
      <button
        type="button"
        onClick={() => (isDownloaded || !hasPackage ? onSelectApp(app) : onDownloadApp(app))}
        disabled={isDownloading}
        aria-label={`${isDownloaded || !hasPackage ? t.open : app.isNew ? t.update : t.get} ${getTitle(app)}`}
        className={`h-9 min-w-[68px] px-3.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.94] transition-transform duration-150 ease-out transform-gpu whitespace-nowrap shrink-0 ${baseClasses}`}
      >
        {isDownloading ? (
          <span>{t.downloading}</span>
        ) : isDownloaded ? (
          <>
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{t.open}</span>
          </>
        ) : !hasPackage ? (
          <span>{t.open}</span>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>{app.isNew ? t.update : t.get}</span>
          </>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      {/* Large iOS Title Header */}
      <div className="pt-1 sm:pt-2">
        <p className="text-xs font-semibold text-[#98989D]">
          {todayLabel}
        </p>
        <h1 className="mt-1 text-[28px] sm:text-4xl font-extrabold tracking-tight text-white">
          {t.today}
        </h1>
      </div>

      {loading && publishedApps.length === 0 ? (
        <div className="space-y-4">
          <div className="h-[250px] sm:h-[340px] lg:h-[380px] rounded-[26px] sm:rounded-[28px] bg-[#1C1C1E]/75 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E]/75 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : publishedApps.length === 0 ? (
        <section className="rounded-[26px] sm:rounded-[28px] bg-[#1C1C1E] p-8 sm:p-14 text-center space-y-4 shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
          <div className="w-14 h-14 mx-auto rounded-[18px] bg-[#0A84FF]/18 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[#38BDF8]" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {t.emptyStoreTitle}
            </h2>
            <p className="text-sm text-[#98989D] leading-relaxed">
              {t.emptyStoreSubtitle}
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* Featured Hero Card */}
          {featuredApp && (
            <section aria-label={t.featuredApp}>
              <div className="relative rounded-[26px] sm:rounded-[28px] overflow-hidden bg-slate-950 shadow-[0_22px_54px_rgba(0,0,0,0.65)] transition-transform duration-150 ease-out transform-gpu hover:scale-[1.005]">
                <div className="relative h-[250px] sm:h-[340px] lg:h-[380px] w-full">
                  {featuredApp.heroImageUrl && !heroImgError ? (
                    <img
                      src={featuredApp.heroImageUrl}
                      alt={getTitle(featuredApp)}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#0A84FF] via-[#1D4ED8] to-[#0F172A]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-black/15" />

                  <button
                    type="button"
                    onClick={() => onSelectApp(featuredApp)}
                    aria-label={`${getTitle(featuredApp)} — ${t.featuredApp}`}
                    className="absolute inset-x-0 top-0 bottom-20 p-5 sm:p-8 flex flex-col justify-between text-start"
                  >
                    <span className="text-xs font-semibold text-white/80 tracking-wide">
                      {t.editorsChoice}
                    </span>
                    <div className="max-w-xl">
                      <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white text-balance">
                        {getTitle(featuredApp)}
                      </h2>
                      <p className="mt-1 sm:mt-1.5 text-xs sm:text-base text-white/82 line-clamp-2">
                        {getSubtitle(featuredApp)}
                      </p>
                    </div>
                  </button>

                  <div className="absolute inset-x-0 bottom-0 px-4 sm:px-7 py-3.5 sm:py-4 bg-black/55 backdrop-blur-md flex items-center justify-between gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => onSelectApp(featuredApp)}
                      className="flex items-center gap-3 sm:gap-3.5 min-w-0 text-start group"
                    >
                      <AppIcon
                        iconUrl={featuredApp.iconUrl}
                        preset={featuredApp.iconPreset}
                        name={getTitle(featuredApp)}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate group-hover:underline">
                          {getTitle(featuredApp)}
                        </p>
                        <p className="text-xs text-white/75 truncate tabular-nums">
                          <bdi>{t.categories[featuredApp.category]}</bdi> · <bdi>v{featuredApp.version}</bdi> · <bdi>{formatDownloads(featuredApp.downloads, lang)}</bdi>
                        </p>
                      </div>
                    </button>
                    {renderGetButton(featuredApp, 'light')}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Recently Updated Grid */}
          {recentlyUpdated.length > 0 && (
            <section aria-labelledby="recently-updated-heading">
              <div className="flex items-baseline justify-between mb-3.5 sm:mb-4">
                <h2
                  id="recently-updated-heading"
                  className="text-lg sm:text-2xl font-bold tracking-tight text-white"
                >
                  {t.recentlyUpdated}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {recentlyUpdated.map((app) => (
                  <div
                    key={app.id}
                    className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-transform duration-150 ease-out transform-gpu hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectApp(app)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-start"
                    >
                      <AppIcon
                        iconUrl={app.iconUrl}
                        preset={app.iconPreset}
                        name={getTitle(app)}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-[15px] font-bold text-white truncate">
                            {getTitle(app)}
                          </h3>
                          {app.isNew && (
                            <span className="text-[10px] font-bold text-[#38BDF8] shrink-0">
                              {t.newBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#98989D] truncate">
                          {getSubtitle(app)}
                        </p>
                        <p className="mt-1 text-[11px] text-[#8E8E93] truncate tabular-nums">
                          <bdi>{t.categories[app.category]}</bdi> · <bdi>v{app.version}</bdi> · <bdi>{formatDownloads(app.downloads, lang)}</bdi>
                        </p>
                      </div>
                    </button>
                    {renderGetButton(app)}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Essential Releases */}
          {essentialReleases.length > 0 && (
            <section aria-labelledby="essential-releases-heading">
              <div className="flex items-baseline justify-between mb-3.5 sm:mb-4">
                <h2
                  id="essential-releases-heading"
                  className="text-lg sm:text-2xl font-bold tracking-tight text-white"
                >
                  {t.topApps}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {essentialReleases.map((app) => (
                  <div
                    key={app.id}
                    className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-transform duration-150 ease-out transform-gpu hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectApp(app)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-start"
                    >
                      <AppIcon
                        iconUrl={app.iconUrl}
                        preset={app.iconPreset}
                        name={getTitle(app)}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold text-white truncate">
                          {getTitle(app)}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#98989D] truncate">
                          {getSubtitle(app)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8E8E93] truncate tabular-nums">
                          <bdi>{t.categories[app.category]}</bdi> · <bdi>{app.size}</bdi> · <bdi>{formatDownloads(app.downloads, lang)}</bdi>
                        </p>
                      </div>
                    </button>
                    {renderGetButton(app)}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
