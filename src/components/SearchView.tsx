import React, { useState } from 'react';
import { Check, Download, Search, X } from 'lucide-react';
import type { AppCategory, Language, OrbitApp } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import { ALLOWED_CATEGORIES, filterApps, formatDownloads } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';

interface SearchViewProps {
  apps: OrbitApp[];
  lang: Language;
  t: Translations;
  downloadedIds: string[];
  downloadingId: string | null;
  onSelectApp: (app: OrbitApp) => void;
  onDownloadApp: (app: OrbitApp) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  apps,
  lang,
  t,
  downloadedIds,
  downloadingId,
  onSelectApp,
  onDownloadApp,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AppCategory | 'All'>('All');

  const publishedCount = apps.filter((a) => a.published).length;
  const results = filterApps(apps, { query, category: selectedCategory });
  const getTitle = (app: OrbitApp) => (lang === 'ar' ? app.nameAr : app.name);
  const getSubtitle = (app: OrbitApp) => (lang === 'ar' ? app.subtitleAr : app.subtitle);

  return (
    <div className="space-y-5 sm:space-y-6 animate-page-enter">
      <div className="pt-1 sm:pt-2">
        <h1 className="text-[28px] sm:text-4xl font-extrabold tracking-tight text-white">
          {t.search}
        </h1>
      </div>

      {/* Capsule Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8E8E93] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="w-full h-11 sm:h-12 ps-11 pe-11 rounded-full bg-[#1C1C1E] focus:bg-[#2C2C2E] text-sm text-white placeholder-[#8E8E93] transition-colors focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="مسح البحث"
            className="w-8 h-8 rounded-full bg-white/[0.12] flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Quick Category Shortcuts */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-transform duration-150 transform-gpu active:scale-[0.96] whitespace-nowrap shrink-0 ${
            selectedCategory === 'All'
              ? 'bg-[#0A84FF] text-white'
              : 'bg-[#1C1C1E] text-[#98989D] hover:text-white'
          }`}
        >
          {t.allCategories}
        </button>
        {ALLOWED_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-transform duration-150 transform-gpu active:scale-[0.96] whitespace-nowrap shrink-0 ${
              selectedCategory === category
                ? 'bg-[#0A84FF] text-white'
                : 'bg-[#1C1C1E] text-[#98989D] hover:text-white'
            }`}
          >
            {t.categories[category]}
          </button>
        ))}
      </div>

      {/* Results or Empty State */}
      {results.length === 0 ? (
        <div className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-8 sm:p-10 text-center shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
          <Search className="w-8 h-8 mx-auto text-[#8E8E93]" />
          <h2 className="mt-3 text-base font-bold text-white">
            {publishedCount === 0 ? t.emptyStoreTitle : t.noResultsTitle}
          </h2>
          <p className="mt-1 text-sm text-[#98989D]">
            {publishedCount === 0 ? t.emptyStoreSubtitle : t.noResultsSubtitle}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          {results.map((app) => {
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
                      <bdi>{t.categories[app.category]}</bdi> · <bdi>v{app.version}</bdi> · <bdi>{formatDownloads(app.downloads, lang)}</bdi>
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
      )}
    </div>
  );
};
