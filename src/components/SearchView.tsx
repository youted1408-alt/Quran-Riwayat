import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Download, Search, X } from 'lucide-react';
import { NARRATION_ORDER, NARRATIONS } from '../constants';
import {
  isNarrationLoadedInMemory,
  searchQuran,
} from '../services/mushafStore';
import { NarrationId } from '../types';
import { toArabicIndicDigits } from '../utils/arabic';

interface SearchViewProps {
  narration: NarrationId;
  narrationLoaded: boolean;
  loadProgress: number;
  loading: boolean;
  onChangeNarration: (n: NarrationId) => void;
  onEnsureLoaded: (n: NarrationId) => void;
  onSelectResult: (page: number, ayahKey?: string) => void;
}

const SUGGESTED_QUERIES = [
  { label: 'آية الكرسي', query: 'الله لا اله الا هو الحي القيوم' },
  { label: 'الرحمن', query: 'الرحمن' },
  { label: 'الصبر', query: 'وبشر الصابرين' },
  { label: '2:255', query: '2:255' },
  { label: 'Al-Kahf', query: 'Kahf' },
  { label: 'Page 604', query: 'page 604' },
];

export const SearchView: React.FC<SearchViewProps> = ({
  narration,
  narrationLoaded,
  loadProgress,
  loading,
  onChangeNarration,
  onEnsureLoaded,
  onSelectResult,
}) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const info = NARRATIONS[narration];

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(id);
  }, [query]);

  const { hits, directPage } = useMemo(
    () => searchQuran(narration, debouncedQuery, 80),
    [narration, debouncedQuery, narrationLoaded]
  );

  const isLoaded = narrationLoaded || isNarrationLoadedInMemory(narration);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-36">
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-ink)] tracking-tight">
          Search the Mushaf
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Search Arabic text without diacritics, surah names, verse references (2:255), or page numbers. Works offline once downloaded.
        </p>

        {/* Narration Segmented Control */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-elevated)]">
            {NARRATION_ORDER.map((id) => {
              const n = NARRATIONS[id];
              const active = id === narration;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeNarration(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--bg-leaf)] text-[var(--text-ink)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {n.labelEn} · <span dir="rtl">{n.labelAr}</span>
                </button>
              );
            })}
          </div>

          {!isLoaded && (
            <button
              type="button"
              onClick={() => onEnsureLoaded(narration)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {loading ? `Indexing ${loadProgress}%` : `Download ${info.labelEn} index (${info.approxSizeLabel})`}
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative mt-5">
          <Search className="w-5 h-5 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Arabic words (e.g. الرحمن), surah name, 2:255, or page 293"
            autoFocus
            className="w-full h-12 pl-12 pr-10 text-base bg-[var(--bg-leaf)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-ink)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick suggestions */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
          <span>Try:</span>
          {SUGGESTED_QUERIES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setQuery(s.query)}
              className="text-[var(--accent-primary)] dark:text-[var(--accent-gold)] hover:underline cursor-pointer whitespace-nowrap"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="mt-6">
        {directPage && (
          <button
            type="button"
            onClick={() => onSelectResult(directPage)}
            className="w-full mb-4 py-3.5 px-4 flex items-center justify-between border border-[var(--border-hairline)] rounded-lg bg-[var(--bg-leaf)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer text-left"
          >
            <div>
              <div className="text-sm font-semibold text-[var(--text-ink)]">
                Open Page {directPage}
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                {info.fullTitleEn} · Medina Mushaf layout
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[var(--accent-primary)]" />
          </button>
        )}

        {!debouncedQuery.trim() ? (
          <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
            {isLoaded
              ? `Ready to search all ${info.totalAyahs.toLocaleString()} verses in ${info.fullTitleEn} offline.`
              : `Enter a surah name or page number now, or download the ${info.labelEn} text index for full verse search.`}
          </div>
        ) : hits.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-display text-2xl text-[var(--text-ink)]">No verses found</p>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {isLoaded
                ? 'Try fewer words or check spelling in Arabic without diacritics.'
                : `Full verse text for ${info.labelEn} is not yet downloaded. Tap "Download ${info.labelEn} index" above to search every verse.`}
            </p>
          </div>
        ) : (
          <div>
            <div className="text-xs text-[var(--text-muted)] pb-3 border-b border-[var(--border-hairline)] tabular-nums">
              {hits.length} {hits.length === 1 ? 'result' : 'results'} in {info.fullTitleEn}
              {hits.length >= 80 ? ' (showing first 80)' : ''}
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              {hits.map((hit, idx) => {
                const a = hit.ayah;
                const isSurahMatch = hit.matchType === 'surah';
                return (
                  <button
                    key={`${hit.matchType}-${a.id}-${idx}`}
                    type="button"
                    onClick={() =>
                      onSelectResult(a.page, isSurahMatch ? undefined : `${a.surah}:${a.ayah}`)
                    }
                    className="w-full py-4 text-left hover:bg-[var(--accent-gold-soft)]/50 px-2 -mx-2 rounded-md transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-ink)] group-hover:text-[var(--accent-primary)] transition-colors">
                        {isSurahMatch ? `Surah ${a.surahEn}` : `${a.surahEn} · ${a.surah}:${a.ayah}`}
                      </span>
                      <span className="tabular-nums whitespace-nowrap">
                        {a.surahAr} · Page {a.page} · Juz {a.juz}
                      </span>
                    </div>
                    {!isSurahMatch && (
                      <p
                        dir="rtl"
                        className={`${info.fontClass} text-right text-xl sm:text-2xl leading-[2.05] text-[var(--text-ink)] mt-2`}
                      >
                        {a.text}
                      </p>
                    )}
                    {isSurahMatch && (
                      <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                        Starts at page {toArabicIndicDigits(a.page)} ({a.page})
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
