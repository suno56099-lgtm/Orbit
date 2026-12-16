import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBlobTransform,
  filterApps,
  formatArabicTodayDate,
  formatDownloads,
  formatFileSizeBytes,
  getShareUrl,
  isSafeUrl,
  mergeAppsCatalog,
  pointerXToTabPosition,
  resolveSnapTabIndex,
  slugifyAppId,
  validateAppInput,
} from './storeLogic';
import type { OrbitApp } from '../types/orbit';

const sampleApps: OrbitApp[] = [
  {
    id: 'orbit-notes',
    name: 'Orbit Notes',
    nameAr: 'مدوّن أوربت',
    subtitle: 'Markdown workspace',
    subtitleAr: 'مساحة كتابة منظمة',
    description: 'Fast local-first notes',
    descriptionAr: 'ملاحظات سريعة',
    category: 'Productivity',
    version: '2.4.0',
    size: '24.8 MB',
    iconUrl: '',
    iconPreset: 'orbit',
    heroImageUrl: '',
    screenshots: [],
    downloadUrl: 'https://example.com/orbit-notes.dmg',
    downloads: 1840,
    featured: true,
    isNew: true,
    published: true,
    whatsNew: 'Added Arabic RTL canvas.',
    whatsNewAr: 'دعم كامل للغة العربية.',
    ownerId: 'owner-1',
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
  {
    id: 'pulse-eq',
    name: 'Pulse Audio',
    nameAr: 'نبض الصوت',
    subtitle: 'Spatial EQ',
    subtitleAr: 'معادل صوتي مكاني',
    description: 'Studio mastering suite',
    descriptionAr: 'استوديو صوتي متكامل',
    category: 'Audio',
    version: '1.9.2',
    size: '41.2 MB',
    iconUrl: '',
    iconPreset: 'orbit',
    heroImageUrl: '',
    screenshots: [],
    downloadUrl: 'https://example.com/pulse-eq.dmg',
    downloads: 920,
    featured: false,
    isNew: false,
    published: true,
    whatsNew: 'Low-latency spatializer.',
    whatsNewAr: 'محسن الصوت المكاني.',
    ownerId: 'owner-1',
    createdAt: '2026-09-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'secret-draft',
    name: 'Unpublished Draft',
    nameAr: 'مسودة',
    subtitle: 'Hidden',
    subtitleAr: 'مخفي',
    description: 'Internal test',
    descriptionAr: 'اختبار',
    category: 'Developer',
    version: '0.1.0',
    size: '4 MB',
    iconUrl: '',
    iconPreset: 'orbit',
    heroImageUrl: '',
    screenshots: [],
    downloadUrl: '',
    downloads: 0,
    featured: false,
    isNew: false,
    published: false,
    whatsNew: '',
    whatsNewAr: '',
    ownerId: 'owner-1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
];

test('filterApps excludes unpublished drafts and filters by query and category', () => {
  const all = filterApps(sampleApps);
  assert.equal(all.length, 2);

  const enMatch = filterApps(sampleApps, { query: 'orbit' });
  assert.equal(enMatch.length, 1);
  assert.equal(enMatch[0].id, 'orbit-notes');

  const arMatch = filterApps(sampleApps, { query: 'نبض' });
  assert.equal(arMatch.length, 1);
  assert.equal(arMatch[0].id, 'pulse-eq');

  const catMatch = filterApps(sampleApps, { category: 'Audio' });
  assert.equal(catMatch.length, 1);
  assert.equal(catMatch[0].id, 'pulse-eq');
});

test('validateAppInput supports Arabic-only apps and enforces blueprint boundaries', () => {
  const arabicOnly = validateAppInput({
    name: '',
    nameAr: 'طرفية أوربت',
    subtitle: '',
    subtitleAr: 'عميل SSH سريع',
    description: '',
    descriptionAr: 'عميل سريع ومريح.',
    category: 'Developer',
    version: '1.0.0',
    size: '12 MB',
    iconUrl: '',
    iconPreset: 'orbit',
    heroImageUrl: '',
    screenshots: [],
    downloadUrl: 'https://example.com/orbit.zip',
    featured: false,
    isNew: true,
    whatsNew: '',
    whatsNewAr: 'الإصدار الأول',
  });
  assert.equal(arabicOnly.valid, true);

  const bad = validateAppInput({
    name: '',
    nameAr: '',
    subtitle: '',
    subtitleAr: 'فرعي',
    description: '',
    descriptionAr: 'وصف',
    category: 'Developer',
    version: '1.0.0',
    size: '',
    iconUrl: '',
    iconPreset: 'orbit',
    heroImageUrl: '',
    screenshots: ['1', '2', '3', '4', '5', '6', '7'],
    downloadUrl: '',
    featured: false,
    isNew: true,
    whatsNew: '',
    whatsNewAr: '',
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 2);
});

test('computeBlobTransform keeps fixed scale (1,1) in LTR, RTL, and while moving', () => {
  const ltrRest = computeBlobTransform(1, 4, 0, false);
  assert.equal(ltrRest.offsetPercent, 25);
  assert.equal(ltrRest.scaleX, 1);
  assert.equal(ltrRest.scaleY, 1);

  const rtlRest = computeBlobTransform(1, 4, 0, true);
  assert.equal(rtlRest.offsetPercent, 50);

  const moving = computeBlobTransform(1.5, 4, 3.2, true);
  assert.equal(moving.scaleX, 1);
  assert.equal(moving.scaleY, 1);
});

test('pointerXToTabPosition maps pointer coordinates accurately in RTL and LTR', () => {
  assert.equal(pointerXToTabPosition(50, 400, 4, false, false), 0);
  assert.equal(pointerXToTabPosition(350, 400, 4, false, false), 3);

  assert.equal(pointerXToTabPosition(350, 400, 4, true, false), 0);
  assert.equal(pointerXToTabPosition(50, 400, 4, true, false), 3);
  assert.equal(pointerXToTabPosition(250, 400, 4, true, false), 1);

  const clampedRight = pointerXToTabPosition(460, 400, 4, false, false);
  assert.equal(clampedRight, 3);

  assert.equal(resolveSnapTabIndex(1.3, 4.0, 4), 2);
  assert.equal(resolveSnapTabIndex(1.6, 0, 4), 2);
});

test('formatDownloads, formatFileSizeBytes, slugifyAppId, getShareUrl, formatArabicTodayDate, and mergeAppsCatalog work cleanly', () => {
  assert.equal(formatDownloads(1840, 'ar'), '1.8 ألف');
  assert.equal(formatDownloads(1_500_000, 'ar'), '1.5م');
  assert.equal(formatFileSizeBytes(0), '');
  assert.equal(formatFileSizeBytes(512), '512 B');
  assert.equal(formatFileSizeBytes(45 * 1024), '45 KB');
  assert.equal(formatFileSizeBytes(14.5 * 1024 * 1024), '14.5 MB');
  assert.equal(formatFileSizeBytes(1.25 * 1024 * 1024 * 1024), '1.25 GB');
  assert.equal(isSafeUrl('https://orbit.app/file.zip'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(slugifyAppId('  Orbit Notes Pro! '), 'orbit-notes-pro');
  assert.equal(getShareUrl('orbit-notes', 'https://orbit.app/', '/'), 'https://orbit.app/?app=orbit-notes');
  assert.ok(formatArabicTodayDate(new Date('2026-12-16T12:00:00Z')).length > 4);

  const merged = mergeAppsCatalog(
    [{ ...sampleApps[0], downloads: 1900 }],
    [sampleApps[0], sampleApps[1]]
  );
  assert.equal(merged.length, 2);
  assert.equal(merged[0].downloads, 1900);
});
