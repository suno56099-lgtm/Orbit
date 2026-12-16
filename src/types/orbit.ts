export type AppCategory =
  | 'Productivity'
  | 'Developer'
  | 'Creativity'
  | 'Utilities'
  | 'Audio'
  | 'Design';

export type NavTab = 'today' | 'apps' | 'updates' | 'search';

export type Language = 'ar';

export interface AppVersion {
  id: string;
  appId: string;
  version: string;
  size: string;
  notes: string;
  notesAr: string;
  downloadUrl: string;
  ownerId: string;
  createdAt: string; // ISO string in client state
}

export interface OrbitApp {
  id: string;
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  description: string;
  descriptionAr: string;
  category: AppCategory;
  version: string;
  size: string;
  iconUrl: string;
  iconPreset: string;
  heroImageUrl: string;
  screenshots: string[];
  downloadUrl: string;
  downloads: number;
  featured: boolean;
  isNew: boolean;
  published: boolean;
  whatsNew: string;
  whatsNewAr: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  versionHistory?: AppVersion[];
}

export interface NewAppInput {
  id?: string;
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  description: string;
  descriptionAr: string;
  category: AppCategory;
  version: string;
  size: string;
  iconUrl: string;
  iconPreset: string;
  heroImageUrl: string;
  screenshots: string[];
  downloadUrl: string;
  featured: boolean;
  isNew: boolean;
  whatsNew: string;
  whatsNewAr: string;
}
