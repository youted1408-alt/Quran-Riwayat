import React, { useMemo } from 'react';
import { Bookmark, Download, WifiOff } from 'lucide-react';
import { JUZ_NAMES_AR, NARRATIONS } from '../constants';
import { findSurahByNumber, getPageMeta } from '../services/mushafStore';
import { AyahRecord, NarrationId } from '../types';
import { splitAyahEndMarker, toArabicIndicDigits } from '../utils/arabic';
import {
  BasmalaHeader,
  CornerRosette,
  DividerOrnament,
  SurahBanner,
} from './Ornaments';

interface MushafPageProps {
  narration: NarrationId;
  pageNumber: number;
  ayahs: AyahRecord[] | null;
  loading: boolean;
  loadProgress: number;
  error: string | null;
  fontSizePx: number;
  isBookmarked: boolean;
  activeAyahKey: string | null;
  highlightedAyahKey: string | null;
  isOffline: boolean;
  isSpread?: boolean;
  onSelectAyah: (ayah: AyahRecord) => void;
  onToggleBookmark: () => void;
  onOpenOffline: () => void;
  onRetryLoad: () => void;
  onJumpToPageClick?: () => void;
}

interface SurahSection {
  surahNumber: number;
  nameAr: string;
  nameEn: string;
  revelationType: string;
  ayahCount: number;
  startsHere: boolean;
  showBasmala: boolean;
  ayahs: AyahRecord[];
}

