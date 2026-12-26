/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Headphones,
  List,
  Minus,
  Moon,
  Plus,
  Search,
  Sun,
  WifiOff,
} from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import { AyahActionModal } from './components/AyahActionModal';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { IndexView } from './components/IndexView';
import { MushafPage } from './components/MushafPage';
import { OfflineView } from './components/OfflineView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SearchView } from './components/SearchView';
import {
  buildSurahAudioUrl,
  DEFAULT_RECITER_BY_NARRATION,
  getRecitersForNarration,
  NARRATION_ORDER,
  NARRATIONS,
  RECITERS,
} from './constants';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  downloadSurahAudioOffline,
  getCachedAudioUrl,
  listCachedAudio,
  removeCachedAudio,
} from './services/audioCache';
import {
  deleteNarrationFromDB,
  ensureNarrationLoaded,
  findSurahByNumber,
  getCachedPageAyahs,
  getNarrationStatuses,
  getPageMeta,
  isNarrationLoadedInMemory,
  SURAHS,
} from './services/mushafStore';
import {
  AyahRecord,
  Bookmark,
  CachedAudioEntry,
  NarrationId,
  NarrationStorageStatus,
  ReadingTheme,
  ViewTab,
} from './types';

const LS_KEY = 'mushaf_al_madinah_prefs_v1';

interface SavedPrefs {
  narration: NarrationId;
  page: number;
  theme: ReadingTheme;
  fontSizePx: number;
  spreadMode: boolean;
  reciters: Record<NarrationId, string>;
  bookmarks: Bookmark[];
  lastSurah: number;
}

