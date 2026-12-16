import React, { useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Edit3,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  Rocket,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ADMIN_OWNER_EMAIL, auth, googleProvider } from '../firebase';
import type { AppCategory, Language, NewAppInput, OrbitApp } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import {
  detectRemoteFileSize,
  isSignedInAdmin,
  publishNewAppVersion,
  saveAppEntry,
  uploadMediaFile,
} from '../services/orbitService';
import { ALLOWED_CATEGORIES, formatFileSizeBytes } from '../utils/storeLogic';
import { AppIcon } from './AppIcon';

interface AdminSheetProps {
  isOpen: boolean;
  apps: OrbitApp[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onAppSaved: (app: OrbitApp) => void;
  onDeleteApp: (appId: string) => Promise<void>;
}

type AdminTab = 'manage' | 'add' | 'release';

const DEFAULT_ADMIN_PASSCODE = 'orbit2026';

const EMPTY_FORM: NewAppInput = {
  name: '',
  nameAr: '',
  subtitle: '',
  subtitleAr: '',
  description: '',
  descriptionAr: '',
  category: 'Productivity',
  version: '',
  size: '',
  iconUrl: '',
  iconPreset: 'orbit',
  heroImageUrl: '',
  screenshots: [],
  downloadUrl: '',
  featured: false,
  isNew: true,
  whatsNew: '',
  whatsNewAr: '',
};

export const AdminSheet: React.FC<AdminSheetProps> = ({
  isOpen,
  apps,
  lang,
  t,
  onClose,
  onAppSaved,
  onDeleteApp,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('manage');
  const [editingApp, setEditingApp] = useState<OrbitApp | null>(null);
  const [form, setForm] = useState<NewAppInput>(EMPTY_FORM);

  const [selectedReleaseAppId, setSelectedReleaseAppId] = useState<string>(apps[0]?.id || '');
  const [releaseVersion, setReleaseVersion] = useState('');
  const [releaseSize, setReleaseSize] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [releaseDownloadUrl, setReleaseDownloadUrl] = useState('');

  const [detectingSize, setDetectingSize] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [, setAuthTick] = useState(0);

  const uploadedSizeUrlRef = useRef<string>('');

  // Auto-detect package size when user enters or pastes a remote download URL (Add/Edit tab)
  useEffect(() => {
    if (!isOpen || !unlocked || tab !== 'add') return;
    const url = form.downloadUrl.trim();
    if (!url || (!url.startsWith('https://') && !url.startsWith('http://'))) {
      return;
    }
    if (uploadedSizeUrlRef.current === url) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setDetectingSize(true);
      const detected = await detectRemoteFileSize(url);
      if (!cancelled) {
        if (detected) {
          setForm((prev) => ({ ...prev, size: detected }));
        }
        setDetectingSize(false);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.downloadUrl, isOpen, unlocked, tab]);

  // Auto-detect package size when user enters or pastes a remote download URL (Release tab)
  useEffect(() => {
    if (!isOpen || !unlocked || tab !== 'release') return;
    const url = releaseDownloadUrl.trim();
    if (!url || (!url.startsWith('https://') && !url.startsWith('http://'))) {
      return;
    }
    if (uploadedSizeUrlRef.current === url) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setDetectingSize(true);
      const detected = await detectRemoteFileSize(url);
      if (!cancelled) {
        if (detected) {
          setReleaseSize(detected);
        }
        setDetectingSize(false);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [releaseDownloadUrl, isOpen, unlocked, tab]);

  // Sync release form fields when switching selected app or opening release tab
  useEffect(() => {
    if (!isOpen || !unlocked || tab !== 'release' || apps.length === 0) return;
    const effectiveId = selectedReleaseAppId || apps[0].id;
    const matched = apps.find((a) => a.id === effectiveId) || apps[0];
    if (!matched) return;
    if (selectedReleaseAppId !== matched.id) {
      setSelectedReleaseAppId(matched.id);
    }
    uploadedSizeUrlRef.current = matched.downloadUrl;
    setReleaseSize(matched.size);
    setReleaseDownloadUrl(matched.downloadUrl);
  }, [isOpen, unlocked, tab, selectedReleaseAppId, apps]);

  const formatFirebaseAuthError = (err: unknown): string => {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const host = typeof window !== 'undefined' ? window.location.hostname : '';

    switch (code) {
      case 'auth/unauthorized-domain':
        return `النطاق الحالي (${host}) غير مصرّح له في Firebase. أضفه في Firebase Console ← Authentication ← Settings ← Authorized domains.`;
      case 'auth/popup-blocked':
        return 'المتصفح حجب نافذة تسجيل الدخول المنبثقة. اسمح بالنوافذ المنبثقة أو افتح الموقع في تبويب مستقل.';
      case 'auth/popup-closed-by-user':
        return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.';
      case 'auth/cancelled-popup-request':
        return 'تم إلغاء الطلب السابق، يرجى الانتظار والمحاولة مرة واحدة.';
      case 'auth/operation-not-allowed':
        return 'تسجيل الدخول عبر Google غير مفعّل في إعدادات Authentication داخل Firebase.';
      case 'auth/network-request-failed':
        return 'تعذّر الاتصال بخوادم Google. تحقق من اتصال الإنترنت وحاول مرة أخرى.';
      case 'auth/web-storage-unsupported':
        return 'المتصفح يمنع تخزين جلسة الدخول هنا. افتح الموقع مباشرة في متصفح Chrome أو Safari.';
      default:
        return err instanceof Error ? err.message : 'فشل تسجيل الدخول';
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      setAuthTick((v) => v + 1);
    });

    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          if ((res.user.email || '').toLowerCase() !== ADMIN_OWNER_EMAIL.toLowerCase()) {
            setErrorMessage(`تم تسجيل الدخول بحساب ${res.user.email}. الكتابة السحابية تتطلب حساب المالك ${ADMIN_OWNER_EMAIL}.`);
          } else {
            setStatusMessage(t.cloudSynced);
          }
          setAuthTick((v) => v + 1);
        }
      })
      .catch((err) => {
        setErrorMessage(formatFirebaseAuthError(err));
      });

    return () => unsubscribe();
  }, [t.cloudSynced]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cloudAdminActive = isSignedInAdmin();

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === DEFAULT_ADMIN_PASSCODE) {
      setUnlocked(true);
      setAuthError('');
      if (!selectedReleaseAppId && apps[0]) {
        setSelectedReleaseAppId(apps[0].id);
      } else if (apps.length === 0) {
        setTab('add');
      }
    } else {
      setAuthError(t.wrongPassword);
    }
  };

  const handleGoogleSignIn = async () => {
    if (authBusy) return;
    setErrorMessage('');
    setStatusMessage('');
    setAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAuthTick((v) => v + 1);
      const email = cred.user?.email || '';
      if (email.toLowerCase() !== ADMIN_OWNER_EMAIL.toLowerCase()) {
        setErrorMessage(`تم تسجيل الدخول بحساب ${email}. الكتابة السحابية تتطلب حساب المالك ${ADMIN_OWNER_EMAIL}.`);
      } else {
        setStatusMessage(t.cloudSynced);
      }
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;
      if (isTopLevelWindow && (code === 'auth/popup-blocked' || code === 'auth/web-storage-unsupported')) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setErrorMessage(formatFirebaseAuthError(redirectErr));
          return;
        }
      }
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    setAuthTick((v) => v + 1);
    setStatusMessage('');
  };

  const startEdit = (app: OrbitApp) => {
    setEditingApp(app);
    uploadedSizeUrlRef.current = app.downloadUrl;
    setForm({
      id: app.id,
      name: app.name,
      nameAr: app.nameAr,
      subtitle: app.subtitle,
      subtitleAr: app.subtitleAr,
      description: app.description,
      descriptionAr: app.descriptionAr,
      category: app.category,
      version: app.version,
      size: app.size,
      iconUrl: app.iconUrl,
      iconPreset: app.iconPreset,
      heroImageUrl: app.heroImageUrl,
      screenshots: app.screenshots,
      downloadUrl: app.downloadUrl,
      featured: app.featured,
      isNew: app.isNew,
      whatsNew: app.whatsNew,
      whatsNewAr: app.whatsNewAr,
    });
    setTab('add');
    setErrorMessage('');
    setStatusMessage('');
  };

  const startRelease = (app: OrbitApp) => {
    setSelectedReleaseAppId(app.id);
    uploadedSizeUrlRef.current = app.downloadUrl;
    setReleaseVersion('');
    setReleaseSize(app.size);
    setReleaseNotes('');
    setReleaseDownloadUrl(app.downloadUrl);
    setTab('release');
    setErrorMessage('');
    setStatusMessage('');
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'icon' | 'screenshots' | 'package' | 'releasePackage'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBusy(true);
    setErrorMessage('');
    try {
      if (target === 'icon') {
        const res = await uploadMediaFile(files[0], 'icons');
        setForm((prev) => ({ ...prev, iconUrl: res.url }));
      } else if (target === 'screenshots') {
        const uploadedUrls: string[] = [];
        for (const file of Array.from(files).slice(0, 6 - form.screenshots.length)) {
          const res = await uploadMediaFile(file, 'screenshots');
          uploadedUrls.push(res.url);
        }
        setForm((prev) => ({
          ...prev,
          screenshots: [...prev.screenshots, ...uploadedUrls].slice(0, 6),
        }));
      } else if (target === 'package') {
        const detectedSize = formatFileSizeBytes(files[0].size);
        const res = await uploadMediaFile(files[0], 'packages');
        uploadedSizeUrlRef.current = res.url;
        setForm((prev) => ({
          ...prev,
          downloadUrl: res.url,
          size: detectedSize || prev.size,
        }));
      } else if (target === 'releasePackage') {
        const detectedSize = formatFileSizeBytes(files[0].size);
        const res = await uploadMediaFile(files[0], 'packages');
        uploadedSizeUrlRef.current = res.url;
        setReleaseDownloadUrl(res.url);
        if (detectedSize) setReleaseSize(detectedSize);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'فشل رفع الملف');
    } finally {
      e.target.value = '';
      setBusy(false);
    }
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      let resolvedSize = form.size.trim();
      if (!resolvedSize && form.downloadUrl.trim()) {
        resolvedSize = await detectRemoteFileSize(form.downloadUrl.trim());
      }

      const normalizedForm: NewAppInput = {
        ...form,
        size: resolvedSize || editingApp?.size || 'غير محدد',
        name: form.name.trim() || form.nameAr.trim(),
        subtitle: form.subtitle.trim() || form.subtitleAr.trim(),
        description: form.description.trim() || form.descriptionAr.trim(),
        whatsNew: form.whatsNew.trim() || form.whatsNewAr.trim(),
        whatsNewAr: form.whatsNewAr.trim() || form.whatsNew.trim(),
      };
      const result = await saveAppEntry(normalizedForm, editingApp);
      onAppSaved(result.app);
      setSelectedReleaseAppId(result.app.id);
      setStatusMessage(
        result.syncedToCloud
          ? `تم حفظ ${result.app.nameAr || result.app.name} في السحابة بنجاح.`
          : `تم حفظ ${result.app.nameAr || result.app.name} محلياً.`
      );
      setEditingApp(null);
      setForm(EMPTY_FORM);
      setTab('manage');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذّر حفظ التطبيق');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetApp = apps.find((a) => a.id === (selectedReleaseAppId || apps[0]?.id));
    if (!targetApp) {
      setErrorMessage('اختر تطبيقاً أولاً.');
      return;
    }
    if (!releaseVersion.trim() || !releaseNotes.trim()) {
      setErrorMessage('رقم الإصدار وملاحظات التحديث مطلوبان.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const targetUrl = releaseDownloadUrl.trim() || targetApp.downloadUrl;
      let resolvedSize = releaseSize.trim();
      if (!resolvedSize && targetUrl) {
        resolvedSize = await detectRemoteFileSize(targetUrl);
      }

      const res = await publishNewAppVersion(targetApp, {
        version: releaseVersion,
        size: resolvedSize || targetApp.size || 'غير محدد',
        notes: releaseNotes,
        notesAr: releaseNotes,
        downloadUrl: targetUrl,
      });
      onAppSaved(res.app);
      setStatusMessage(
        res.syncedToCloud
          ? `تم نشر الإصدار v${res.app.version} لتطبيق ${res.app.nameAr || res.app.name} في السحابة.`
          : `تم نشر الإصدار v${res.app.version} لتطبيق ${res.app.nameAr || res.app.name}.`
      );
      setReleaseVersion('');
      setReleaseNotes('');
      setTab('manage');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذّر نشر التحديث');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (app: OrbitApp) => {
    setBusy(true);
    setErrorMessage('');
    try {
      await onDeleteApp(app.id);
      setStatusMessage(`تم حذف ${app.nameAr || app.name}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذّر حذف التطبيق');
    } finally {
      setBusy(false);
    }
  };

  const renderAutoSizeBanner = (detectedSize: string) => (
    <div
      data-testid="auto-size-indicator"
      className="h-10 px-3.5 rounded-xl bg-[#2C2C2E]/80 flex items-center justify-between gap-2 text-xs"
    >
      <span className="text-[#98989D] truncate">
        {detectingSize
          ? t.autoSizeDetecting
          : detectedSize
            ? t.autoSizeDetected
            : t.autoSizePending}
      </span>
      {detectingSize ? (
        <Loader2 className="w-3.5 h-3.5 text-[#38BDF8] animate-spin shrink-0" />
      ) : detectedSize ? (
        <span className="font-bold text-[#38BDF8] tabular-nums shrink-0">
          <bdi>{detectedSize}</bdi>
        </span>
      ) : null}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-6 animate-backdrop-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-studio-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] sm:max-h-[88dvh] rounded-t-[26px] sm:rounded-[28px] bg-[#1C1C1E] text-white shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#1C1C1E]/95 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-[#0A84FF]" />
            <h2 id="admin-studio-title" className="text-base font-bold tracking-tight">
              {t.adminStudio}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full bg-white/[0.12] flex items-center justify-center hover:bg-white/20 active:scale-[0.94] transition-transform duration-150 transform-gpu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
          {!unlocked ? (
            <form onSubmit={handleUnlock} className="max-w-sm mx-auto py-8 space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-[18px] bg-[#0A84FF]/20 flex items-center justify-center">
                <KeyRound className="w-6 h-6 text-[#0A84FF]" />
              </div>
              <div>
                <h3 className="text-xl font-bold tracking-tight">{t.adminLockTitle}</h3>
                <p className="mt-1.5 text-sm text-[#98989D]">
                  {t.adminLockSubtitle}
                </p>
              </div>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={t.adminPasswordPlaceholder}
                aria-label={t.adminPasswordPlaceholder}
                className="w-full h-12 px-4 rounded-2xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
              />
              {authError && (
                <p className="text-xs font-semibold text-red-400" role="alert">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#0A84FF] hover:bg-[#007AFF] text-white text-sm font-bold active:scale-[0.97] transition-transform duration-150 transform-gpu"
              >
                {t.unlockStudio}
              </button>
            </form>
          ) : (
            <>
              {/* Cloud Auth Status Bar */}
              <div className="rounded-[20px] bg-[#2C2C2E]/80 p-3.5 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 text-xs">
                  <Cloud className={`w-4 h-4 ${cloudAdminActive ? 'text-emerald-400' : 'text-[#8E8E93]'}`} />
                  <span className="font-semibold">
                    {cloudAdminActive ? t.cloudSynced : t.localPreviewMode}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {cloudAdminActive ? (
                    <button
                      type="button"
                      onClick={handleGoogleSignOut}
                      className="h-8 px-3 rounded-full bg-white/[0.1] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t.signOut}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={authBusy}
                      className="h-8 px-3.5 rounded-full bg-white text-[#1C1C1E] text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition whitespace-nowrap inline-flex items-center gap-1.5"
                    >
                      {authBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{t.signInGoogle}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Studio Sub-Navigation */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setEditingApp(null);
                    setTab('manage');
                  }}
                  className={`h-9 rounded-full text-xs font-semibold transition-colors ${
                    tab === 'manage'
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'text-[#98989D]'
                  }`}
                >
                  {t.manageApps}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingApp(null);
                    uploadedSizeUrlRef.current = '';
                    setForm(EMPTY_FORM);
                    setTab('add');
                  }}
                  className={`h-9 rounded-full text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 ${
                    tab === 'add'
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'text-[#98989D]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingApp ? t.editApp : t.addNewApp}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('release')}
                  className={`h-9 rounded-full text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 ${
                    tab === 'release'
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'text-[#98989D]'
                  }`}
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>{t.publishUpdate}</span>
                </button>
              </div>

              {statusMessage && (
                <div className="rounded-2xl bg-emerald-500/12 text-emerald-300 px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div role="alert" className="rounded-2xl bg-red-500/12 text-red-400 px-4 py-2.5 text-xs font-semibold">
                  {errorMessage}
                </div>
              )}

              {/* Tab 1: Manage Existing Apps */}
              {tab === 'manage' && (
                apps.length === 0 ? (
                  <div className="rounded-[22px] bg-[#2C2C2E]/70 p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-white">{t.emptyStoreTitle}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingApp(null);
                        uploadedSizeUrlRef.current = '';
                        setForm(EMPTY_FORM);
                        setTab('add');
                      }}
                      className="h-9 px-4 rounded-full bg-[#0A84FF] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.addNewApp}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {apps.map((app) => (
                      <div key={app.id} className="rounded-[20px] bg-[#2C2C2E]/75 p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AppIcon
                            iconUrl={app.iconUrl}
                            preset={app.iconPreset}
                            name={lang === 'ar' ? app.nameAr : app.name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">
                              {lang === 'ar' ? app.nameAr : app.name}
                            </p>
                            <p className="text-xs text-[#8E8E93] tabular-nums">
                              v{app.version} · {app.size}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startRelease(app)}
                            className="h-8 px-3 rounded-full bg-[#0A84FF]/20 text-[#38BDF8] text-xs font-semibold hover:bg-[#0A84FF]/30 transition whitespace-nowrap"
                          >
                            {t.publishUpdate}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(app)}
                            aria-label={`${t.editApp} ${app.nameAr || app.name}`}
                            className="w-8 h-8 rounded-full bg-white/[0.1] flex items-center justify-center hover:bg-white/20 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(app)}
                            disabled={busy}
                            aria-label={`${t.deleteApp} ${app.nameAr || app.name}`}
                            className="w-8 h-8 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center hover:bg-red-500/25 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {/* Tab 2: Add / Edit App (Automatic Size Detection) */}
              {tab === 'add' && (
                <form onSubmit={handleSaveApp} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.appNameAr}</label>
                      <input
                        required
                        dir="rtl"
                        maxLength={80}
                        value={form.nameAr}
                        onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                        placeholder="مثال: استوديو المهام"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.appNameEn}</label>
                      <input
                        dir="ltr"
                        maxLength={80}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Orbit Tasks"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.subtitleAr}</label>
                    <input
                      required
                      dir="rtl"
                      maxLength={140}
                      value={form.subtitleAr}
                      onChange={(e) => setForm({ ...form, subtitleAr: e.target.value })}
                      placeholder="وصف مختصر من سطر واحد"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.category}</label>
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value as AppCategory })}
                        className="w-full h-10 px-3 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      >
                        {ALLOWED_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {t.categories[c]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.newVersionNumber}</label>
                      <input
                        required
                        dir="ltr"
                        maxLength={32}
                        value={form.version}
                        onChange={(e) => setForm({ ...form, version: e.target.value })}
                        placeholder="1.0.0"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.descAr}</label>
                    <textarea
                      required
                      dir="rtl"
                      rows={3}
                      maxLength={2000}
                      value={form.descriptionAr}
                      onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                      placeholder="اشرح مزايا التطبيق وتفاصيله..."
                      className="w-full p-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.whatsNewEn}</label>
                    <input
                      dir="rtl"
                      maxLength={1000}
                      value={form.whatsNewAr}
                      onChange={(e) => setForm({ ...form, whatsNewAr: e.target.value })}
                      placeholder="الإصدار الأول"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.downloadPackageUrl}</label>
                    <input
                      dir="ltr"
                      value={form.downloadUrl}
                      onChange={(e) => {
                        uploadedSizeUrlRef.current = '';
                        setForm({ ...form, downloadUrl: e.target.value });
                      }}
                      placeholder="https://..."
                      className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                    />
                  </div>

                  {/* File Upload Triggers */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label
                      className={`h-10 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:bg-white/[0.06] ${
                        form.iconUrl
                          ? 'bg-emerald-500/18 text-emerald-300'
                          : 'bg-[#2C2C2E]'
                      }`}
                    >
                      {form.iconUrl ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-[#0A84FF]" />
                      )}
                      <span>{form.iconUrl ? 'تم إرفاق الأيقونة' : t.uploadIcon}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, 'icon')}
                        className="hidden"
                      />
                    </label>
                    <label
                      className={`h-10 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:bg-white/[0.06] ${
                        form.screenshots.length > 0
                          ? 'bg-emerald-500/18 text-emerald-300'
                          : 'bg-[#2C2C2E]'
                      }`}
                    >
                      {form.screenshots.length > 0 ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-[#0A84FF]" />
                      )}
                      <span>
                        {form.screenshots.length > 0
                          ? `لقطات (${form.screenshots.length}/6)`
                          : t.uploadScreenshots}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleFileUpload(e, 'screenshots')}
                        className="hidden"
                      />
                    </label>
                    <label
                      className={`h-10 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:bg-white/[0.06] ${
                        form.downloadUrl
                          ? 'bg-emerald-500/18 text-emerald-300'
                          : 'bg-[#2C2C2E]'
                      }`}
                    >
                      {form.downloadUrl ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-[#0A84FF]" />
                      )}
                      <span>{form.downloadUrl ? 'تم إرفاق الحزمة' : t.uploadPackage}</span>
                      <input
                        type="file"
                        onChange={(e) => handleFileUpload(e, 'package')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Automatic Size Status */}
                  {renderAutoSizeBanner(form.size)}

                  <div className="flex items-center gap-6 flex-wrap text-xs font-semibold">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                        className="rounded accent-[#0A84FF] w-4 h-4"
                      />
                      <span>{t.featuredToggle}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isNew}
                        onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                        className="rounded accent-[#0A84FF] w-4 h-4"
                      />
                      <span>{t.markAsNew}</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="flex-1 h-11 rounded-full bg-[#0A84FF] hover:bg-[#007AFF] text-white text-sm font-bold active:scale-[0.98] transition-transform duration-150 transform-gpu"
                    >
                      {editingApp ? t.saveChanges : t.publishApp}
                    </button>
                    {editingApp && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingApp(null);
                          setForm(EMPTY_FORM);
                          setTab('manage');
                        }}
                        className="h-11 px-5 rounded-full bg-white/[0.1] text-sm font-semibold"
                      >
                        {t.cancel}
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* Tab 3: Publish New Version (Automatic Size Detection) */}
              {tab === 'release' && (
                apps.length === 0 ? (
                  <div className="rounded-[22px] bg-[#2C2C2E]/70 p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-white">{t.emptyStoreTitle}</p>
                    <button
                      type="button"
                      onClick={() => setTab('add')}
                      className="h-9 px-4 rounded-full bg-[#0A84FF] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.addNewApp}</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePublishRelease} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.apps}</label>
                      <select
                        value={selectedReleaseAppId || apps[0]?.id || ''}
                        onChange={(e) => setSelectedReleaseAppId(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      >
                        {apps.map((app) => (
                          <option key={app.id} value={app.id}>
                            {lang === 'ar' ? app.nameAr : app.name} (v{app.version})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.newVersionNumber}</label>
                      <input
                        required
                        dir="ltr"
                        placeholder="1.1.0"
                        value={releaseVersion}
                        onChange={(e) => setReleaseVersion(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.whatsNewEn}</label>
                      <textarea
                        required
                        dir="rtl"
                        rows={3}
                        maxLength={1000}
                        value={releaseNotes}
                        onChange={(e) => setReleaseNotes(e.target.value)}
                        placeholder="تحسينات في الأداء وإصلاحات..."
                        className="w-full p-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">{t.downloadPackageUrl}</label>
                      <input
                        dir="ltr"
                        value={releaseDownloadUrl}
                        onChange={(e) => {
                          uploadedSizeUrlRef.current = '';
                          setReleaseDownloadUrl(e.target.value);
                        }}
                        placeholder="https://..."
                        className="w-full h-10 px-3.5 rounded-xl bg-[#2C2C2E] focus:bg-[#3A3A3C] transition-colors text-sm text-white focus:outline-none"
                      />
                    </div>

                    <label className="h-10 px-4 rounded-xl bg-[#2C2C2E] flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:bg-white/[0.06]">
                      <Upload className="w-3.5 h-3.5 text-[#0A84FF]" />
                      <span>{t.uploadPackage}</span>
                      <input
                        type="file"
                        onChange={(e) => handleFileUpload(e, 'releasePackage')}
                        className="hidden"
                      />
                    </label>

                    {renderAutoSizeBanner(releaseSize)}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-11 rounded-full bg-[#0A84FF] hover:bg-[#007AFF] text-white text-sm font-bold active:scale-[0.98] transition-transform duration-150 transform-gpu"
                    >
                      {t.publishUpdate}
                    </button>
                  </form>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
