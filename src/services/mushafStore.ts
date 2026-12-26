import bootstrapPagesJson from '../data/bootstrapPages.json';
import metadataJson from '../data/metadata.json';
import { NARRATIONS } from '../constants';
import {
  AyahRecord,
  JuzMeta,
  NarrationId,
  NarrationStorageStatus,
  SearchHit,
  SurahMeta,
} from '../types';
import { normalizeArabicForSearch } from '../utils/arabic';

const DB_NAME = 'mushaf_al_madinah_db';
const DB_VERSION = 1;
const STORE_NARRATIONS = 'narrations';
const STORE_AUDIO_META = 'audio_meta';

interface StoredNarrationDoc {
  narration: NarrationId;
  ayahs: AyahRecord[];
  sizeBytes: number;
  updatedAt: number;
}

export const SURAHS: SurahMeta[] = metadataJson.surahs as SurahMeta[];
export const JUZS: JuzMeta[] = metadataJson.juzs as JuzMeta[];

const BOOTSTRAP_PAGES: Record<NarrationId, AyahRecord[]> = bootstrapPagesJson as Record<
  NarrationId,
  AyahRecord[]
>;

// In-memory cache for zero-latency page turns & search
const memoryAyahs: Partial<Record<NarrationId, AyahRecord[]>> = {};
const memorySearchIndex: Partial<Record<NarrationId, string[]>> = {};
const memoryPagesMap: Partial<Record<NarrationId, Map<number, AyahRecord[]>>> = {};
const inflightLoads: Partial<Record<NarrationId, Promise<AyahRecord[]>>> = {};

let dbPromise: Promise<IDBDatabase> | null = null;

