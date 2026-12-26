// Normalize Arabic text for forgiving diacritic-insensitive search across Hafs, Warsh, and Qaloon
export function normalizeArabicForSearch(input: string): string {
  if (!input) return '';
  return input
    // Remove Uthmanic punctuation, stop signs, tashkeel, tatweel, open tanween, Quranic annotation marks
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
    // Remove Arabic-Indic digits and non-breaking spaces used for ayah end markers
    .replace(/[\u0660-\u0669\u06F0-\u06F9\u00A0\u200E\u200F\u202A-\u202E]/g, ' ')
    // Normalize alif variants (including alif wasla ٱ)
    .replace(/[أإآٱٲٳ]/g, 'ا')
    // Normalize hamza carriers
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    // Normalize alif maqsura to ya
    .replace(/ى/g, 'ي')
    // Normalize ta marbuta to ha
    .replace(/ة/g, 'ه')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

export function toArabicIndicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Splits a KFGQPC aya_text string into { body, marker } where `marker` is the trailing
 * Arabic-Indic ayah number glyph (e.g. "١") so we can render it with crisp optical alignment.
 */
export function splitAyahEndMarker(text: string): { body: string; marker: string } {
  const trimmed = text.replace(/\u200F|\u200E/g, '').trimEnd();
  const match = trimmed.match(/[\u00A0\s]+([\u0660-\u0669]+)$/);
  if (match) {
    return {
      body: trimmed.slice(0, match.index),
      marker: match[1],
    };
  }
  return { body: trimmed, marker: '' };
}
