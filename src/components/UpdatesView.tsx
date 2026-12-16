import React from 'react';
import { ArrowDownCircle, Check, Download } from 'lucide-react';
import type { Language, OrbitApp } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import { filterApps } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';

interface UpdatesViewProps {
  apps: OrbitApp[];
  loading: boolean;
  lang: Language;
  t: Translations;
  downloadedIds: string[];
  downloadingId: string | null;
  onSelectApp: (app: OrbitApp) => void;
  onDownloadApp: (app: OrbitApp) => void;
}

export const UpdatesView: React.FC<UpdatesViewProps> = ({
  apps,
  loading,
  lang,
  t,
  downloadedIds,
  downloadingId,
  onSelectApp,
  onDownloadApp,
}) => {
  const updatedApps = filterApps(apps, { onlyUpdates: true });
  const getTitle = (app: OrbitApp) => (lang === 'ar' ? app.nameAr : app.name);
  const getNotes = (app: OrbitApp) => (lang === 'ar' ? app.whatsNewAr || app.whatsNew : app.whatsNew);

  const formatReleaseDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-5 sm:space-y-7 animate-page-enter">
      <div className="pt-1 sm:pt-2">
        <h1 className="text-[28px] sm:text-4xl font-extrabold tracking-tight text-white">
          {t.updates}
        </h1>
      </div>

      {loading && apps.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          {[0, 1].map((idx) => (
            <div key={idx} className="h-28 rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E]/75 animate-pulse" />
          ))}
        </div>
      ) : updatedApps.length === 0 ? (
        <div className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-8 sm:p-10 text-center space-y-3 shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
          <ArrowDownCircle className="w-8 h-8 mx-auto text-[#8E8E93]" />
          <h2 className="text-base font-bold text-white">{t.emptyUpdatesTitle}</h2>
          <p className="text-sm text-[#98989D]">{t.emptyStoreSubtitle}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          {updatedApps.map((app) => {
            const isDownloading = downloadingId === app.id;
            const isDownloaded = downloadedIds.includes(app.id);
            const hasPackage = Boolean(app.downloadUrl && !app.downloadUrl.startsWith('#'));

            return (
              <article
                key={app.id}
                className="rounded-[22px] sm:rounded-[24px] bg-[#1C1C1E] p-4 sm:p-5 transition-transform duration-150 ease-out transform-gpu active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-3 sm:gap-4">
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
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-white truncate">
                          {getTitle(app)}
                        </h2>
                        {app.isNew && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#0A84FF] text-white text-[11px] font-bold leading-none">
                            {t.newBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#8E8E93] tabular-nums">
                        <bdi>v{app.version}</bdi> · <bdi>{app.size}</bdi> · <bdi>{formatReleaseDate(app.updatedAt)}</bdi>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => (isDownloaded || !hasPackage ? onSelectApp(app) : onDownloadApp(app))}
                    disabled={isDownloading}
                    aria-label={`${isDownloaded || !hasPackage ? t.open : t.update} ${getTitle(app)}`}
                    className={`h-9 min-w-[82px] px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.94] transition-transform duration-150 transform-gpu whitespace-nowrap shrink-0 ${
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
                        <span>{t.update}</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectApp(app)}
                  className="mt-3.5 block w-full text-start text-sm leading-relaxed text-[#D1D1D6]"
                >
                  {getNotes(app)}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