export function openMushafDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NARRATIONS)) {
        db.createObjectStore(STORE_NARRATIONS, { keyPath: 'narration' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIO_META)) {
        db.createObjectStore(STORE_AUDIO_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function parsePageStart(raw: unknown): number {
  const s = String(raw ?? '1');
  const first = s.split('-')[0].trim();
  const n = parseInt(first, 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function parsePageEnd(raw: unknown): number {
  const s = String(raw ?? '1');
  const parts = s.split('-');
  const last = parts[parts.length - 1].trim();
  const n = parseInt(last, 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function normalizeRawRows(narration: NarrationId, rows: Record<string, unknown>[]): AyahRecord[] {
  return rows.map((r) => {
    const surah = Number(narration === 'hafs' ? r.sora : r.sura_no);
    const surahEn = String((narration === 'hafs' ? r.sora_name_en : r.sura_name_en) ?? '').trim();
    const surahAr = String((narration === 'hafs' ? r.sora_name_ar : r.sura_name_ar) ?? '').trim();
    const text = String(r.aya_text ?? '');
    const emlaey = narration === 'hafs' ? String(r.aya_text_emlaey ?? '') : '';
    return {
      id: Number(r.id),
      juz: Number(r.jozz),
      surah,
      surahEn,
      surahAr,
      page: parsePageStart(r.page),
      pageEnd: parsePageEnd(r.page),
      lineStart: Number(r.line_start),
      lineEnd: Number(r.line_end),
      ayah: Number(r.aya_no),
      text,
      plain: emlaey,
    };
  });
}

function indexNarrationInMemory(narration: NarrationId, ayahs: AyahRecord[]) {
  memoryAyahs[narration] = ayahs;
  const pagesMap = new Map<number, AyahRecord[]>();
  const searchIdx: string[] = new Array(ayahs.length);

  for (let i = 0; i < ayahs.length; i++) {
    const a = ayahs[i];
    const bucket = pagesMap.get(a.page);
    if (bucket) {
      bucket.push(a);
    } else {
      pagesMap.set(a.page, [a]);
    }
    searchIdx[i] = normalizeArabicForSearch(a.plain || a.text);
  }

  memoryPagesMap[narration] = pagesMap;
  memorySearchIndex[narration] = searchIdx;
}

export function getBootstrapPageAyahs(narration: NarrationId, page: number): AyahRecord[] {
  return (BOOTSTRAP_PAGES[narration] || []).filter((a) => a.page === page);
}

export function getCachedPageAyahs(narration: NarrationId, page: number): AyahRecord[] | null {
  const map = memoryPagesMap[narration];
  if (map) {
    return map.get(page) ?? [];
  }
  if (page === 1 || page === 2) {
    return getBootstrapPageAyahs(narration, page);
  }
  return null;
}

export function isNarrationLoadedInMemory(narration: NarrationId): boolean {
  return Boolean(memoryAyahs[narration]);
}

async function readNarrationFromDB(narration: NarrationId): Promise<StoredNarrationDoc | null> {
  try {
    const db = await openMushafDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NARRATIONS, 'readonly');
      const req = tx.objectStore(STORE_NARRATIONS).get(narration);
      req.onsuccess = () => resolve((req.result as StoredNarrationDoc) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeNarrationToDB(doc: StoredNarrationDoc): Promise<void> {
  try {
    const db = await openMushafDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NARRATIONS, 'readwrite');
      const req = tx.objectStore(STORE_NARRATIONS).put(doc);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Gracefully fall back to in-memory if storage quota is exceeded
  }
}

export async function deleteNarrationFromDB(narration: NarrationId): Promise<void> {
  delete memoryAyahs[narration];
  delete memoryPagesMap[narration];
  delete memorySearchIndex[narration];
  try {
    const db = await openMushafDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NARRATIONS, 'readwrite');
      const req = tx.objectStore(STORE_NARRATIONS).delete(narration);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

export async function getNarrationStatuses(): Promise<NarrationStorageStatus[]> {
  const narrations: NarrationId[] = ['hafs', 'warsh', 'qaloon'];
  const results: NarrationStorageStatus[] = [];

  for (const n of narrations) {
    const doc = await readNarrationFromDB(n);
    if (doc) {
      results.push({
        narration: n,
        cached: true,
        ayahCount: doc.ayahs.length,
        sizeBytes: doc.sizeBytes,
        updatedAt: doc.updatedAt,
      });
    } else {
      results.push({
        narration: n,
        cached: false,
        ayahCount: 0,
        sizeBytes: 0,
      });
    }
  }
  return results;
}

export async function ensureNarrationLoaded(
  narration: NarrationId,
  onProgress?: (pct: number) => void
): Promise<AyahRecord[]> {
  if (memoryAyahs[narration]) {
    onProgress?.(100);
    return memoryAyahs[narration]!;
  }

  if (inflightLoads[narration]) {
    return inflightLoads[narration]!;
  }

  const promise = (async () => {
    // 1. Check IndexedDB first for instant offline access
    const stored = await readNarrationFromDB(narration);
    if (stored && stored.ayahs.length > 6000) {
      indexNarrationInMemory(narration, stored.ayahs);
      onProgress?.(100);
      return stored.ayahs;
    }

    // 2. Fetch from official KFGQPC jsDelivr mirror with streaming progress
    const info = NARRATIONS[narration];
    onProgress?.(5);
    const res = await fetch(info.dataUrl);
    if (!res.ok) {
      throw new Error(`Failed to download ${info.labelEn} text (${res.status})`);
    }

    let rawText = '';
    const total = Number(res.headers.get('content-length') || 0);

    if (res.body) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.length;
          if (total > 0) {
            onProgress?.(Math.min(90, Math.round((received / total) * 85) + 5));
          } else {
            onProgress?.(Math.min(85, Math.round(received / 40000) + 10));
          }
        }
      }

      const merged = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }
      rawText = new TextDecoder('utf-8').decode(merged);
    } else {
      rawText = await res.text();
    }

    onProgress?.(92);
    const parsed = JSON.parse(rawText) as Record<string, unknown>[];
    const ayahs = normalizeRawRows(narration, parsed);
    const sizeBytes = new Blob([rawText]).size;

    indexNarrationInMemory(narration, ayahs);
    await writeNarrationToDB({
      narration,
      ayahs,
      sizeBytes,
      updatedAt: Date.now(),
    });

    // Also warm up the matching KFGQPC woff2 font in the Service Worker cache
    try {
      void fetch(info.fontUrl, { mode: 'cors' });
    } catch {
      // non-fatal
    }

    onProgress?.(100);
    return ayahs;
  })();

  inflightLoads[narration] = promise;
  try {
    return await promise;
  } finally {
    delete inflightLoads[narration];
  }
}

export function findSurahByNumber(number: number): SurahMeta | undefined {
  return SURAHS.find((s) => s.number === number);
}

export function getPageMeta(narration: NarrationId, page: number) {
  const ayahs = getCachedPageAyahs(narration, page);
  if (ayahs && ayahs.length > 0) {
    const first = ayahs[0];
    const uniqueSurahs = Array.from(new Set(ayahs.map((a) => a.surah))).map((num) => {
      const m = findSurahByNumber(num);
      return {
        number: num,
        nameAr: m?.nameAr ?? first.surahAr,
        nameEn: m?.nameEn ?? first.surahEn,
      };
    });
    return {
      juz: first.juz,
      surahs: uniqueSurahs,
    };
  }
  // Fallback from static metadata when full text isn't loaded yet
  let currentSurah = SURAHS[0];
  for (const s of SURAHS) {
    if (s.pages[narration] <= page) currentSurah = s;
    else break;
  }
  let currentJuz = JUZS[0];
  for (const j of JUZS) {
    if (j.pages[narration] <= page) currentJuz = j;
    else break;
  }
  return {
    juz: currentJuz.number,
    surahs: [{ number: currentSurah.number, nameAr: currentSurah.nameAr, nameEn: currentSurah.nameEn }],
  };
}

export function getAyahAcrossNarrations(
  surah: number,
  ayah: number
): Partial<Record<NarrationId, AyahRecord>> {
  const out: Partial<Record<NarrationId, AyahRecord>> = {};
  const narrations: NarrationId[] = ['hafs', 'warsh', 'qaloon'];

  for (const n of narrations) {
    const list = memoryAyahs[n] ?? BOOTSTRAP_PAGES[n];
    if (!list) continue;
    // Try direct ayah number first
    const exact = list.find((a) => a.surah === surah && a.ayah === ayah);
    if (exact) {
      out[n] = exact;
      continue;
    }
    // Note: in Surah 1, Hafs counts Basmala as ayah 1; Warsh/Qaloon do not (so Hafs 2 == Warsh 1)
    if (surah === 1 && n !== 'hafs' && ayah > 1) {
      const shifted = list.find((a) => a.surah === 1 && a.ayah === ayah - 1);
      if (shifted) out[n] = shifted;
    }
  }
  return out;
}

export function searchQuran(
  narration: NarrationId,
  rawQuery: string,
  limit = 60
): { hits: SearchHit[]; directPage?: number } {
  const trimmed = rawQuery.trim();
  if (!trimmed) return { hits: [] };

  // Check "page 293" or "p.293" or plain number 1..604
  const pageMatch = trimmed.match(/^(?:p\.?|page|صفحة)\s*(\d{1,3})$/i);
  if (pageMatch) {
    const p = parseInt(pageMatch[1], 10);
    if (p >= 1 && p <= 604) {
      const ayahs = getCachedPageAyahs(narration, p) ?? [];
      return {
        directPage: p,
        hits: ayahs.slice(0, 1).map((a) => ({ ayah: a, matchType: 'reference' })),
      };
    }
  }

  // Check "2:255" surah:ayah reference
  const refMatch = trimmed.match(/^(\d{1,3})\s*[:\-]\s*(\d{1,3})$/);
  if (refMatch) {
    const sNum = parseInt(refMatch[1], 10);
    const aNum = parseInt(refMatch[2], 10);
    const list = memoryAyahs[narration] ?? [];
    const found = list.find((a) => a.surah === sNum && a.ayah === aNum);
    if (found) {
      return { hits: [{ ayah: found, matchType: 'reference' }] };
    }
  }

  const hits: SearchHit[] = [];
  const lower = trimmed.toLowerCase();
  const normQuery = normalizeArabicForSearch(trimmed);

  // Match Surah names (Arabic or English)
  const matchingSurahs = SURAHS.filter((s) => {
    const sArNorm = normalizeArabicForSearch(s.nameAr);
    return (
      s.nameEn.toLowerCase().includes(lower) ||
      String(s.number) === trimmed ||
      (normQuery.length > 0 && sArNorm.includes(normQuery))
    );
  }).slice(0, 6);

  const list = memoryAyahs[narration];
  const index = memorySearchIndex[narration];

  for (const s of matchingSurahs) {
    if (list) {
      const first = list.find((a) => a.surah === s.number);
      if (first) hits.push({ ayah: first, matchType: 'surah' });
    } else {
      hits.push({
        ayah: {
          id: -s.number,
          juz: s.juz,
          surah: s.number,
          surahEn: s.nameEn,
          surahAr: s.nameAr,
          page: s.pages[narration],
          pageEnd: s.pages[narration],
          lineStart: 1,
          lineEnd: 1,
          ayah: 1,
          text: `${s.nameAr}`,
          plain: '',
        },
        matchType: 'surah',
      });
    }
  }

  // Full-text Arabic search across all cached ayahs
  if (list && index && normQuery.length >= 2) {
    for (let i = 0; i < list.length && hits.length < limit; i++) {
      if (index[i].includes(normQuery)) {
        hits.push({ ayah: list[i], matchType: 'text' });
      }
    }
  }

  return { hits };
}

export const AUDIO_META_STORE_NAME = STORE_AUDIO_META;