const DEFAULT_PREFS: SavedPrefs = {
  narration: 'hafs',
  page: 1,
  theme: 'paper',
  fontSizePx: 26,
  spreadMode: false,
  reciters: { ...DEFAULT_RECITER_BY_NARRATION },
  bookmarks: [],
  lastSurah: 1,
};

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      reciters: { ...DEFAULT_PREFS.reciters, ...(parsed.reciters ?? {}) },
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      page: Math.min(604, Math.max(1, Number(parsed.page) || 1)),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [prefs, setPrefs] = useState<SavedPrefs>(() => loadPrefs());
  const [view, setView] = useState<ViewTab>('reader');

  // Text data state
  const [narrationLoadedFlags, setNarrationLoadedFlags] = useState<Record<NarrationId, boolean>>({
    hafs: false,
    warsh: false,
    qaloon: false,
  });
  const [narrationProgress, setNarrationProgress] = useState<Partial<Record<NarrationId, number>>>({});
  const [narrationErrors, setNarrationErrors] = useState<Partial<Record<NarrationId, string>>>({});
  const [storageStatuses, setStorageStatuses] = useState<NarrationStorageStatus[]>([]);

  // Interaction state
  const [selectedAyah, setSelectedAyah] = useState<AyahRecord | null>(null);
  const [highlightedAyahKey, setHighlightedAyahKey] = useState<string | null>(null);
  const [showJumpDialog, setShowJumpDialog] = useState(false);
  const [jumpValue, setJumpValue] = useState('');

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [showAudioBar, setShowAudioBar] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [audioSurahNum, setAudioSurahNum] = useState<number>(prefs.lastSurah || 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isOfflineAudioSource, setIsOfflineAudioSource] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeatSurah, setRepeatSurah] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [cachedAudio, setCachedAudio] = useState<CachedAudioEntry[]>([]);
  const [downloadingSurahs, setDownloadingSurahs] = useState<Record<number, number>>({});
  const [offlineError, setOfflineError] = useState<string | null>(null);

  // Touch swipe tracking for mobile RTL page turn
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const { narration, page, theme, fontSizePx, spreadMode, bookmarks } = prefs;

  const narrationReciters = useMemo(() => getRecitersForNarration(narration), [narration]);
  const activeReciter = useMemo(() => {
    const chosenId = prefs.reciters[narration];
    return (
      narrationReciters.find((r) => r.id === chosenId) ??
      narrationReciters[0] ??
      RECITERS[0]
    );
  }, [narration, prefs.reciters, narrationReciters]);

  const activeSurahMeta = useMemo(
    () => findSurahByNumber(audioSurahNum) ?? SURAHS[0],
    [audioSurahNum]
  );

  const cachedSurahNumbersForReciter = useMemo(
    () =>
      new Set(
        cachedAudio
          .filter((a) => a.reciterId === activeReciter.id)
          .map((a) => a.surah)
      ),
    [cachedAudio, activeReciter.id]
  );

  // Persist prefs
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  // Apply theme classes to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'sepia');
    if (theme === 'night') root.classList.add('dark');
    if (theme === 'sepia') root.classList.add('sepia');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'night' ? '#0E1311' : theme === 'sepia' ? '#E8DEC8' : '#1B4D3E'
      );
    }
  }, [theme]);

  // Register Service Worker for offline PWA shell
  useEffect(() => {
    try {
      registerSW({ immediate: true });
    } catch {
      // safe fallback in environments without SW support
    }
  }, []);

  const refreshStorageState = useCallback(async () => {
    const [statuses, audioList] = await Promise.all([
      getNarrationStatuses(),
      listCachedAudio(),
    ]);
    setStorageStatuses(statuses);
    setCachedAudio(audioList);
  }, []);

  useEffect(() => {
    void refreshStorageState();
  }, [refreshStorageState]);

  // Load narration text into memory & IndexedDB
  const loadNarration = useCallback(
    async (target: NarrationId) => {
      if (isNarrationLoadedInMemory(target)) {
        setNarrationLoadedFlags((prev) => ({ ...prev, [target]: true }));
        return;
      }
      setNarrationErrors((prev) => ({ ...prev, [target]: undefined }));
      setNarrationProgress((prev) => ({ ...prev, [target]: 5 }));
      try {
        await ensureNarrationLoaded(target, (pct) => {
          setNarrationProgress((prev) => ({ ...prev, [target]: pct }));
        });
        setNarrationLoadedFlags((prev) => ({ ...prev, [target]: true }));
        setNarrationProgress((prev) => {
          const copy = { ...prev };
          delete copy[target];
          return copy;
        });
        void refreshStorageState();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to download Mushaf edition.';
        setNarrationErrors((prev) => ({ ...prev, [target]: msg }));
        setNarrationProgress((prev) => {
          const copy = { ...prev };
          delete copy[target];
          return copy;
        });
        throw err;
      }
    },
    [refreshStorageState]
  );

  // Automatically load & cache the active narration on mount/switch
  useEffect(() => {
    void loadNarration(narration).catch(() => {
      // Error surfaced politely inside MushafPage
    });
  }, [narration, loadNarration]);

  // Compute current page(s) for single or RTL two-page spread
  // In an open Medina Mushaf (RTL): odd page sits on the RIGHT, even page sits on the LEFT.
  const rightPageNum = spreadMode ? (page % 2 === 1 ? page : page - 1) : page;
  const leftPageNum = spreadMode ? Math.min(604, rightPageNum + 1) : null;

  const rightAyahs = useMemo(
    () => getCachedPageAyahs(narration, rightPageNum),
    [narration, rightPageNum, narrationLoadedFlags[narration]]
  );
  const leftAyahs = useMemo(
    () =>
      leftPageNum && leftPageNum !== rightPageNum
        ? getCachedPageAyahs(narration, leftPageNum)
        : null,
    [narration, leftPageNum, rightPageNum, narrationLoadedFlags[narration]]
  );

  const pageMeta = useMemo(
    () => getPageMeta(narration, page),
    [narration, page, narrationLoadedFlags[narration]]
  );

  // Navigation helpers
  const goToPage = useCallback(
    (nextPage: number, nextNarration?: NarrationId, highlightKey?: string) => {
      const clamped = Math.min(604, Math.max(1, nextPage));
      setPrefs((prev) => ({
        ...prev,
        page: clamped,
        ...(nextNarration ? { narration: nextNarration } : {}),
      }));
      setView('reader');
      if (highlightKey) {
        setHighlightedAyahKey(highlightKey);
        window.setTimeout(() => setHighlightedAyahKey(null), 4000);
      } else {
        setHighlightedAyahKey(null);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const stepPage = useCallback(
    (direction: 'next' | 'prev') => {
      const step = spreadMode ? 2 : 1;
      setPrefs((prev) => {
        const currentAnchor = spreadMode
          ? prev.page % 2 === 1
            ? prev.page
            : prev.page - 1
          : prev.page;
        const target =
          direction === 'next' ? currentAnchor + step : currentAnchor - step;
        return { ...prev, page: Math.min(604, Math.max(1, target)) };
      });
      setHighlightedAyahKey(null);
    },
    [spreadMode]
  );

  // Keyboard navigation matching RTL Medina Mushaf (ArrowLeft advances to next page)
  useEffect(() => {
    if (view !== 'reader' || selectedAyah || showJumpDialog) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowLeft') stepPage('next');
      if (e.key === 'ArrowRight') stepPage('prev');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, selectedAyah, showJumpDialog, stepPage]);

  // Audio playback lifecycle
  const revokeBlobUrl = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  };

  const loadAndPlaySurah = useCallback(
    async (surahNum: number, reciterObj = activeReciter, autoPlay = true) => {
      const audio = audioRef.current;
      if (!audio) return;

      setShowAudioBar(true);
      setAudioSurahNum(surahNum);
      setPrefs((prev) => ({ ...prev, lastSurah: surahNum }));
      setAudioError(null);
      setIsAudioLoading(true);

      revokeBlobUrl();

      try {
        // Check offline Cache API first so playback works seamlessly offline
        const localUrl = await getCachedAudioUrl(reciterObj, surahNum);
        if (localUrl) {
          blobUrlRef.current = localUrl;
          audio.src = localUrl;
          setIsOfflineAudioSource(true);
        } else {
          if (!navigator.onLine) {
            setIsAudioLoading(false);
            setIsPlaying(false);
            setIsOfflineAudioSource(false);
            setAudioError('Offline: save this surah in the Offline Library to listen without internet.');
            return;
          }
          audio.src = buildSurahAudioUrl(reciterObj, surahNum);
          setIsOfflineAudioSource(false);
        }

        audio.playbackRate = playbackRate;
        audio.load();
        if (autoPlay) {
          await audio.play();
          setIsPlaying(true);
        }
      } catch (err) {
        setIsPlaying(false);
        setAudioError(
          err instanceof Error
            ? 'Could not start playback. Check connection or try another reciter.'
            : 'Playback failed.'
        );
      } finally {
        setIsAudioLoading(false);
      }
    },
    [activeReciter, playbackRate]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    return () => revokeBlobUrl();
  }, []);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    if (!audio.src || audio.src === window.location.href) {
      await loadAndPlaySurah(audioSurahNum, activeReciter, true);
      return;
    }
    try {
      setAudioError(null);
      await audio.play();
      setIsPlaying(true);
    } catch {
      await loadAndPlaySurah(audioSurahNum, activeReciter, true);
    }
  };

  const handleSelectReciter = async (reciterId: string) => {
    const rec = narrationReciters.find((r) => r.id === reciterId);
    if (!rec) return;
    setPrefs((prev) => ({
      ...prev,
      reciters: { ...prev.reciters, [narration]: reciterId },
    }));
    await loadAndPlaySurah(audioSurahNum, rec, isPlaying);
  };

  const handleDownloadSurah = async (surahNum: number) => {
    const surahMeta = findSurahByNumber(surahNum);
    if (!surahMeta) return;
    setOfflineError(null);
    setDownloadingSurahs((prev) => ({ ...prev, [surahNum]: 4 }));
    try {
      await downloadSurahAudioOffline(activeReciter, surahMeta, (pct) => {
        setDownloadingSurahs((prev) => ({ ...prev, [surahNum]: pct }));
      });
      await refreshStorageState();
    } catch (err) {
      setOfflineError(err instanceof Error ? err.message : 'Failed to save audio offline.');
    } finally {
      setDownloadingSurahs((prev) => {
        const copy = { ...prev };
        delete copy[surahNum];
        return copy;
      });
    }
  };

  // Switch narration cleanly
  const handleNarrationChange = (nextNarration: NarrationId) => {
    setPrefs((prev) => ({ ...prev, narration: nextNarration }));
    if (isPlaying) {
      const nextRecs = getRecitersForNarration(nextNarration);
      const nextRec =
        nextRecs.find((r) => r.id === prefs.reciters[nextNarration]) ?? nextRecs[0];
      void loadAndPlaySurah(audioSurahNum, nextRec, true);
    }
  };

  // Bookmarks
  const isPageBookmarked = (pNum: number) =>
    bookmarks.some((b) => b.narration === narration && b.page === pNum && !b.ayah);

  const togglePageBookmark = (pNum: number) => {
    setPrefs((prev) => {
      const exists = prev.bookmarks.find(
        (b) => b.narration === prev.narration && b.page === pNum && !b.ayah
      );
      if (exists) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter((b) => b.id !== exists.id),
        };
      }
      const meta = getPageMeta(prev.narration, pNum);
      const firstSurah = meta.surahs[0];
      const newBm: Bookmark = {
        id: `page-${prev.narration}-${pNum}`,
        narration: prev.narration,
        page: pNum,
        surah: firstSurah.number,
        surahEn: firstSurah.nameEn,
        surahAr: firstSurah.nameAr,
        createdAt: Date.now(),
      };
      return { ...prev, bookmarks: [newBm, ...prev.bookmarks] };
    });
  };

  const toggleAyahBookmark = (ayah: AyahRecord) => {
    const id = `ayah-${narration}-${ayah.surah}-${ayah.ayah}`;
    setPrefs((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === id);
      if (exists) {
        return { ...prev, bookmarks: prev.bookmarks.filter((b) => b.id !== id) };
      }
      const newBm: Bookmark = {
        id,
        narration: prev.narration,
        page: ayah.page,
        surah: ayah.surah,
        surahEn: ayah.surahEn,
        surahAr: ayah.surahAr,
        ayah: ayah.ayah,
        snippet: ayah.text,
        createdAt: Date.now(),
      };
      return { ...prev, bookmarks: [newBm, ...prev.bookmarks] };
    });
  };

  const cycleTheme = () => {
    const order: ReadingTheme[] = ['paper', 'sepia', 'night'];
    const idx = order.indexOf(theme);
    setPrefs((prev) => ({ ...prev, theme: order[(idx + 1) % order.length] }));
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5];
    const idx = speeds.indexOf(playbackRate);
    setPlaybackRate(speeds[(idx + 1) % speeds.length]);
  };

  // Touch swipe handlers on reader canvas
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      // RTL Mushaf: swipe right-to-left (dx < 0) goes back, left-to-right (dx > 0) turns to next page
      if (dx > 0) stepPage('next');
      else stepPage('prev');
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpValue, 10);
    if (num >= 1 && num <= 604) {
      goToPage(num);
      setShowJumpDialog(false);
      setJumpValue('');
    }
  };

  const restartCurrentAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    void audio.play();
  };

  const activeInfo = NARRATIONS[narration];
  const currentSurahOnPage = pageMeta.surahs[0]?.number ?? 1;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-ink)] transition-colors duration-200">
      {/* Hidden native audio element */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          if (repeatSurah) {
            restartCurrentAudio();
          } else if (audioSurahNum < 114) {
            void loadAndPlaySurah(audioSurahNum + 1, activeReciter, true);
          } else {
            setIsPlaying(false);
          }
        }}
        onError={() => {
          setIsPlaying(false);
          setIsAudioLoading(false);
          if (!navigator.onLine) {
            setAudioError('Offline: save this surah for offline listening.');
          } else {
            setAudioError('Unable to stream audio right now. Try switching reciter.');
          }
        }}
      />

      {/* Top Navigation Bar — Clean 3-zone single-row contract */}
      <header
        className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-toolbar)' }}
      >
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setView('reader')}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mushaf Al-Madinah
          </button>

          {/* Zone 2: Clean single-line text navigation (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary">
            {(
              [
                { id: 'reader', label: 'Reader' },
                { id: 'index', label: 'Index' },
                { id: 'search', label: 'Search' },
                { id: 'offline', label: 'Offline' },
              ] as { id: ViewTab; label: string }[]
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] text-[var(--text-ink)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!showAudioBar) {
                  setShowAudioBar(true);
                } else {
                  void loadAndPlaySurah(currentSurahOnPage, activeReciter, true);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{isPlaying ? 'Playing' : 'Recite'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {view === 'reader' && (
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-3 pb-36">
            {/* Reader Workspace Toolbar */}
            <div className="max-w-[1260px] mx-auto flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-[var(--border-hairline)]">
              {/* Narration Switcher: Hafs / Warsh / Qaloon */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-elevated)]"
                role="tablist"
                aria-label="Quran narration"
              >
                {NARRATION_ORDER.map((id) => {
                  const n = NARRATIONS[id];
                  const active = id === narration;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleNarrationChange(id)}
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

              {/* Quiet Metadata & Reading Controls */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-[var(--text-secondary)]">
                <button
                  type="button"
                  onClick={() => {
                    setJumpValue(String(page));
                    setShowJumpDialog(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 hover:text-[var(--text-ink)] tabular-nums cursor-pointer whitespace-nowrap"
                >
                  <span>Page {page} / 604</span>
                  <span aria-hidden="true">·</span>
                  <span>Juz {pageMeta.juz}</span>
                </button>

                {/* Two-page spread toggle on desktop */}
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, spreadMode: !p.spreadMode }))}
                  className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 h-8 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    spreadMode
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-ink)]'
                  }`}
                  title="Toggle two-page spread"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{spreadMode ? 'Spread' : 'Single'}</span>
                </button>

                {/* Font scale */}
                <div className="inline-flex items-center border border-[var(--border-hairline)] rounded overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((p) => ({ ...p, fontSizePx: Math.max(18, p.fontSizePx - 2) }))
                    }
                    aria-label="Decrease Arabic font size"
                    className="w-8 h-8 inline-flex items-center justify-center hover:bg-[var(--accent-gold-soft)] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-[11px] tabular-nums border-x border-[var(--border-hairline)] select-none">
                    {fontSizePx}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((p) => ({ ...p, fontSizePx: Math.min(40, p.fontSizePx + 2) }))
                    }
                    aria-label="Increase Arabic font size"
                    className="w-8 h-8 inline-flex items-center justify-center hover:bg-[var(--accent-gold-soft)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Theme switcher: Paper / Sepia / Night */}
                <button
                  type="button"
                  onClick={cycleTheme}
                  aria-label={`Switch reading theme (current: ${theme})`}
                  title="Switch theme: Paper, Sepia, Night"
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer capitalize whitespace-nowrap"
                >
                  {theme === 'night' ? (
                    <Moon className="w-3.5 h-3.5" />
                  ) : (
                    <Sun className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{theme}</span>
                </button>

                <PWAInstallButton variant="compact" />
              </div>
            </div>

            {/* Subtle offline banner only when actually offline */}
            {!isOnline && (
              <div className="max-w-[740px] mx-auto mb-3 px-3 py-2 text-xs flex items-center justify-center gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span>Offline mode — displaying saved Mushaf pages and audio</span>
              </div>
            )}

            {/* Mushaf Page Stage with side RTL Turn Arrows */}
            <div
              className="relative flex items-center justify-center gap-2 sm:gap-5"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {/* Left arrow advances forward in RTL Mushaf (next page) */}
              <button
                type="button"
                onClick={() => stepPage('next')}
                disabled={(spreadMode && leftPageNum ? leftPageNum : page) >= 604}
                aria-label="Next page"
                title="Next page (Left Arrow)"
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-leaf)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)] disabled:opacity-30 transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Page or RTL Two-Page Spread */}
              {spreadMode && leftPageNum && leftPageNum !== rightPageNum ? (
                <div className="flex-1 max-w-[1260px] grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
                  {/* Visual LEFT = higher page number (even page) */}
                  <MushafPage
                    narration={narration}
                    pageNumber={leftPageNum}
                    ayahs={leftAyahs}
                    loading={narrationProgress[narration] !== undefined}
                    loadProgress={narrationProgress[narration] ?? 0}
                    error={narrationErrors[narration] ?? null}
                    fontSizePx={fontSizePx}
                    isBookmarked={isPageBookmarked(leftPageNum)}
                    activeAyahKey={
                      selectedAyah ? `${selectedAyah.surah}:${selectedAyah.ayah}` : null
                    }
                    highlightedAyahKey={highlightedAyahKey}
                    isOffline={!isOnline}
                    isSpread
                    onSelectAyah={setSelectedAyah}
                    onToggleBookmark={() => togglePageBookmark(leftPageNum)}
                    onOpenOffline={() => setView('offline')}
                    onRetryLoad={() => void loadNarration(narration)}
                    onJumpToPageClick={() => {
                      setJumpValue(String(leftPageNum));
                      setShowJumpDialog(true);
                    }}
                  />
                  {/* Visual RIGHT = lower page number (odd page) */}
                  <MushafPage
                    narration={narration}
                    pageNumber={rightPageNum}
                    ayahs={rightAyahs}
                    loading={narrationProgress[narration] !== undefined}
                    loadProgress={narrationProgress[narration] ?? 0}
                    error={narrationErrors[narration] ?? null}
                    fontSizePx={fontSizePx}
                    isBookmarked={isPageBookmarked(rightPageNum)}
                    activeAyahKey={
                      selectedAyah ? `${selectedAyah.surah}:${selectedAyah.ayah}` : null
                    }
                    highlightedAyahKey={highlightedAyahKey}
                    isOffline={!isOnline}
                    isSpread
                    onSelectAyah={setSelectedAyah}
                    onToggleBookmark={() => togglePageBookmark(rightPageNum)}
                    onOpenOffline={() => setView('offline')}
                    onRetryLoad={() => void loadNarration(narration)}
                    onJumpToPageClick={() => {
                      setJumpValue(String(rightPageNum));
                      setShowJumpDialog(true);
                    }}
                  />
                </div>
              ) : (
                <div className="flex-1 w-full max-w-[740px]">
                  <MushafPage
                    narration={narration}
                    pageNumber={rightPageNum}
                    ayahs={rightAyahs}
                    loading={narrationProgress[narration] !== undefined}
                    loadProgress={narrationProgress[narration] ?? 0}
                    error={narrationErrors[narration] ?? null}
                    fontSizePx={fontSizePx}
                    isBookmarked={isPageBookmarked(rightPageNum)}
                    activeAyahKey={
                      selectedAyah ? `${selectedAyah.surah}:${selectedAyah.ayah}` : null
                    }
                    highlightedAyahKey={highlightedAyahKey}
                    isOffline={!isOnline}
                    onSelectAyah={setSelectedAyah}
                    onToggleBookmark={() => togglePageBookmark(rightPageNum)}
                    onOpenOffline={() => setView('offline')}
                    onRetryLoad={() => void loadNarration(narration)}
                    onJumpToPageClick={() => {
                      setJumpValue(String(rightPageNum));
                      setShowJumpDialog(true);
                    }}
                  />
                </div>
              )}

              {/* Right arrow goes back in RTL Mushaf (previous page) */}
              <button
                type="button"
                onClick={() => stepPage('prev')}
                disabled={rightPageNum <= 1}
                aria-label="Previous page"
                title="Previous page (Right Arrow)"
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-leaf)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)] disabled:opacity-30 transition-colors cursor-pointer shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Page Turn Bar */}
            <div className="flex sm:hidden items-center justify-between gap-3 max-w-[740px] mx-auto mt-3">
              <button
                type="button"
                onClick={() => stepPage('next')}
                disabled={rightPageNum >= 604}
                className="flex-1 h-11 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-leaf)] text-[var(--text-ink)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Next Page
              </button>
              <button
                type="button"
                onClick={() => {
                  setJumpValue(String(rightPageNum));
                  setShowJumpDialog(true);
                }}
                className="px-4 h-11 text-xs font-medium tabular-nums rounded-md border border-[var(--border-hairline)] bg-[var(--bg-leaf)] text-[var(--text-ink)] cursor-pointer"
              >
                {rightPageNum} / 604
              </button>
              <button
                type="button"
                onClick={() => stepPage('prev')}
                disabled={rightPageNum <= 1}
                className="flex-1 h-11 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-leaf)] text-[var(--text-ink)] disabled:opacity-35 cursor-pointer"
              >
                Prev Page
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Subtle narration caption */}
            <p className="text-center text-xs text-[var(--text-muted)] mt-5">
              {activeInfo.fullTitleEn} · {activeInfo.imamNote} · Tap any verse to bookmark, copy, or compare across narrations
            </p>
          </div>
        )}

        {view === 'index' && (
          <IndexView
            narration={narration}
            bookmarks={bookmarks}
            cachedSurahNumbers={cachedSurahNumbersForReciter}
            downloadingSurahs={downloadingSurahs}
            onOpenPage={goToPage}
            onPlaySurah={(sNum) => void loadAndPlaySurah(sNum, activeReciter, true)}
            onDownloadSurah={(sNum) => void handleDownloadSurah(sNum)}
            onRemoveBookmark={(id) =>
              setPrefs((prev) => ({
                ...prev,
                bookmarks: prev.bookmarks.filter((b) => b.id !== id),
              }))
            }
          />
        )}

        {view === 'search' && (
          <SearchView
            narration={narration}
            narrationLoaded={narrationLoadedFlags[narration]}
            loadProgress={narrationProgress[narration] ?? 0}
            loading={narrationProgress[narration] !== undefined}
            onChangeNarration={handleNarrationChange}
            onEnsureLoaded={(n) => void loadNarration(n).catch(() => {})}
            onSelectResult={(p, key) => goToPage(p, narration, key)}
          />
        )}

        {view === 'offline' && (
          <OfflineView
            narration={narration}
            activeReciter={activeReciter}
            statuses={storageStatuses}
            narrationProgress={narrationProgress}
            cachedAudio={cachedAudio}
            downloadingSurahs={downloadingSurahs}
            error={offlineError}
            onDownloadNarration={(n) => {
              setOfflineError(null);
              void loadNarration(n).catch((e) =>
                setOfflineError(e instanceof Error ? e.message : 'Download failed.')
              );
            }}
            onDeleteNarration={(n) => {
              void deleteNarrationFromDB(n).then(() => {
                setNarrationLoadedFlags((prev) => ({ ...prev, [n]: false }));
                void refreshStorageState();
              });
            }}
            onDownloadAllNarrations={() => {
              setOfflineError(null);
              void Promise.allSettled(NARRATION_ORDER.map((n) => loadNarration(n))).then(() =>
                refreshStorageState()
              );
            }}
            onDownloadSurahAudio={(sNum) => void handleDownloadSurah(sNum)}
            onPlayCachedEntry={(entry) => {
              const rec = RECITERS.find((r) => r.id === entry.reciterId) ?? activeReciter;
              setPrefs((prev) => ({
                ...prev,
                narration: entry.narration,
                reciters: { ...prev.reciters, [entry.narration]: rec.id },
              }));
              void loadAndPlaySurah(entry.surah, rec, true);
            }}
            onDeleteCachedEntry={(entry) => {
              void removeCachedAudio(entry).then(() => refreshStorageState());
            }}
          />
        )}
      </main>

      {/* Docked Recitation Audio Player */}
      {showAudioBar && (
        <AudioPlayerBar
          narration={narration}
          surah={activeSurahMeta}
          reciter={activeReciter}
          reciters={narrationReciters}
          isPlaying={isPlaying}
          isLoading={isAudioLoading}
          isOfflineSource={isOfflineAudioSource}
          isCached={cachedSurahNumbersForReciter.has(activeSurahMeta.number)}
          downloadProgress={downloadingSurahs[activeSurahMeta.number] ?? null}
          currentTime={currentTime}
          duration={duration}
          playbackRate={playbackRate}
          repeat={repeatSurah}
          audioError={audioError}
          onTogglePlay={() => void handleTogglePlay()}
          onSeek={(t) => {
            if (audioRef.current) {
              audioRef.current.currentTime = t;
              setCurrentTime(t);
            }
          }}
          onPrevSurah={() => {
            if (audioSurahNum > 1) {
              void loadAndPlaySurah(audioSurahNum - 1, activeReciter, isPlaying);
            }
          }}
          onNextSurah={() => {
            if (audioSurahNum < 114) {
              void loadAndPlaySurah(audioSurahNum + 1, activeReciter, isPlaying);
            }
          }}
          onSelectReciter={(id) => void handleSelectReciter(id)}
          onCycleSpeed={cycleSpeed}
          onToggleRepeat={() => setRepeatSurah((r) => !r)}
          onDownloadCurrent={() => void handleDownloadSurah(activeSurahMeta.number)}
          onClose={() => {
            if (isPlaying && audioRef.current) {
              audioRef.current.pause();
              setIsPlaying(false);
            }
            setShowAudioBar(false);
          }}
        />
      )}

      {/* Mobile Bottom Tab Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-[var(--border-hairline)] backdrop-blur-md grid grid-cols-4 items-center"
        style={{ backgroundColor: 'var(--bg-toolbar)' }}
        aria-label="Mobile navigation"
      >
        {(
          [
            { id: 'reader', label: 'Reader', Icon: BookOpen },
            { id: 'index', label: 'Index', Icon: List },
            { id: 'search', label: 'Search', Icon: Search },
            { id: 'offline', label: 'Offline', Icon: Download },
          ] as { id: ViewTab; label: string; Icon: React.FC<{ className?: string }> }[]
        ).map(({ id, label, Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Ayah Action & Cross-Narration Comparison Modal */}
      <AyahActionModal
        ayah={selectedAyah}
        activeNarration={narration}
        isBookmarked={
          selectedAyah
            ? bookmarks.some(
                (b) => b.id === `ayah-${narration}-${selectedAyah.surah}-${selectedAyah.ayah}`
              )
            : false
        }
        onClose={() => setSelectedAyah(null)}
        onToggleBookmark={toggleAyahBookmark}
        onPlaySurah={(sNum) => void loadAndPlaySurah(sNum, activeReciter, true)}
      />

      {/* Quick Go-To Page Dialog */}
      {showJumpDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowJumpDialog(false)}
        >
          <form
            onSubmit={handleJumpSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-xl bg-[var(--bg-leaf)] border border-[var(--border-hairline)] p-6 shadow-2xl"
          >
            <h2 className="font-display text-2xl font-semibold text-[var(--text-ink)]">
              Go to Page
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Enter a Medina Mushaf page number between 1 and 604.
            </p>
            <input
              type="number"
              min={1}
              max={604}
              autoFocus
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              className="mt-4 w-full h-11 px-3 text-base tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md text-[var(--text-ink)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowJumpDialog(false)}
                className="px-3.5 py-2 text-xs font-medium rounded-md text-[var(--text-secondary)] hover:text-[var(--text-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                Open Page
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
