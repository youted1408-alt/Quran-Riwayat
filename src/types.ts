export type NarrationId = 'hafs' | 'warsh' | 'qaloon';

export type ReadingTheme = 'paper' | 'sepia' | 'night';

export type ViewTab = 'reader' | 'index' | 'search' | 'offline';

export interface AyahRecord {
  id: number;
  juz: number;
  surah: number;
  surahEn: string;
  surahAr: string;
  page: number;
  pageEnd: number;
  lineStart: number;
  lineEnd: number;
  ayah: number;
  text: string;
  plain: string;
}

export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string;
  revelationType: 'Meccan' | 'Medinan' | string;
  pages: Record<NarrationId, number>;
  ayahCounts: Record<NarrationId, number>;
  juz: number;
}

export interface JuzMeta {
  number: number;
  startSurah: number;
  startSurahAr: string;
  startSurahEn: string;
  startAyah: number;
  pages: Record<NarrationId, number>;
}

export interface Reciter {
  id: string;
  narration: NarrationId;
  nameEn: string;
  nameAr: string;
  origin: string;
  style: string;
  server: string;
  featured?: boolean;
}

export interface NarrationInfo {
  id: NarrationId;
  labelEn: string;
  labelAr: string;
  fullTitleEn: string;
  fullTitleAr: string;
  imamNote: string;
  fontClass: string;
  fontUrl: string;
  dataUrl: string;
  totalAyahs: number;
  totalPages: number;
  approxSizeLabel: string;
  hasBasmalaInFatihaVerse1: boolean;
}

export interface Bookmark {
  id: string;
  narration: NarrationId;
  page: number;
  surah: number;
  surahEn: string;
  surahAr: string;
  ayah?: number;
  snippet?: string;
  note?: string;
  createdAt: number;
}

export interface CachedAudioEntry {
  key: string;
  url: string;
  narration: NarrationId;
  reciterId: string;
  reciterNameEn: string;
  reciterNameAr: string;
  surah: number;
  surahEn: string;
  surahAr: string;
  sizeBytes: number;
  cachedAt: number;
}

export interface SearchHit {
  ayah: AyahRecord;
  matchType: 'text' | 'surah' | 'reference';
}

export interface NarrationStorageStatus {
  narration: NarrationId;
  cached: boolean;
  ayahCount: number;
  sizeBytes: number;
  updatedAt?: number;
}
