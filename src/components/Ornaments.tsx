import React from 'react';
import { toArabicIndicDigits } from '../utils/arabic';

export const RubElHizbEmblem: React.FC<{ number: number; className?: string }> = ({
  number,
  className = 'w-9 h-9',
}) => (
  <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
    <svg
      viewBox="0 0 40 40"
      className="w-full h-full"
      aria-hidden="true"
      fill="none"
    >
      <rect
        x="8"
        y="8"
        width="24"
        height="24"
        rx="1.5"
        stroke="var(--border-ornament)"
        strokeWidth="1.25"
      />
      <rect
        x="8"
        y="8"
        width="24"
        height="24"
        rx="1.5"
        transform="rotate(45 20 20)"
        stroke="var(--border-ornament)"
        strokeWidth="1.25"
        fill="var(--accent-gold-soft)"
      />
    </svg>
    <span className="absolute text-[11px] font-semibold tabular-nums text-[var(--text-ink)]">
      {number}
    </span>
  </span>
);

export const CornerRosette: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 40 40"
    className={`w-7 h-7 pointer-events-none select-none ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M2 38 V14 C2 7.373 7.373 2 14 2 H38"
      stroke="var(--border-ornament)"
      strokeWidth="1.5"
    />
    <path
      d="M7 38 V17 C7 11.477 11.477 7 17 7 H38"
      stroke="var(--accent-primary)"
      strokeOpacity="0.45"
      strokeWidth="0.9"
    />
    <circle cx="14" cy="14" r="3.5" fill="var(--accent-primary)" fillOpacity="0.18" stroke="var(--border-ornament)" strokeWidth="1" />
    <circle cx="14" cy="14" r="1.2" fill="var(--accent-gold)" />
  </svg>
);

export const SurahBanner: React.FC<{
  surahNumber: number;
  nameAr: string;
  revelationType: string;
  ayahCount: number;
  fontClass: string;
  compact?: boolean;
}> = ({ surahNumber, nameAr, revelationType, ayahCount, fontClass, compact = false }) => {
  const revLabel = revelationType === 'Medinan' ? 'مدنية' : 'مكية';

  return (
    <div
      dir="rtl"
      className={`relative w-full overflow-hidden border border-[var(--border-ornament)] rounded-sm ${
        compact ? 'my-2 py-1.5 px-3' : 'my-3 py-2 px-4'
      }`}
      style={{
        background:
          'linear-gradient(90deg, var(--accent-primary-soft) 0%, var(--accent-gold-soft) 20%, var(--bg-leaf) 50%, var(--accent-gold-soft) 80%, var(--accent-primary-soft) 100%)',
      }}
    >
      {/* Delicate top/bottom inner hairline rules */}
      <div className="pointer-events-none absolute inset-[3px] border border-[var(--border-ornament)]/50 rounded-[1px]" />

      <div className="relative flex items-center justify-between gap-3">
        {/* Right side: Revelation type */}
        <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[var(--text-secondary)] whitespace-nowrap shrink-0">
          <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" fill="none" aria-hidden="true">
            <rect x="3.5" y="3.5" width="11" height="11" stroke="currentColor" strokeWidth="1.2" />
            <rect x="3.5" y="3.5" width="11" height="11" transform="rotate(45 9 9)" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <span>{revLabel}</span>
        </div>

        {/* Center: Surah name */}
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`${fontClass} text-[var(--accent-primary)] dark:text-[var(--accent-gold)] leading-none ${
              compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[26px]'
            }`}
          >
            سُورَةُ {nameAr}
          </span>
        </div>

        {/* Left side: Verse count & number */}
        <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[var(--text-secondary)] whitespace-nowrap shrink-0 tabular-nums">
          <span>
            {toArabicIndicDigits(ayahCount)} {ayahCount <= 10 ? 'آيات' : 'آية'}
          </span>
          <span className="hidden sm:inline text-[var(--text-muted)]">·</span>
          <span className="hidden sm:inline text-[var(--text-muted)]">
            {toArabicIndicDigits(surahNumber)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const BasmalaHeader: React.FC<{ fontClass: string; sizePx?: number }> = ({
  fontClass,
  sizePx = 24,
}) => (
  <div
    dir="rtl"
    className="w-full text-center my-2 sm:my-2.5 select-text"
    aria-label="Bismillah ar-Rahman ar-Rahim"
  >
    <span
      className={`${fontClass} text-[var(--text-ink)] inline-block leading-[1.85]`}
      style={{ fontSize: `${Math.max(20, Math.round(sizePx * 0.96))}px` }}
    >
      بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
    </span>
  </div>
);

export const DividerOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 bg-[var(--border-ornament)]/50" />
    <svg viewBox="0 0 24 24" className="w-4 h-4 text-[var(--accent-gold)] shrink-0" fill="none">
      <rect x="6" y="6" width="12" height="12" stroke="currentColor" strokeWidth="1.2" />
      <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 bg-[var(--border-ornament)]/50" />
  </div>
);