export const MushafPage: React.FC<MushafPageProps> = ({
  narration,
  pageNumber,
  ayahs,
  loading,
  loadProgress,
  error,
  fontSizePx,
  isBookmarked,
  activeAyahKey,
  highlightedAyahKey,
  isOffline,
  isSpread = false,
  onSelectAyah,
  onToggleBookmark,
  onOpenOffline,
  onRetryLoad,
  onJumpToPageClick,
}) => {
  const info = NARRATIONS[narration];
  const isFrontispiece = pageNumber === 1 || pageNumber === 2;

  const pageMeta = useMemo(
    () => getPageMeta(narration, pageNumber),
    [narration, pageNumber, ayahs]
  );

  const sections: SurahSection[] = useMemo(() => {
    if (!ayahs || ayahs.length === 0) return [];
    const grouped: SurahSection[] = [];
    for (const a of ayahs) {
      let last = grouped[grouped.length - 1];
      if (!last || last.surahNumber !== a.surah) {
        const meta = findSurahByNumber(a.surah);
        const startsHere = a.ayah === 1;
        const showBasmala =
          startsHere &&
          a.surah !== 9 && // At-Tawbah has no Basmala
          !(a.surah === 1 && info.hasBasmalaInFatihaVerse1); // In Hafs, Al-Fatihah 1 IS Basmala
        last = {
          surahNumber: a.surah,
          nameAr: meta?.nameAr ?? a.surahAr,
          nameEn: meta?.nameEn ?? a.surahEn,
          revelationType: meta?.revelationType ?? 'Meccan',
          ayahCount: meta?.ayahCounts[narration] ?? 0,
          startsHere,
          showBasmala,
          ayahs: [],
        };
        grouped.push(last);
      }
      last.ayahs.push(a);
    }
    return grouped;
  }, [ayahs, narration, info.hasBasmalaInFatihaVerse1]);

  const juzNameAr = JUZ_NAMES_AR[pageMeta.juz - 1] ?? String(pageMeta.juz);
  const surahHeaderAr = pageMeta.surahs.map((s) => `سُورَةُ ${s.nameAr}`).join(' · ');

  // Adaptive font scale so opening pages feel majestic like the Medina Mushaf
  const effectiveFontSize = isFrontispiece
    ? Math.min(38, fontSizePx + (isSpread ? 2 : 5))
    : isSpread
      ? Math.max(19, fontSizePx - 3)
      : fontSizePx;

  const lineHeight = isFrontispiece ? 2.15 : isSpread ? 2.02 : 2.12;

  return (
    <article
      className={`mushaf-leaf relative w-full mx-auto flex flex-col justify-between rounded-[3px] border border-[var(--border-hairline)] transition-colors duration-200 ${
        isSpread ? 'min-h-[680px] lg:min-h-[730px]' : 'max-w-[740px] min-h-[640px] sm:min-h-[760px]'
      } p-4 sm:p-7`}
      aria-label={`Mushaf page ${pageNumber}, ${info.fullTitleEn}`}
    >
      {/* Top Running Header — authentic Medina Mushaf RTL layout */}
      <header
        dir="rtl"
        className="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-hairline)] text-xs sm:text-[13px] text-[var(--text-secondary)]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`${info.fontClass} text-sm sm:text-base text-[var(--text-ink)] truncate`}>
            {surahHeaderAr}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="whitespace-nowrap">
            الجُزْءُ {juzNameAr}
          </span>
          <button
            type="button"
            onClick={onToggleBookmark}
            title={isBookmarked ? 'Remove page bookmark' : 'Bookmark this page'}
            aria-label={isBookmarked ? 'Remove page bookmark' : 'Bookmark this page'}
            className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer"
          >
            <Bookmark
              className="w-3.5 h-3.5"
              strokeWidth={1.75}
              style={{
                color: isBookmarked ? 'var(--accent-gold)' : 'var(--text-muted)',
                fill: isBookmarked ? 'var(--accent-gold)' : 'none',
              }}
            />
          </button>
        </div>
      </header>

      {/* Main Sacred Script Frame */}
      <div
        className={`relative flex-1 flex flex-col justify-center my-3 sm:my-4 ${
          isFrontispiece
            ? 'border-2 border-[var(--border-ornament)] rounded-sm p-4 sm:p-7'
            : 'border border-[var(--border-hairline)] rounded-[2px] px-3 sm:px-6 py-4 sm:py-6'
        }`}
        style={
          isFrontispiece
            ? {
                background:
                  'radial-gradient(circle at center, var(--bg-leaf) 55%, var(--accent-gold-soft) 100%)',
              }
            : undefined
        }
      >
        {/* Ornamental inner frame line & corners for opening double-spread (pages 1 & 2) */}
        {isFrontispiece && (
          <>
            <div className="pointer-events-none absolute inset-[6px] border border-[var(--accent-primary)]/40 rounded-[1px]" />
            <CornerRosette className="absolute top-1.5 right-1.5 rotate-90" />
            <CornerRosette className="absolute top-1.5 left-1.5" />
            <CornerRosette className="absolute bottom-1.5 right-1.5 rotate-180" />
            <CornerRosette className="absolute bottom-1.5 left-1.5 -rotate-90" />
          </>
        )}

        {/* Loading state while downloading full narration text on first visit beyond page 2 */}
        {loading && (!ayahs || ayahs.length === 0) ? (
          <div className="py-16 flex flex-col items-center justify-center text-center gap-4">
            <p className="font-display text-2xl text-[var(--text-ink)]">
              Loading {info.fullTitleEn}
            </p>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm">
              Downloading the complete 604-page Medina Mushaf script from King Fahd Complex for instant offline reading and search.
            </p>
            <div className="w-56 h-1.5 rounded-full bg-[var(--border-hairline)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-200"
                style={{ width: `${Math.max(8, loadProgress)}%` }}
              />
            </div>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {loadProgress}% cached
            </span>
          </div>
        ) : error && (!ayahs || ayahs.length === 0) ? (
          <div className="py-16 flex flex-col items-center justify-center text-center gap-4">
            <WifiOff className="w-7 h-7 text-[var(--text-muted)]" strokeWidth={1.5} />
            <p className="font-display text-2xl text-[var(--text-ink)]">
              {isOffline ? 'Page not yet cached offline' : 'Could not load Mushaf text'}
            </p>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm">
              {isOffline
                ? `Connect briefly to download the ${info.labelEn} narration (${info.approxSizeLabel}) so all 604 pages remain available offline.`
                : error}
            </p>
            <div className="flex items-center gap-3 mt-1">
              <button
                type="button"
                onClick={onRetryLoad}
                className="px-4 py-2 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
              >
                Retry Download
              </button>
              <button
                type="button"
                onClick={onOpenOffline}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Offline Library
              </button>
            </div>
          </div>
        ) : (
          <div
            dir="rtl"
            className={`relative z-10 w-full ${
              isFrontispiece ? 'my-auto py-3 sm:py-5' : 'flex flex-col justify-center gap-2'
            }`}
          >
            {sections.map((section) => (
              <div key={`${pageNumber}-${section.surahNumber}`} className="w-full">
                {section.startsHere && (
                  <SurahBanner
                    surahNumber={section.surahNumber}
                    nameAr={section.nameAr}
                    revelationType={section.revelationType}
                    ayahCount={section.ayahCount}
                    fontClass={info.fontClass}
                    compact={!isFrontispiece && sections.length > 2}
                  />
                )}

                {section.showBasmala && (
                  <BasmalaHeader fontClass={info.fontClass} sizePx={effectiveFontSize} />
                )}

                <p
                  className={`${info.fontClass} ${
                    isFrontispiece ? 'mushaf-line-center' : 'mushaf-line'
                  } text-[var(--text-ink)]`}
                  style={{
                    fontSize: `${effectiveFontSize}px`,
                    lineHeight,
                  }}
                >
                  {section.ayahs.map((a) => {
                    const key = `${a.surah}:${a.ayah}`;
                    const isActive = activeAyahKey === key || highlightedAyahKey === key;
                    const { body, marker } = splitAyahEndMarker(a.text);
                    return (
                      <span
                        key={a.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectAyah(a)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectAyah(a);
                          }
                        }}
                        className={`mushaf-ayah px-0.5 ${isActive ? 'mushaf-ayah-active' : ''}`}
                        title={`${section.nameEn} ${a.surah}:${a.ayah} — Click for options & comparison`}
                      >
                        {body}
                        {marker ? (
                          <span className="text-[var(--accent-primary)] dark:text-[var(--accent-gold)]">
                            {'\u00A0'}
                            {marker}
                          </span>
                        ) : null}{' '}
                      </span>
                    );
                  })}
                </p>
              </div>
            ))}

            {isFrontispiece && (
              <DividerOrnament className="mt-6 max-w-[220px] mx-auto opacity-80" />
            )}
          </div>
        )}
      </div>

      {/* Bottom Running Footer — Page Number */}
      <footer className="flex items-center justify-between gap-2 pt-2 text-xs text-[var(--text-muted)]">
        <span className="truncate whitespace-nowrap">
          {info.fullTitleEn}
        </span>

        <button
          type="button"
          onClick={onJumpToPageClick}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-[var(--accent-gold-soft)] text-[var(--text-ink)] font-medium tabular-nums transition-colors cursor-pointer"
          title="Jump to any page (1–604)"
        >
          <span>{toArabicIndicDigits(pageNumber)}</span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
          <span>{pageNumber}</span>
        </button>

        <span className="whitespace-nowrap" dir="rtl">
          {info.labelAr}
        </span>
      </footer>
    </article>
  );
};
