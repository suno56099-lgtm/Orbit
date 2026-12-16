import React, { useCallback, useEffect, useState } from 'react';
import { AdminSheet } from './components/AdminSheet';
import { AppDetailSheet } from './components/AppDetailSheet';
import { AppsView } from './components/AppsView';
import { DeveloperModal } from './components/DeveloperModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingNav } from './components/FloatingNav';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SearchView } from './components/SearchView';
import { TodayView } from './components/TodayView';
import { TopBar } from './components/TopBar';
import { UpdatesView } from './components/UpdatesView';
import { TRANSLATIONS } from './i18n/translations';
import {
  deleteAppEntry,
  fetchStoreApps,
  incrementAppDownloads,
  loadDownloadedIds,
  loadLocalCacheApps,
  loadLocalOverrides,
  markAppDownloadedLocally,
} from './services/orbitService';
import type { NavTab, OrbitApp } from './types/orbit';
import { isSafeUrl, mergeAppsCatalog } from './utils/storeLogic';

function triggerClientDownload(app: OrbitApp): boolean {
  const url = app.downloadUrl?.trim();
  if (!url || url.startsWith('#') || !isSafeUrl(url)) {
    return false;
  }

  const link = document.createElement('a');
  link.href = url;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  link.download = `${app.id}-v${app.version}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

export default function App() {
  const [apps, setApps] = useState<OrbitApp[]>(() =>
    mergeAppsCatalog(loadLocalOverrides(), loadLocalCacheApps())
  );
  const [loading, setLoading] = useState(true);
  const [remoteIds, setRemoteIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [developerOpen, setDeveloperOpen] = useState(false);
  const [downloadedIds, setDownloadedIds] = useState<string[]>(loadDownloadedIds);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const lang = 'ar' as const;
  const isRtl = true;
  const t = TRANSLATIONS.ar;

  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
    document.documentElement.classList.add('dark');
  }, []);

  const refreshStore = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchStoreApps();
      setApps(res.apps);
      setRemoteIds(res.remoteIds);

      const params = new URLSearchParams(window.location.search);
      const sharedId = params.get('app');
      if (sharedId) {
        const matched = res.apps.find((a) => a.id === sharedId);
        if (matched) {
          setSelectedAppId(matched.id);
        }
      }
    } catch (error) {
      console.warn('Store refresh fallback:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  const handleSelectTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectApp = useCallback((app: OrbitApp) => {
    setSelectedAppId(app.id);
  }, []);

  const handleDownloadApp = useCallback(
    async (app: OrbitApp) => {
      const hasPackage = triggerClientDownload(app);
      if (!hasPackage) {
        setSelectedAppId(app.id);
        return;
      }

      setDownloadingId(app.id);
      setTimeout(async () => {
        try {
          const nextCount = await incrementAppDownloads(app, remoteIds.has(app.id));
          setApps((prev) =>
            prev.map((item) => (item.id === app.id ? { ...item, downloads: nextCount } : item))
          );
          setDownloadedIds(markAppDownloadedLocally(app.id));
        } finally {
          setDownloadingId(null);
        }
      }, 280);
    },
    [remoteIds]
  );

  const handleAppSaved = useCallback((saved: OrbitApp) => {
    setApps((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      const next = exists
        ? prev.map((a) => (a.id === saved.id ? saved : a))
        : [saved, ...prev];
      return next.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    });
  }, []);

  const handleDeleteApp = useCallback(
    async (appId: string) => {
      await deleteAppEntry(appId, remoteIds.has(appId));
      setApps((prev) => prev.filter((item) => item.id !== appId));
      setSelectedAppId((prev) => (prev === appId ? null : prev));
    },
    [remoteIds]
  );

  const selectedApp = apps.find((a) => a.id === selectedAppId) || null;
  const newUpdatesCount = apps.filter((a) => a.published && a.isNew).length;

  return (
    <ErrorBoundary>
      <div className="min-h-dvh bg-black text-[#F5F5F7]">
        <TopBar
          t={t}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenDeveloper={() => setDeveloperOpen(true)}
        />

        <OfflineIndicator t={t} />

        <main className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-[calc(6.25rem+env(safe-area-inset-bottom))] sm:pb-28">
          {activeTab === 'today' && (
            <TodayView
              apps={apps}
              loading={loading}
              lang={lang}
              t={t}
              downloadedIds={downloadedIds}
              downloadingId={downloadingId}
              onSelectApp={handleSelectApp}
              onDownloadApp={handleDownloadApp}
            />
          )}

          {activeTab === 'apps' && (
            <AppsView
              apps={apps}
              loading={loading}
              lang={lang}
              t={t}
              downloadedIds={downloadedIds}
              downloadingId={downloadingId}
              onSelectApp={handleSelectApp}
              onDownloadApp={handleDownloadApp}
            />
          )}

          {activeTab === 'updates' && (
            <UpdatesView
              apps={apps}
              loading={loading}
              lang={lang}
              t={t}
              downloadedIds={downloadedIds}
              downloadingId={downloadingId}
              onSelectApp={handleSelectApp}
              onDownloadApp={handleDownloadApp}
            />
          )}

          {activeTab === 'search' && (
            <SearchView
              apps={apps}
              lang={lang}
              t={t}
              downloadedIds={downloadedIds}
              downloadingId={downloadingId}
              onSelectApp={handleSelectApp}
              onDownloadApp={handleDownloadApp}
            />
          )}
        </main>

        <FloatingNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          t={t}
          isRtl={isRtl}
          updatesCount={newUpdatesCount}
        />

        <AppDetailSheet
          app={selectedApp}
          isRemote={selectedApp ? remoteIds.has(selectedApp.id) : false}
          lang={lang}
          t={t}
          isDownloaded={selectedApp ? downloadedIds.includes(selectedApp.id) : false}
          isDownloading={selectedApp ? downloadingId === selectedApp.id : false}
          onClose={() => setSelectedAppId(null)}
          onDownload={handleDownloadApp}
        />

        <AdminSheet
          isOpen={adminOpen}
          apps={apps}
          lang={lang}
          t={t}
          onClose={() => setAdminOpen(false)}
          onAppSaved={handleAppSaved}
          onDeleteApp={handleDeleteApp}
        />

        <DeveloperModal
          isOpen={developerOpen}
          publishedAppsCount={apps.filter((a) => a.published).length}
          t={t}
          onClose={() => setDeveloperOpen(false)}
        />
      </div>
    </ErrorBoundary>
  );
}
