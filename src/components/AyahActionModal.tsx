import React, { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, Play, X } from 'lucide-react';
import { NARRATION_ORDER, NARRATIONS } from '../constants';
import {
  ensureNarrationLoaded,
  getAyahAcrossNarrations,
  isNarrationLoadedInMemory,
} from '../services/mushafStore';
import { AyahRecord, NarrationId } from '../types';
import { toArabicIndicDigits } from '../utils/arabic';

interface AyahActionModalProps {
  ayah: AyahRecord | null;
  activeNarration: NarrationId;
  isBookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: (ayah: AyahRecord) => void;
  onPlaySurah: (surahNumber: number) => void;
}

export const AyahActionModal: React.FC<AyahActionModalProps> = ({
  ayah,
  activeNarration,
  isBookmarked,
  onClose,
  onToggleBookmark,
  onPlaySurah,
}) => {
  const [copied, setCopied] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareData, setCompareData] = useState<Partial<Record<NarrationId, AyahRecord>>>({});

  useEffect(() => {
    setCopied(false);
    setShowCompare(false);
    if (ayah) {
      setCompareData(getAyahAcrossNarrations(ayah.surah, ayah.ayah));
    }
  }, [ayah]);

  useEffect(() => {
    if (!ayah) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ayah, onClose]);

  if (!ayah) return null;

  const info = NARRATIONS[activeNarration];

  const handleCopy = async () => {
    const formatted = `${ayah.text}\n— ${ayah.surahAr} (${ayah.surahEn}) ${ayah.surah}:${ayah.ayah} [${info.fullTitleEn}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleOpenCompare = async () => {
    const next = !showCompare;
    setShowCompare(next);
    if (!next) return;

    const missing = NARRATION_ORDER.filter((n) => !isNarrationLoadedInMemory(n));
    if (missing.length > 0 && navigator.onLine) {
      setCompareLoading(true);
      try {
        await Promise.allSettled(missing.map((n) => ensureNarrationLoaded(n)));
      } finally {
        setCompareLoading(false);
      }
    }
    setCompareData(getAyahAcrossNarrations(ayah.surah, ayah.ayah));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Verse ${ayah.surahEn} ${ayah.ayah}`}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto bg-[var(--bg-leaf)] text-[var(--text-ink)] border border-[var(--border-hairline)] rounded-t-2xl sm:rounded-xl shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[var(--text-ink)] leading-tight">
              {ayah.surahEn} · {ayah.surah}:{ayah.ayah}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
              {ayah.surahAr} · {info.fullTitleEn} · Page {ayah.page} · Juz {ayah.juz}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md hover:bg-[var(--accent-gold-soft)] text-[var(--text-secondary)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Verse Text */}
        <div
          dir="rtl"
          className={`${info.fontClass} text-right text-2xl sm:text-3xl leading-[2.1] py-5 text-[var(--text-ink)]`}
        >
          {ayah.text}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => {
              onPlaySurah(ayah.surah);
              onClose();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" fill="currentColor" />
            Play Surah
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(ayah)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Bookmark
              className="w-3.5 h-3.5"
              style={{
                color: isBookmarked ? 'var(--accent-gold)' : 'currentColor',
                fill: isBookmarked ? 'var(--accent-gold)' : 'none',
              }}
            />
            {isBookmarked ? 'Bookmarked' : 'Bookmark Verse'}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleOpenCompare}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              showCompare
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)]'
            }`}
          >
            {showCompare ? 'Hide Comparison' : 'Compare Hafs / Warsh / Qaloon'}
          </button>
        </div>

        {/* Multi-Narration Comparison Panel */}
        {showCompare && (
          <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Script comparison across King Fahd Complex editions
              </p>
              {compareLoading && (
                <span className="text-xs text-[var(--text-muted)]">Loading editions...</span>
              )}
            </div>

            {NARRATION_ORDER.map((nId) => {
              const nInfo = NARRATIONS[nId];
              const match = compareData[nId];
              return (
                <div
                  key={nId}
                  className="pb-4 border-b last:border-b-0 border-[var(--border-hairline)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] mb-1.5">
                    <span className="font-medium text-[var(--text-ink)]">
                      {nInfo.fullTitleEn}
                    </span>
                    <span dir="rtl" className="tabular-nums">
                      {nInfo.labelAr}
                      {match ? ` · ص ${toArabicIndicDigits(match.page)} · آية ${toArabicIndicDigits(match.ayah)}` : ''}
                    </span>
                  </div>
                  {match ? (
                    <p
                      dir="rtl"
                      className={`${nInfo.fontClass} text-right text-xl sm:text-2xl leading-[2.05] text-[var(--text-ink)]`}
                    >
                      {match.text}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)] italic">
                      Download {nInfo.labelEn} in Offline Library to compare this verse offline.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
