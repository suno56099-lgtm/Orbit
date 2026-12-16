import type { AppCategory, Language, NewAppInput, OrbitApp } from '../types/orbit';

export const ALLOWED_CATEGORIES: AppCategory[] = [
  'Productivity',
  'Developer',
  'Creativity',
  'Utilities',
  'Audio',
  'Design',
];

export const BLUEPRINT_LIMITS = {
  idMax: 64,
  nameMax: 80,
  subtitleMax: 140,
  descriptionMax: 2000,
  versionMax: 32,
  sizeMax: 32,
  urlMax: 2048,
  whatsNewMax: 1000,
  screenshotsMax: 6,
} as const;

export function slugifyAppId(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = cleaned || `app-${Date.now()}`;
  return base.slice(0, BLUEPRINT_LIMITS.idMax);
}

export function isValidAppId(id: string): boolean {
  return id.length >= 2 && id.length <= BLUEPRINT_LIMITS.idMax && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateAppInput(input: NewAppInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const primaryName = input.nameAr.trim() || input.name.trim();
  const primarySubtitle = input.subtitleAr.trim() || input.subtitle.trim();
  const primaryDescription = input.descriptionAr.trim() || input.description.trim();

  if (!primaryName || primaryName.length > BLUEPRINT_LIMITS.nameMax) {
    errors.push('اسم التطبيق مطلوب (1 إلى 80 حرفاً).');
  }
  if (!primarySubtitle || primarySubtitle.length > BLUEPRINT_LIMITS.subtitleMax) {
    errors.push('الوصف المختصر مطلوب (1 إلى 140 حرفاً).');
  }
  if (!primaryDescription || primaryDescription.length > BLUEPRINT_LIMITS.descriptionMax) {
    errors.push('وصف التطبيق مطلوب (1 إلى 2000 حرف).');
  }
  if (!ALLOWED_CATEGORIES.includes(input.category)) {
    errors.push('الفئة غير صالحة.');
  }
  if (!input.version.trim() || input.version.trim().length > BLUEPRINT_LIMITS.versionMax) {
    errors.push('رقم الإصدار مطلوب (1 إلى 32 حرفاً).');
  }
  if (input.size.trim().length > BLUEPRINT_LIMITS.sizeMax) {
    errors.push('حجم الحزمة يجب ألا يتجاوز 32 حرفاً.');
  }
  if (input.screenshots.length > BLUEPRINT_LIMITS.screenshotsMax) {
    errors.push('الحد الأقصى 6 لقطات شاشة.');
  }
  if (input.whatsNew.length > BLUEPRINT_LIMITS.whatsNewMax || input.whatsNewAr.length > BLUEPRINT_LIMITS.whatsNewMax) {
    errors.push('ملاحظات الإصدار يجب ألا تتجاوز 1000 حرف.');
  }
  if (
    input.iconUrl.length > BLUEPRINT_LIMITS.urlMax ||
    input.heroImageUrl.length > BLUEPRINT_LIMITS.urlMax ||
    input.downloadUrl.length > BLUEPRINT_LIMITS.urlMax
  ) {
    errors.push('الروابط يجب ألا تتجاوز 2048 حرفاً.');
  }
  if (input.downloadUrl.trim() && !isSafeUrl(input.downloadUrl)) {
    errors.push('رابط التنزيل غير صالح (يجب أن يبدأ بـ https أو http).');
  }

  return { valid: errors.length === 0, errors };
}

export interface FilterAppsOptions {
  category?: AppCategory | 'All';
  query?: string;
  onlyUpdates?: boolean;
}

export function filterApps(apps: OrbitApp[], options: FilterAppsOptions = {}): OrbitApp[] {
  const { category = 'All', query = '', onlyUpdates = false } = options;
  const q = query.trim().toLowerCase();

  return apps
    .filter((app) => app.published)
    .filter((app) => (category === 'All' ? true : app.category === category))
    .filter((app) => (onlyUpdates ? Boolean(app.whatsNewAr.trim() || app.whatsNew.trim() || app.isNew) : true))
    .filter((app) => {
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.nameAr.toLowerCase().includes(q) ||
        app.subtitle.toLowerCase().includes(q) ||
        app.subtitleAr.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.descriptionAr.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function groupAppsByCategory(apps: OrbitApp[]): Record<AppCategory, OrbitApp[]> {
  const grouped: Record<AppCategory, OrbitApp[]> = {
    Productivity: [],
    Developer: [],
    Creativity: [],
    Utilities: [],
    Audio: [],
    Design: [],
  };

  for (const app of apps) {
    if (grouped[app.category]) {
      grouped[app.category].push(app);
    }
  }
  return grouped;
}

export function formatDownloads(count: number, _lang: Language = 'ar'): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe >= 1_000_000) {
    const val = (safe / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${val}م`;
  }
  if (safe >= 1_000) {
    const val = (safe / 1_000).toFixed(1).replace(/\.0$/, '');
    return `${val} ألف`;
  }
  return safe.toLocaleString('ar-EG');
}

export function formatFileSizeBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return kb >= 100
      ? `${Math.round(kb)} KB`
      : `${kb.toFixed(1).replace(/\.0$/, '')} KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(1).replace(/\.0$/, '')} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2).replace(/\.?0+$/, '')} GB`;
}

export function formatArabicTodayDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return '';
  }
}

export function getShareUrl(appId: string, origin: string, pathname = '/'): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${cleanOrigin}${cleanPath}?app=${encodeURIComponent(appId)}`;
}

export function computeBlobTransform(
  activeFloatIndex: number,
  tabCount: number,
  _velocity: number,
  isRtl: boolean
): { offsetPercent: number; scaleX: number; scaleY: number } {
  const clampedCount = Math.max(1, tabCount);
  const slotWidthPercent = 100 / clampedCount;
  const visualIndex = isRtl ? clampedCount - 1 - activeFloatIndex : activeFloatIndex;
  const offsetPercent = visualIndex * slotWidthPercent;

  return {
    offsetPercent,
    scaleX: 1,
    scaleY: 1,
  };
}

export function pointerXToTabPosition(
  relativeX: number,
  trackWidth: number,
  tabCount: number,
  isRtl: boolean,
  allowOverscroll = true
): number {
  const safeCount = Math.max(1, tabCount);
  const safeWidth = Math.max(1, trackWidth);
  const maxIndex = safeCount - 1;

  // Map pointer X directly onto centered slot coordinates
  const rawVisual = (relativeX / safeWidth) * safeCount - 0.5;

  let clampedVisual: number;
  if (!allowOverscroll) {
    clampedVisual = Math.max(0, Math.min(maxIndex, rawVisual));
  } else if (rawVisual < 0) {
    clampedVisual = Math.max(-0.14, rawVisual * 0.35);
  } else if (rawVisual > maxIndex) {
    clampedVisual = maxIndex + Math.min(0.14, (rawVisual - maxIndex) * 0.35);
  } else {
    clampedVisual = rawVisual;
  }

  return isRtl ? maxIndex - clampedVisual : clampedVisual;
}

export function resolveSnapTabIndex(
  floatIndex: number,
  velocity: number,
  tabCount: number
): number {
  const maxIndex = Math.max(0, tabCount - 1);
  const projected = floatIndex + velocity * 0.06;
  return Math.max(0, Math.min(maxIndex, Math.round(projected)));
}

export function mergeAppsCatalog(primaryApps: OrbitApp[], fallbackApps: OrbitApp[]): OrbitApp[] {
  const map = new Map<string, OrbitApp>();
  for (const app of fallbackApps) {
    map.set(app.id, app);
  }
  for (const app of primaryApps) {
    const existing = map.get(app.id);
    map.set(app.id, {
      ...existing,
      ...app,
      downloads: existing ? Math.max(existing.downloads, app.downloads) : app.downloads,
      versionHistory: app.versionHistory && app.versionHistory.length > 0 ? app.versionHistory : existing?.versionHistory,
    });
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}
