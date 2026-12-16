import React, { useState } from 'react';
import { Check, Download, Layers } from 'lucide-react';
import type { AppCategory, Language, OrbitApp } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import { ALLOWED_CATEGORIES, filterApps, formatDownloads, groupAppsByCategory } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';

interface AppsViewProps {
  apps: OrbitApp[];
  loading: boolean;
  lang: Language;
  t: Translations;
  downloadedIds: string[];
  downloadingId: string | null;
  onSelectApp: (app: OrbitApp) => void;
  onDownloadApp: (app: OrbitApp) => void;
}

export const AppsView: React.FC<AppsViewProps> = ({
  apps,
  loading,
  lang,
  t,
  downloadedIds,
  downloadingId,
  onSelectApp,
  onDownloadApp,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<AppCategory | 'All'>('All');

  const getTitle = (app: OrbitApp) => (lang === 'ar' ? app.nameAr : app.name);
  const getSubtitle = (app: OrbitApp) => (lang === 'ar' ? app.subtitleAr : app.subtitle);

  const publishedCount = apps.filter((a) => a.published).length;
  const visibleApps = filterApps(apps, { category: selectedCategory });
  const grouped = groupAppsByCategory(visibleApps);
  const categoriesToRender =
    selectedCategory === 'All'
      ? ALLOWED_CATEGORIES.filter((cat) => grouped[cat].length > 0)
      : [selectedCategory].filter((cat) => grouped[cat].length > 0);

  return (
    <div className="space-y-5 sm:space-y-7 animate-page-enter">
      <div className="pt-1 sm:pt-2">
        <h1 className="text-[28px] sm:text-4xl font-extrabold tracking-tight text-white">
          {t.apps}
        </h1>
      </div>

      {/* Category Filter Bar */}
      <div
        role="group"
        aria-label={t.category}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === 'All'}
          onClick={() => setSelectedCategory('All')}
          className={`h-9 sm:h-10 px-3.5 sm:px-4 rounded-full text-xs font-semibold transition-transform duration-150 transform-gpu whitespace-nowrap shrink-0 active:scale-[0.96] ${
            selectedCategory === 'All'
              ? 'bg-white text-[#1C1C1E] shadow-sm'
              : 'bg-[#1C1C1E] text-[#98989D] hover:text-white'
          }`}
        >
          {t.allCategories}
        </button>

        {ALLOWED_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={selectedCategory === category}
            onClick={() => setSelectedCategory(category)}
            className={`h-9 sm:h-10 px-3.5 sm:px-4 rounded-full text-xs font-semibold transition-transform duration-150 transform-gpu whitespace-nowrap shrink-0 active:scale-[0.96] ${
              selectedCategory === category
                ? 'bg-white text-[#1C1C1E] shadow-sm'
                : 'bg-[#1C1C1E] text-[#98989D] hover:text-white'
            }`}
          >
            {t.categories[category]}
          </button>
        ))}
      </div>

      {/* Loading / Empty / Grouped Grid */}
      {loading && apps.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="h-24 rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E]/75 animate-pulse" />
          ))}
        </div>
      ) : categoriesToRender.length === 0 ? (
        <div className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-8 sm:p-10 text-center space-y-3 shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
          <Layers className="w-8 h-8 mx-auto text-[#8E8E93]" />
          <h2 className="text-base font-bold text-white">
            {publishedCount === 0 ? t.emptyStoreTitle : t.noResultsTitle}
          </h2>
          <p className="text-sm text-[#98989D]">
            {publishedCount === 0 ? t.emptyStoreSubtitle : t.noResultsSubtitle}
          </p>
        </div>
      ) : (
        <div className="space-y-6 sm:space-y-8">
          {categoriesToRender.map((category) => (
            <section key={category} aria-labelledby={`cat-${category}`}>
              <div className="flex items-baseline justify-between mb-3 sm:mb-3.5">
                <h2
                  id={`cat-${category}`}
                  className="text-lg sm:text-xl font-bold tracking-tight text-white"
                >
                  {t.categories[category]}
                </h2>
                <span className="text-xs font-medium text-[#8E8E93] tabular-nums">
                  {grouped[category].length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {grouped[category].map((app) => {
                  const isDownloading = downloadingId === app.id;
                  const isDownloaded = downloadedIds.includes(app.id);
                  const hasPackage = Boolean(app.downloadUrl && !app.downloadUrl.startsWith('#'));

                  return (
                    <div
                      key={app.id}
                      className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-transform duration-150 ease-out transform-gpu hover:-translate-y-0.5 active:scale-[0.98]"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectApp(app)}
                        className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1 text-start"
                      >
                        <AppIcon
                          iconUrl={app.iconUrl}
                          preset={app.iconPreset}
                          name={getTitle(app)}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-bold text-white truncate">
                            {getTitle(app)}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#98989D] truncate">
                            {getSubtitle(app)}
                          </p>
                          <p className="mt-1 text-[11px] text-[#8E8E93] truncate tabular-nums">
                            <bdi>v{app.version}</bdi> · <bdi>{app.size}</bdi> · <bdi>{formatDownloads(app.downloads, lang)}</bdi>
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => (isDownloaded || !hasPackage ? onSelectApp(app) : onDownloadApp(app))}
                        disabled={isDownloading}
                        aria-label={`${isDownloaded || !hasPackage ? t.open : t.get} ${getTitle(app)}`}
                        className={`h-9 min-w-[74px] px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.94] transition-transform duration-150 transform-gpu whitespace-nowrap shrink-0 ${
                          isDownloaded
                            ? 'bg-white/[0.12] text-[#38BDF8]'
                            : 'bg-[#0A84FF]/22 text-[#38BDF8] hover:bg-[#0A84FF]/32'
                        }`}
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
                            <span>{t.get}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
