import { buildSurahAudioUrl } from '../constants';
import { CachedAudioEntry, Reciter, SurahMeta } from '../types';
import { AUDIO_META_STORE_NAME, openMushafDB } from './mushafStore';

const AUDIO_CACHE_NAME = 'mushaf-audio-v1';

export function makeAudioKey(reciterId: string, surahNumber: number): string {
  return `${reciterId}:${String(surahNumber).padStart(3, '0')}`;
}

export async function listCachedAudio(): Promise<CachedAudioEntry[]> {
  try {
    const db = await openMushafDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_META_STORE_NAME, 'readonly');
      const req = tx.objectStore(AUDIO_META_STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = (req.result as CachedAudioEntry[]) ?? [];
        items.sort((a, b) => b.cachedAt - a.cachedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getCachedAudioUrl(reciter: Reciter, surahNumber: number): Promise<string | null> {
  if (typeof caches === 'undefined') return null;
  const remoteUrl = buildSurahAudioUrl(reciter, surahNumber);
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(remoteUrl);
    if (!match) return null;
    const blob = await match.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function isSurahAudioCached(reciter: Reciter, surahNumber: number): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  const remoteUrl = buildSurahAudioUrl(reciter, surahNumber);
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(remoteUrl);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function downloadSurahAudioOffline(
  reciter: Reciter,
  surah: SurahMeta,
  onProgress?: (pct: number) => void
): Promise<CachedAudioEntry> {
  if (typeof caches === 'undefined') {
    throw new Error('Offline audio cache is not supported in this browser.');
  }

  const remoteUrl = buildSurahAudioUrl(reciter, surah.number);
  onProgress?.(4);
  const res = await fetch(remoteUrl, { mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Could not download Surah ${surah.nameEn} audio (${res.status})`);
  }

  const total = Number(res.headers.get('content-length') || 0);
  let blob: Blob;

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
          onProgress?.(Math.min(96, Math.round((received / total) * 92) + 4));
        } else {
          onProgress?.(Math.min(90, Math.round(received / 150000) + 10));
        }
      }
    }

    blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
  } else {
    blob = await res.blob();
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  await cache.put(
    remoteUrl,
    new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(blob.size),
      },
    })
  );

  const entry: CachedAudioEntry = {
    key: makeAudioKey(reciter.id, surah.number),
    url: remoteUrl,
    narration: reciter.narration,
    reciterId: reciter.id,
    reciterNameEn: reciter.nameEn,
    reciterNameAr: reciter.nameAr,
    surah: surah.number,
    surahEn: surah.nameEn,
    surahAr: surah.nameAr,
    sizeBytes: blob.size,
    cachedAt: Date.now(),
  };

  try {
    const db = await openMushafDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_META_STORE_NAME, 'readwrite');
      const req = tx.objectStore(AUDIO_META_STORE_NAME).put(entry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // non-fatal
  }

  onProgress?.(100);
  return entry;
}

export async function removeCachedAudio(entry: CachedAudioEntry): Promise<void> {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      await cache.delete(entry.url);
    } catch {
      // ignore
    }
  }
  try {
    const db = await openMushafDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_META_STORE_NAME, 'readwrite');
      const req = tx.objectStore(AUDIO_META_STORE_NAME).delete(entry.key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

export async function getStorageUsageEstimate(): Promise<{ used: number; quota: number } | null> {
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return { used: est.usage ?? 0, quota: est.quota ?? 0 };
    } catch {
      return null;
    }
  }
  return null;
}
