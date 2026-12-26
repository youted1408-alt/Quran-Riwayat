import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Download, Play, Search, Trash2 } from 'lucide-react';
import { JUZ_NAMES_AR, NARRATIONS } from '../constants';
import { JUZS, SURAHS } from '../services/mushafStore';
import { Bookmark as BookmarkType, NarrationId } from '../types';
import { normalizeArabicForSearch, toArabicIndicDigits } from '../utils/arabic';
import { RubElHizbEmblem } from './Ornaments';

interface IndexViewProps {
  narration: NarrationId;
  bookmarks: BookmarkType[];
  cachedSurahNumbers: Set<number>;
  downloadingSurahs: Record<number, number>;
  onOpenPage: (page: number, narration?: NarrationId, highlightAyah?: string) => void;
  onPlaySurah: (surahNumber: number) => void;
  onDownloadSurah: (surahNumber: number) => void;
  onRemoveBookmark: (id: string) => void;
}

type IndexTab = 'surahs' | 'juzs' | 'bookmarks';

export const IndexView: React.FC<IndexViewProps> = ({
  narration,
  bookmarks,
  cachedSurahNumbers,
  downloadingSurahs,
  onOpenPage,
  onPlaySurah,
  onDownloadSurah,
  onRemoveBookmark,
}) => {
  const [tab, setTab] = useState<IndexTab>('surahs');
  const [filter, setFilter] = useState('');
  const [jumpInput, setJumpInput] = useState('');
  const info = NARRATIONS[narration];

  const filteredSurahs = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const qAr = normalizeArabicForSearch(filter);
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(q) ||
        String(s.number) === q ||
        (qAr.length > 0 && normalizeArabicForSearch(s.nameAr).includes(qAr))
    );
  }, [filter]);

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(jumpInput, 10);
    if (n >= 1 && n <= 604) {
      onOpenPage(n);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-36">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-ink)] tracking-tight">
            Mushaf Index
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {info.fullTitleEn} · {info.totalPages} pages · {info.imamNote}
          </p>
        </div>

        {/* Direct Page Jump */}
        <form onSubmit={handlePageJump} className="flex items-center gap-2 shrink-0">
          <input
            type="number"
            min={1}
            max={604}
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder="Page 1–604"
            aria-label="Go to Mushaf page"
            className="w-28 h-9 px-3 text-sm tabular-nums bg-[var(--bg-leaf)] border border-[var(--border-hairline)] rounded-md text-[var(--text-ink)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="submit"
            className="h-9 px-4 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Go
          </button>
        </form>
      </div>

      {/* Segmented Tabs + Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] self-start">
          {(
            [
              { id: 'surahs', label: 'Surahs (114)' },
              { id: 'juzs', label: 'Juz (30)' },
              { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})` },
            ] as { id: IndexTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[var(--bg-leaf)] text-[var(--text-ink)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-ink)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'surahs' && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter surah name or number"
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--bg-leaf)] border border-[var(--border-hairline)] rounded-md text-[var(--text-ink)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        )}
      </div>

      {/* Surahs List */}
      {tab === 'surahs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 divide-y md:divide-y-0 border-t border-[var(--border-hairline)]">
          {filteredSurahs.map((surah) => {
            const dl = downloadingSurahs[surah.number];
            const isCached = cachedSurahNumbers.has(surah.number);
            return (
              <div
                key={surah.number}
                className="flex items-center justify-between gap-3 py-3.5 border-b border-[var(--border-hairline)] group"
              >
                <button
                  type="button"
                  onClick={() => onOpenPage(surah.pages[narration])}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <RubElHizbEmblem number={surah.number} />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-sm font-semibold text-[var(--text-ink)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                        {surah.nameEn}
                      </span>
                      <span
                        dir="rtl"
                        className={`${info.fontClass} text-lg text-[var(--accent-primary)] dark:text-[var(--accent-gold)] shrink-0`}
                      >
                        {surah.nameAr}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                      {surah.revelationType} · {surah.ayahCounts[narration]} verses · p. {surah.pages[narration]}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlaySurah(surah.number)}
                    title={`Play ${surah.nameEn}`}
                    aria-label={`Play ${surah.nameEn}`}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadSurah(surah.number)}
                    disabled={dl !== undefined}
                    title={isCached ? 'Audio saved offline' : `Save ${surah.nameEn} audio offline`}
                    aria-label={isCached ? 'Audio saved offline' : `Save ${surah.nameEn} audio offline`}
                    className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                      isCached
                        ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)]'
                    }`}
                  >
                    {dl !== undefined ? (
                      <span className="text-[10px] tabular-nums font-medium">{dl}%</span>
                    ) : isCached ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
          {filteredSurahs.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-[var(--text-secondary)]">
              No surahs matched &ldquo;{filter}&rdquo;.
            </div>
          )}
        </div>
      )}

      {/* Juz List */}
      {tab === 'juzs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 border-t border-[var(--border-hairline)]">
          {JUZS.map((juz) => (
            <button
              key={juz.number}
              type="button"
              onClick={() => onOpenPage(juz.pages[narration])}
              className="flex items-center justify-between gap-3 py-4 border-b border-[var(--border-hairline)] text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <RubElHizbEmblem number={juz.number} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-ink)] group-hover:text-[var(--accent-primary)] transition-colors">
                    Juz {juz.number}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5 tabular-nums">
                    {juz.startSurahEn} · p. {juz.pages[narration]}
                  </div>
                </div>
              </div>
              <span
                dir="rtl"
                className="text-sm text-[var(--text-muted)] shrink-0 whitespace-nowrap"
              >
                {JUZ_NAMES_AR[juz.number - 1]}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Bookmarks List */}
      {tab === 'bookmarks' && (
        <div className="border-t border-[var(--border-hairline)]">
          {bookmarks.length === 0 ? (
            <div className="py-16 text-center">
              <Bookmark className="w-6 h-6 mx-auto text-[var(--text-muted)] mb-3" strokeWidth={1.5} />
              <p className="font-display text-2xl text-[var(--text-ink)]">No bookmarks yet</p>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Tap the bookmark icon on any page header or tap a verse while reading to save it here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {bookmarks.map((bm) => {
                const bmInfo = NARRATIONS[bm.narration];
                return (
                  <div key={bm.id} className="py-4 flex items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPage(
                          bm.page,
                          bm.narration,
                          bm.ayah ? `${bm.surah}:${bm.ayah}` : undefined
                        )
                      }
                      className="text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-ink)] group-hover:text-[var(--accent-primary)] transition-colors">
                        <span>
                          {bm.surahEn}
                          {bm.ayah ? ` ${bm.surah}:${bm.ayah}` : ''}
                        </span>
                        <span aria-hidden="true" className="text-[var(--text-muted)] font-normal">·</span>
                        <span className="text-xs font-normal text-[var(--text-secondary)] tabular-nums">
                          {bmInfo.labelEn} · Page {bm.page}
                        </span>
                      </div>
                      {bm.snippet && (
                        <p
                          dir="rtl"
                          className={`${bmInfo.fontClass} text-lg text-[var(--text-ink)] mt-1.5 line-clamp-2 leading-[1.9]`}
                        >
                          {bm.snippet}
                        </p>
                      )}
                      {!bm.snippet && (
                        <p className="text-xs text-[var(--text-muted)] mt-1">
                          Page {toArabicIndicDigits(bm.page)} ({bm.surahAr})
                        </p>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.id)}
                      aria-label="Remove bookmark"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-red-700 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
