import { NarrationId, NarrationInfo, Reciter } from './types';

export const NARRATIONS: Record<NarrationId, NarrationInfo> = {
  hafs: {
    id: 'hafs',
    labelEn: 'Hafs',
    labelAr: 'حفص',
    fullTitleEn: "Hafs 'an 'Asim",
    fullTitleAr: 'رواية حفص عن عاصم',
    imamNote: 'Kufi counting · 6,236 verses',
    fontClass: 'font-mushaf-hafs',
    fontUrl: 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/font/hafs.18.woff2',
    dataUrl: 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/data/hafsData_v18.json',
    totalAyahs: 6236,
    totalPages: 604,
    approxSizeLabel: '3.6 MB',
    hasBasmalaInFatihaVerse1: true,
  },
  warsh: {
    id: 'warsh',
    labelEn: 'Warsh',
    labelAr: 'ورش',
    fullTitleEn: "Warsh 'an Nafi'",
    fullTitleAr: 'رواية ورش عن نافع',
    imamNote: 'Madani counting · 6,214 verses',
    fontClass: 'font-mushaf-warsh',
    fontUrl: 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/font/warsh.10.woff2',
    dataUrl: 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/data/warshData_v10.json',
    totalAyahs: 6214,
    totalPages: 604,
    approxSizeLabel: '2.8 MB',
    hasBasmalaInFatihaVerse1: false,
  },
  qaloon: {
    id: 'qaloon',
    labelEn: 'Qaloon',
    labelAr: 'قالون',
    fullTitleEn: "Qaloon 'an Nafi'",
    fullTitleAr: 'رواية قالون عن نافع',
    imamNote: 'Madani counting · 6,214 verses',
    fontClass: 'font-mushaf-qaloon',
    fontUrl: 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/qaloon/font/qaloon.10.woff2',
    dataUrl: 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/qaloon/data/QaloonData_v10.json',
    totalAyahs: 6214,
    totalPages: 604,
    approxSizeLabel: '2.8 MB',
    hasBasmalaInFatihaVerse1: false,
  },
};

export const NARRATION_ORDER: NarrationId[] = ['hafs', 'warsh', 'qaloon'];

