import type { AppCategory, Language } from '../types/orbit';

export interface Translations {
  brand: string;
  today: string;
  apps: string;
  updates: string;
  search: string;
  featuredApp: string;
  editorsChoice: string;
  recentlyUpdated: string;
  topApps: string;
  seeAll: string;
  get: string;
  update: string;
  downloading: string;
  installed: string;
  open: string;
  reDownload: string;
  share: string;
  copiedLink: string;
  version: string;
  size: string;
  downloads: string;
  category: string;
  whatsNew: string;
  versionHistory: string;
  aboutApp: string;
  screenshots: string;
  allCategories: string;
  newBadge: string;
  searchPlaceholder: string;
  noResultsTitle: string;
  noResultsSubtitle: string;
  adminStudio: string;
  adminLockTitle: string;
  adminLockSubtitle: string;
  adminPasswordPlaceholder: string;
  unlockStudio: string;
  wrongPassword: string;
  signInGoogle: string;
  signOut: string;
  cloudSynced: string;
  localPreviewMode: string;
  manageApps: string;
  addNewApp: string;
  publishUpdate: string;
  editApp: string;
  saveChanges: string;
  publishApp: string;
  appNameEn: string;
  appNameAr: string;
  subtitleEn: string;
  subtitleAr: string;
  descEn: string;
  descAr: string;
  whatsNewEn: string;
  whatsNewAr: string;
  newVersionNumber: string;
  autoSizeDetecting: string;
  autoSizePending: string;
  autoSizeDetected: string;
  downloadPackageUrl: string;
  uploadIcon: string;
  uploadScreenshots: string;
  uploadPackage: string;
  featuredToggle: string;
  markAsNew: string;
  cancel: string;
  offlineBanner: string;
  installOrbit: string;
  installIosTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  close: string;
  emptyStoreTitle: string;
  emptyStoreSubtitle: string;
  emptyUpdatesTitle: string;
  deleteApp: string;
  noDownloadUrl: string;
  developerInfo: string;
  developerTitle: string;
  developerRole: string;
  developerBio: string;
  developerContactWhatsapp: string;
  publishedAppsCount: string;
  directSupport: string;
  availableNow: string;
  categories: Record<AppCategory, string>;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ar: {
    brand: 'أوربت',
    today: 'اليوم',
    apps: 'التطبيقات',
    updates: 'التحديثات',
    search: 'بحث',
    featuredApp: 'إصدار مميز',
    editorsChoice: 'تطبيق اليوم',
    recentlyUpdated: 'محدّثة مؤخراً',
    topApps: 'إصدارات مختارة',
    seeAll: 'عرض الكل',
    get: 'تنزيل',
    update: 'تحديث',
    downloading: 'جارٍ التنزيل...',
    installed: 'تم التنزيل',
    open: 'فتح',
    reDownload: 'تنزيل مجدداً',
    share: 'مشاركة',
    copiedLink: 'تم نسخ الرابط',
    version: 'الإصدار',
    size: 'الحجم',
    downloads: 'التنزيلات',
    category: 'الفئة',
    whatsNew: 'ما الجديد',
    versionHistory: 'سجل الإصدارات',
    aboutApp: 'حول التطبيق',
    screenshots: 'معاينة الواجهة',
    allCategories: 'الكل',
    newBadge: 'جديد',
    searchPlaceholder: 'ابحث في تطبيقات أوربت والأدوات...',
    noResultsTitle: 'لا توجد نتائج مطابقة',
    noResultsSubtitle: 'جرّب البحث بكلمة أخرى أو تصفح الفئات.',
    adminStudio: 'استوديو الناشر',
    adminLockTitle: 'دخول الإدارة',
    adminLockSubtitle: 'أدخل رمز المرور لإضافة التطبيقات ورفع الملفات ونشر التحديثات.',
    adminPasswordPlaceholder: 'رمز مرور الاستوديو',
    unlockStudio: 'فتح الاستوديو',
    wrongPassword: 'رمز المرور غير صحيح، حاول مرة أخرى.',
    signInGoogle: 'تسجيل الدخول عبر Google',
    signOut: 'تسجيل الخروج',
    cloudSynced: 'مزامنة Firestore السحابية نشطة',
    localPreviewMode: 'التخزين المحلي نشط',
    manageApps: 'إدارة وتحديث',
    addNewApp: 'تطبيق جديد',
    publishUpdate: 'نشر تحديث',
    editApp: 'تعديل البيانات',
    saveChanges: 'حفظ التغييرات',
    publishApp: 'نشر في أوربت',
    appNameEn: 'الاسم بالإنجليزية (اختياري)',
    appNameAr: 'اسم التطبيق',
    subtitleEn: 'الوصف المختصر بالإنجليزية (اختياري)',
    subtitleAr: 'الوصف المختصر',
    descEn: 'وصف التطبيق بالإنجليزية (اختياري)',
    descAr: 'وصف التطبيق',
    whatsNewEn: 'ملاحظات الإصدار',
    whatsNewAr: 'ملاحظات إضافية (اختياري)',
    newVersionNumber: 'رقم الإصدار',
    autoSizeDetecting: 'جارٍ التعرف على الحجم تلقائياً...',
    autoSizePending: 'يتعرّف الموقع على الحجم تلقائياً عند رفع الملف أو إدخال الرابط',
    autoSizeDetected: 'الحجم المكتشف تلقائياً',
    downloadPackageUrl: 'رابط التنزيل المباشر',
    uploadIcon: 'رفع الأيقونة',
    uploadScreenshots: 'رفع لقطات الشاشة',
    uploadPackage: 'رفع ملف التطبيق',
    featuredToggle: 'تثبيت في واجهة اليوم',
    markAsNew: 'تمييز كتحديث جديد',
    cancel: 'إلغاء',
    offlineBanner: 'وضع عدم الاتصال — يتم عرض النسخة المخزنة',
    installOrbit: 'تثبيت أوربت',
    installIosTitle: 'تثبيت أوربت على iOS',
    installIosStep1: '١. اضغط على زر المشاركة في متصفح سفاري.',
    installIosStep2: '٢. اختر الإضافة إلى الشاشة الرئيسية.',
    close: 'إغلاق',
    emptyStoreTitle: 'لا توجد تطبيقات منشورة بعد',
    emptyStoreSubtitle: 'ستظهر التطبيقات والإصدارات الجديدة هنا فور توفرها.',
    emptyUpdatesTitle: 'لا توجد تحديثات منشورة بعد',
    deleteApp: 'حذف التطبيق',
    noDownloadUrl: 'بدون رابط تنزيل',
    developerInfo: 'المطور',
    developerTitle: 'مطور أوربت',
    developerRole: 'مطور تطبيقات مستقل',
    developerBio: 'تصميم وتطوير تطبيقات الويب والموبايل بأداء سريع وتجربة عربية متكاملة، مع توفير التحديثات والملفات الرسمية مباشرة عبر متجر أوربت.',
    developerContactWhatsapp: 'تواصل عبر واتساب',
    publishedAppsCount: 'التطبيقات المنشورة',
    directSupport: 'التواصل المباشر',
    availableNow: 'متاح عبر واتساب',
    categories: {
      Productivity: 'الإنتاجية',
      Developer: 'المطورون',
      Creativity: 'الإبداع',
      Utilities: 'الأدوات',
      Audio: 'الصوتيات',
      Design: 'التصميم',
    },
  },
};
