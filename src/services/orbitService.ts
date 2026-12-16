import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { ADMIN_OWNER_EMAIL, auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import type { AppVersion, NewAppInput, OrbitApp } from '../types/orbit';
import {
  formatFileSizeBytes,
  mergeAppsCatalog,
  slugifyAppId,
  validateAppInput,
} from '../utils/storeLogic';

const CACHE_APPS_KEY = 'orbit_apps_cache_v2';
const LOCAL_OVERRIDES_KEY = 'orbit_local_overrides_v2';
const DOWNLOADED_IDS_KEY = 'orbit_downloaded_ids_v2';

function purgeLegacyFakeCache(): void {
  try {
    localStorage.removeItem('orbit_apps_cache_v1');
    localStorage.removeItem('orbit_local_overrides_v1');
    localStorage.removeItem('orbit_downloaded_ids_v1');
  } catch {
    // Ignore storage access errors
  }
}

function timestampToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function isSignedInAdmin(): boolean {
  const user = auth.currentUser;
  if (!user) return false;
  return (
    (user.email || '').toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase() &&
    user.emailVerified
  );
}

export function loadLocalCacheApps(): OrbitApp[] {
  try {
    const raw = localStorage.getItem(CACHE_APPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OrbitApp[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCacheApps(apps: OrbitApp[]): void {
  try {
    localStorage.setItem(CACHE_APPS_KEY, JSON.stringify(apps));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalOverrides(): OrbitApp[] {
  try {
    const raw = localStorage.getItem(LOCAL_OVERRIDES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OrbitApp[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalOverride(app: OrbitApp): void {
  try {
    const current = loadLocalOverrides();
    const filtered = current.filter((item) => item.id !== app.id);
    localStorage.setItem(LOCAL_OVERRIDES_KEY, JSON.stringify([app, ...filtered]));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadDownloadedIds(): string[] {
  try {
    const raw = localStorage.getItem(DOWNLOADED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markAppDownloadedLocally(appId: string): string[] {
  const existing = loadDownloadedIds();
  if (existing.includes(appId)) return existing;
  const next = [...existing, appId];
  try {
    localStorage.setItem(DOWNLOADED_IDS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

export async function fetchStoreApps(): Promise<{ apps: OrbitApp[]; remoteIds: Set<string>; fromCloud: boolean }> {
  purgeLegacyFakeCache();
  const cached = loadLocalCacheApps();
  const overrides = loadLocalOverrides();
  const baseline = mergeAppsCatalog(overrides, cached);
  const remoteIds = new Set<string>();

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { apps: baseline, remoteIds, fromCloud: false };
  }

  const path = 'apps';
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(30));
    const snapshot = await getDocs(q);

    const remoteApps: OrbitApp[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      remoteIds.add(docSnap.id);
      remoteApps.push({
        id: docSnap.id,
        name: String(data.name || ''),
        nameAr: String(data.nameAr || data.name || ''),
        subtitle: String(data.subtitle || ''),
        subtitleAr: String(data.subtitleAr || data.subtitle || ''),
        description: String(data.description || ''),
        descriptionAr: String(data.descriptionAr || data.description || ''),
        category: data.category || 'Utilities',
        version: String(data.version || '1.0.0'),
        size: String(data.size || '10 MB'),
        iconUrl: String(data.iconUrl || ''),
        iconPreset: String(data.iconPreset || 'orbit'),
        heroImageUrl: String(data.heroImageUrl || ''),
        screenshots: Array.isArray(data.screenshots) ? data.screenshots.map(String) : [],
        downloadUrl: String(data.downloadUrl || ''),
        downloads: typeof data.downloads === 'number' ? data.downloads : 0,
        featured: Boolean(data.featured),
        isNew: Boolean(data.isNew),
        published: Boolean(data.published),
        whatsNew: String(data.whatsNew || ''),
        whatsNewAr: String(data.whatsNewAr || ''),
        ownerId: String(data.ownerId || 'orbit-studio'),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      });
    });

    const merged = mergeAppsCatalog(overrides, remoteApps);
    saveLocalCacheApps(merged);
    return { apps: merged, remoteIds, fromCloud: true };
  } catch (error) {
    console.warn('Firestore catalog read fallback:', error);
    return { apps: baseline, remoteIds, fromCloud: false };
  }
}

export async function fetchAppVersionHistory(app: OrbitApp, isRemote = true): Promise<AppVersion[]> {
  const localHistory = app.versionHistory || [];
  if (!isRemote || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return localHistory;
  }

  const path = `apps/${app.id}/versions`;
  try {
    const q = query(collection(db, 'apps', app.id, 'versions'), orderBy('createdAt', 'desc'), limit(15));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return localHistory;
    }
    const cloudVersions: AppVersion[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      cloudVersions.push({
        id: docSnap.id,
        appId: String(data.appId || app.id),
        version: String(data.version || '1.0.0'),
        size: String(data.size || app.size),
        notes: String(data.notes || ''),
        notesAr: String(data.notesAr || ''),
        downloadUrl: String(data.downloadUrl || ''),
        ownerId: String(data.ownerId || app.ownerId),
        createdAt: timestampToIso(data.createdAt),
      });
    });
    return cloudVersions;
  } catch (error) {
    console.warn('Firestore version history fallback:', error);
    return localHistory;
  }
}

export async function incrementAppDownloads(app: OrbitApp, isRemote: boolean): Promise<number> {
  const nextCount = app.downloads + 1;
  const updatedApp: OrbitApp = { ...app, downloads: nextCount };
  saveLocalOverride(updatedApp);

  if (isRemote && (typeof navigator === 'undefined' || navigator.onLine)) {
    try {
      await updateDoc(doc(db, 'apps', app.id), {
        downloads: increment(1),
      });
    } catch (error) {
      console.warn('Firestore download counter fallback:', error);
    }
  }

  return nextCount;
}

export async function uploadMediaFile(
  file: File,
  folder: 'icons' | 'screenshots' | 'packages'
): Promise<{ url: string; storedInCloud: boolean }> {
  if (isSignedInAdmin()) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageRef = ref(storage, `orbit/${folder}/${Date.now()}-${safeName}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      return { url, storedInCloud: true };
    } catch {
      // Fallback gracefully if Storage bucket is not yet initialized or blocked in preview
    }
  }

  if (folder === 'packages') {
    const blobUrl = URL.createObjectURL(file);
    return { url: blobUrl, storedInCloud: false };
  }

  // Convert image to compact Data URL for instant local preview
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  return { url: dataUrl, storedInCloud: false };
}

export async function detectRemoteFileSize(rawUrl: string): Promise<string> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:')) {
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx === -1) return '';
    const meta = trimmed.slice(0, commaIdx);
    const body = trimmed.slice(commaIdx + 1);
    const bytes = meta.includes(';base64')
      ? Math.floor((body.replace(/=+$/, '').length * 3) / 4)
      : new TextEncoder().encode(decodeURIComponent(body)).length;
    return formatFileSizeBytes(bytes);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return '';
  }

  const target = parsed.toString();

  try {
    const headRes = await fetch(target, {
      method: 'HEAD',
      signal: AbortSignal.timeout(4500),
    });
    if (headRes.ok) {
      const len = Number(headRes.headers.get('content-length'));
      if (Number.isFinite(len) && len > 0) {
        return formatFileSizeBytes(len);
      }
    }
  } catch {
    // Ignore CORS / HEAD refusal and try Range probe below
  }

  try {
    const rangeRes = await fetch(target, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      signal: AbortSignal.timeout(4500),
    });
    if (rangeRes.ok || rangeRes.status === 206) {
      const contentRange = rangeRes.headers.get('content-range');
      if (contentRange) {
        const match = /\/(\d+)$/.exec(contentRange.trim());
        if (match) {
          const totalBytes = Number(match[1]);
          if (Number.isFinite(totalBytes) && totalBytes > 0) {
            return formatFileSizeBytes(totalBytes);
          }
        }
      }
      const len = Number(rangeRes.headers.get('content-length'));
      if (rangeRes.status === 200 && Number.isFinite(len) && len > 0) {
        return formatFileSizeBytes(len);
      }
    }
  } catch {
    // Remote host does not expose CORS headers
  }

  return '';
}

function clampUrlForFirestore(url: string): string {
  if (!url || url.startsWith('blob:') || url.length > 2048) return '';
  return url;
}

export async function saveAppEntry(
  input: NewAppInput,
  existingApp?: OrbitApp | null
): Promise<{ app: OrbitApp; syncedToCloud: boolean }> {
  const validation = validateAppInput(input);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }

  const nowIso = new Date().toISOString();
  const resolvedNameAr = input.nameAr.trim() || input.name.trim();
  const resolvedNameEn = input.name.trim() || resolvedNameAr;
  const resolvedSubtitleAr = input.subtitleAr.trim() || input.subtitle.trim();
  const resolvedSubtitleEn = input.subtitle.trim() || resolvedSubtitleAr;
  const resolvedDescAr = input.descriptionAr.trim() || input.description.trim();
  const resolvedDescEn = input.description.trim() || resolvedDescAr;
  const resolvedWhatsNewAr = input.whatsNewAr.trim() || input.whatsNew.trim() || 'الإصدار الأول.';
  const resolvedWhatsNewEn = input.whatsNew.trim() || resolvedWhatsNewAr;

  const appId = existingApp?.id || slugifyAppId(input.id || input.name || resolvedNameAr);
  const uid = auth.currentUser?.uid || 'orbit-studio';

  const resolvedSize = input.size.trim() || existingApp?.size || 'غير محدد';

  const initialVersion: AppVersion = {
    id: slugifyAppId(`v-${input.version}`),
    appId,
    version: input.version.trim(),
    size: resolvedSize,
    notes: resolvedWhatsNewEn,
    notesAr: resolvedWhatsNewAr,
    downloadUrl: input.downloadUrl.trim(),
    ownerId: uid,
    createdAt: nowIso,
  };

  const savedApp: OrbitApp = {
    id: appId,
    name: resolvedNameEn,
    nameAr: resolvedNameAr,
    subtitle: resolvedSubtitleEn,
    subtitleAr: resolvedSubtitleAr,
    description: resolvedDescEn,
    descriptionAr: resolvedDescAr,
    category: input.category,
    version: input.version.trim(),
    size: resolvedSize,
    iconUrl: input.iconUrl.trim(),
    iconPreset: input.iconPreset || 'orbit',
    heroImageUrl: input.heroImageUrl.trim(),
    screenshots: input.screenshots.slice(0, 6),
    downloadUrl: input.downloadUrl.trim(),
    downloads: existingApp?.downloads ?? 0,
    featured: input.featured,
    isNew: input.isNew,
    published: true,
    whatsNew: resolvedWhatsNewEn,
    whatsNewAr: resolvedWhatsNewAr,
    ownerId: existingApp?.ownerId || uid,
    createdAt: existingApp?.createdAt || nowIso,
    updatedAt: nowIso,
    versionHistory: existingApp?.versionHistory || [initialVersion],
  };

  saveLocalOverride(savedApp);

  if (!isSignedInAdmin()) {
    return { app: savedApp, syncedToCloud: false };
  }

  const path = `apps/${appId}`;
  try {
    const docRef = doc(db, 'apps', appId);
    const existingSnap = await getDoc(docRef);

    const cloudPayload = {
      id: appId,
      name: savedApp.name,
      nameAr: savedApp.nameAr,
      subtitle: savedApp.subtitle,
      subtitleAr: savedApp.subtitleAr,
      description: savedApp.description,
      descriptionAr: savedApp.descriptionAr,
      category: savedApp.category,
      version: savedApp.version,
      size: savedApp.size,
      iconUrl: clampUrlForFirestore(savedApp.iconUrl),
      iconPreset: savedApp.iconPreset,
      heroImageUrl: clampUrlForFirestore(savedApp.heroImageUrl),
      screenshots: savedApp.screenshots.map(clampUrlForFirestore).filter(Boolean).slice(0, 6),
      downloadUrl: clampUrlForFirestore(savedApp.downloadUrl),
      downloads: savedApp.downloads,
      featured: savedApp.featured,
      isNew: savedApp.isNew,
      published: true,
      whatsNew: savedApp.whatsNew,
      whatsNewAr: savedApp.whatsNewAr,
      ownerId: existingSnap.exists() ? String(existingSnap.data().ownerId || uid) : uid,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, cloudPayload);

    if (!existingSnap.exists()) {
      await setDoc(doc(db, 'apps', appId, 'versions', initialVersion.id), {
        id: initialVersion.id,
        appId,
        version: initialVersion.version,
        size: initialVersion.size,
        notes: initialVersion.notes,
        notesAr: initialVersion.notesAr,
        downloadUrl: clampUrlForFirestore(initialVersion.downloadUrl),
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }

    return { app: savedApp, syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, existingApp ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function publishNewAppVersion(
  app: OrbitApp,
  release: { version: string; size: string; notes: string; notesAr: string; downloadUrl: string }
): Promise<{ app: OrbitApp; syncedToCloud: boolean }> {
  const nowIso = new Date().toISOString();
  const uid = auth.currentUser?.uid || app.ownerId || 'orbit-studio';
  const versionId = slugifyAppId(`v-${release.version}-${Date.now().toString(36)}`);

  const newVersionRecord: AppVersion = {
    id: versionId,
    appId: app.id,
    version: release.version.trim(),
    size: release.size.trim() || app.size || 'غير محدد',
    notes: release.notes.trim(),
    notesAr: release.notesAr.trim() || release.notes.trim(),
    downloadUrl: release.downloadUrl.trim() || app.downloadUrl,
    ownerId: uid,
    createdAt: nowIso,
  };

  const updatedApp: OrbitApp = {
    ...app,
    version: newVersionRecord.version,
    size: newVersionRecord.size,
    whatsNew: newVersionRecord.notes,
    whatsNewAr: newVersionRecord.notesAr,
    downloadUrl: newVersionRecord.downloadUrl,
    isNew: true,
    updatedAt: nowIso,
    versionHistory: [newVersionRecord, ...(app.versionHistory || [])],
  };

  saveLocalOverride(updatedApp);

  if (!isSignedInAdmin()) {
    return { app: updatedApp, syncedToCloud: false };
  }

  const path = `apps/${app.id}`;
  try {
    const appRef = doc(db, 'apps', app.id);
    const appSnap = await getDoc(appRef);
    const batch = writeBatch(db);

    if (appSnap.exists()) {
      batch.update(appRef, {
        version: updatedApp.version,
        size: updatedApp.size,
        whatsNew: updatedApp.whatsNew,
        whatsNewAr: updatedApp.whatsNewAr,
        downloadUrl: clampUrlForFirestore(updatedApp.downloadUrl),
        isNew: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(appRef, {
        id: updatedApp.id,
        name: updatedApp.name,
        nameAr: updatedApp.nameAr,
        subtitle: updatedApp.subtitle,
        subtitleAr: updatedApp.subtitleAr,
        description: updatedApp.description,
        descriptionAr: updatedApp.descriptionAr,
        category: updatedApp.category,
        version: updatedApp.version,
        size: updatedApp.size,
        iconUrl: clampUrlForFirestore(updatedApp.iconUrl),
        iconPreset: updatedApp.iconPreset,
        heroImageUrl: clampUrlForFirestore(updatedApp.heroImageUrl),
        screenshots: updatedApp.screenshots.map(clampUrlForFirestore).filter(Boolean).slice(0, 6),
        downloadUrl: clampUrlForFirestore(updatedApp.downloadUrl),
        downloads: updatedApp.downloads,
        featured: updatedApp.featured,
        isNew: true,
        published: true,
        whatsNew: updatedApp.whatsNew,
        whatsNewAr: updatedApp.whatsNewAr,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'apps', app.id, 'versions', versionId), {
      id: versionId,
      appId: app.id,
      version: newVersionRecord.version,
      size: newVersionRecord.size,
      notes: newVersionRecord.notes,
      notesAr: newVersionRecord.notesAr,
      downloadUrl: clampUrlForFirestore(newVersionRecord.downloadUrl),
      ownerId: uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return { app: updatedApp, syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAppEntry(appId: string, isRemote: boolean): Promise<void> {
  try {
    const overrides = loadLocalOverrides().filter((item) => item.id !== appId);
    localStorage.setItem(LOCAL_OVERRIDES_KEY, JSON.stringify(overrides));
    const cached = loadLocalCacheApps().filter((item) => item.id !== appId);
    saveLocalCacheApps(cached);
  } catch {
    // Ignore storage quota issues
  }

  if (isRemote && isSignedInAdmin()) {
    const path = `apps/${appId}`;
    try {
      await deleteDoc(doc(db, 'apps', appId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}