export const RECITERS: Reciter[] = [
  // Hafs 'an 'Asim — renowned complete 114-surah reciters (verified HTTP 200 CORS)
  {
    id: 'hafs-husary',
    narration: 'hafs',
    nameEn: 'Mahmoud Khalil Al-Hussary',
    nameAr: 'محمود خليل الحصري',
    origin: 'Egypt',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/',
    featured: true,
  },
  {
    id: 'hafs-afasy',
    narration: 'hafs',
    nameEn: 'Mishary Rashid Al-Afasy',
    nameAr: 'مشاري راشد العفاسي',
    origin: 'Kuwait',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
  },
  {
    id: 'hafs-abdulbasit',
    narration: 'hafs',
    nameEn: 'Abdulbasit Abdulsamad',
    nameAr: 'عبدالباسط عبدالصمد',
    origin: 'Egypt',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/',
  },
  {
    id: 'hafs-minshawi',
    narration: 'hafs',
    nameEn: 'Mohammed Siddiq Al-Minshawi',
    nameAr: 'محمد صديق المنشاوي',
    origin: 'Egypt',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/',
  },
  {
    id: 'hafs-muaiqly',
    narration: 'hafs',
    nameEn: 'Maher Al-Muaiqly',
    nameAr: 'ماهر المعيقلي',
    origin: 'Saudi Arabia',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
  },
  {
    id: 'hafs-dosari',
    narration: 'hafs',
    nameEn: 'Yasser Al-Dosari',
    nameAr: 'ياسر الدوسري',
    origin: 'Saudi Arabia',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',
  },
  {
    id: 'hafs-ghamdi',
    narration: 'hafs',
    nameEn: 'Saad Al-Ghamdi',
    nameAr: 'سعد الغامدي',
    origin: 'Saudi Arabia',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/',
  },

  // Warsh 'an Nafi' — renowned complete 114-surah reciters
  {
    id: 'warsh-kazabri',
    narration: 'warsh',
    nameEn: 'Omar Al-Qazabri',
    nameAr: 'عمر القزابري',
    origin: 'Morocco',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/',
    featured: true,
  },
  {
    id: 'warsh-husary',
    narration: 'warsh',
    nameEn: 'Mahmoud Khalil Al-Hussary',
    nameAr: 'محمود خليل الحصري',
    origin: 'Egypt',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/',
  },
  {
    id: 'warsh-jazairi',
    narration: 'warsh',
    nameEn: 'Al-Qaria Yassen Al-Jazaery',
    nameAr: 'القارئ ياسين الجزائري',
    origin: 'Algeria',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/',
  },
  {
    id: 'warsh-kouchi',
    narration: 'warsh',
    nameEn: 'Aloyoon Al-Koshi',
    nameAr: 'العيون الكوشي',
    origin: 'Morocco',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/',
  },
  {
    id: 'warsh-dosari',
    narration: 'warsh',
    nameEn: 'Ibrahim Al-Dosari',
    nameAr: 'إبراهيم الدوسري',
    origin: 'Saudi Arabia',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/',
  },
  {
    id: 'warsh-abdulbasit',
    narration: 'warsh',
    nameEn: 'Abdulbasit Abdulsamad',
    nameAr: 'عبدالباسط عبدالصمد',
    origin: 'Egypt',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/',
  },

  // Qaloon 'an Nafi' — renowned complete 114-surah reciters
  {
    id: 'qaloon-husary',
    narration: 'qaloon',
    nameEn: 'Mahmoud Khalil Al-Hussary',
    nameAr: 'محمود خليل الحصري',
    origin: 'Egypt',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/',
    featured: true,
  },
  {
    id: 'qaloon-hudhaifi',
    narration: 'qaloon',
    nameEn: 'Ali Al-Hudhaifi',
    nameAr: 'علي بن عبدالرحمن الحذيفي',
    origin: 'Saudi Arabia (Al-Madinah)',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r2/',
  },
  {
    id: 'qaloon-dokali',
    narration: 'qaloon',
    nameEn: 'Al-Dokali Mohammad Al-Alim',
    nameAr: 'الدوكالي محمد العالم',
    origin: 'Libya',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/dokali-alim/r1/',
  },
  {
    id: 'qaloon-tarabulsi',
    narration: 'qaloon',
    nameEn: 'Ahmad Al-Tarabulsi',
    nameAr: 'أحمد الطرابلسي',
    origin: 'Libya',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r1/',
  },
  {
    id: 'qaloon-daawob',
    narration: 'qaloon',
    nameEn: 'Tareq Abdulghani Daawob',
    nameAr: 'طارق عبدالغني دعوب',
    origin: 'Libya',
    style: 'Murattal',
    server: 'https://cdn.mp3quran.net/audio/tareq-daawob/r1/',
  },
];

export const DEFAULT_RECITER_BY_NARRATION: Record<NarrationId, string> = {
  hafs: 'hafs-husary',
  warsh: 'warsh-kazabri',
  qaloon: 'qaloon-husary',
};

export const POPULAR_OFFLINE_SURAHS = [1, 18, 36, 55, 56, 67, 78, 112, 113, 114];

export const JUZ_NAMES_AR = [
  'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس',
  'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر',
  'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر',
  'التاسع عشر', 'العشرون', 'الحادي والعشرون', 'الثاني والعشرون', 'الثالث والعشرون', 'الرابع والعشرون',
  'الخامس والعشرون', 'السادس والعشرون', 'السابع والعشرون', 'الثامن والعشرون', 'التاسع والعشرون', 'الثلاثون',
];

export function buildSurahAudioUrl(reciter: Reciter, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  const base = reciter.server.endsWith('/') ? reciter.server : `${reciter.server}/`;
  return `${base}${padded}.mp3`;
}

export function getRecitersForNarration(narration: NarrationId): Reciter[] {
  return RECITERS.filter((r) => r.narration === narration);
}
