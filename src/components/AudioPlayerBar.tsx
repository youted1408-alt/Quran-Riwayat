import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { NARRATIONS } from '../constants';
import { NarrationId, Reciter, SurahMeta } from '../types';
import { formatTime } from '../utils/arabic';

interface AudioPlayerBarProps {
  narration: NarrationId;
  surah: SurahMeta;
  reciter: Reciter;
  reciters: Reciter[];
  isPlaying: boolean;
  isLoading: boolean;
  isOfflineSource: boolean;
  isCached: boolean;
  downloadProgress: number | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeat: boolean;
  audioError: string | null;
  expandedMobile?: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onPrevSurah: () => void;
  onNextSurah: () => void;
  onSelectReciter: (reciterId: string) => void;
  onCycleSpeed: () => void;
  onToggleRepeat: () => void;
  onDownloadCurrent: () => void;
  onClose?: () => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  narration,
  surah,
  reciter,
  reciters,
  isPlaying,
  isLoading,
  isOfflineSource,
  isCached,
  downloadProgress,
  currentTime,
  duration,
  playbackRate,
  repeat,
  audioError,
  onTogglePlay,
  onSeek,
  onPrevSurah,
  onNextSurah,
  onSelectReciter,
  onCycleSpeed,
  onToggleRepeat,
  onDownloadCurrent,
  onClose,
}) => {
  const [showReciterMenu, setShowReciterMenu] = useState(false);
  const info = NARRATIONS[narration];

  return (
    <div
      className="fixed bottom-14 md:bottom-0 left-0 right-0 z-30 border-t border-[var(--border-hairline)] backdrop-blur-md"
      style={{ backgroundColor: 'var(--bg-toolbar)' }}
    >
      {/* Reciter Switcher Popover */}
      {showReciterMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowReciterMenu(false)}
          aria-hidden="true"
        />
      )}
      {showReciterMenu && (
        <div className="absolute bottom-full left-3 right-3 sm:left-auto sm:right-6 sm:w-80 mb-2 z-50 bg-[var(--bg-leaf)] border border-[var(--border-hairline)] rounded-lg shadow-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Reciters · {info.fullTitleEn}
            </span>
            <button
              type="button"
              onClick={() => setShowReciterMenu(false)}
              className="text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
              aria-label="Close reciter menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {reciters.map((r) => {
              const active = r.id === reciter.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onSelectReciter(r.id);
                    setShowReciterMenu(false);
                  }}
                  className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'hover:bg-[var(--accent-gold-soft)] text-[var(--text-ink)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{r.nameEn}</div>
                    <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 mt-0.5">
                      <span dir="rtl">{r.nameAr}</span>
                      <span aria-hidden="true">·</span>
                      <span>{r.origin}</span>
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-2 flex flex-col gap-1.5">
        {audioError && (
          <div className="text-[11px] text-amber-800 dark:text-amber-300 truncate text-center sm:text-left">
            {audioError}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          {/* Left: Surah & Reciter */}
          <div className="flex items-center gap-3 min-w-0 flex-1 sm:flex-none sm:w-64 lg:w-72">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isLoading && !isPlaying}
              aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
              className="w-9 h-9 rounded-full bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoading && !isPlaying ? (
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" fill="currentColor" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-ink)] leading-tight truncate">
                <span className="truncate">{surah.nameEn}</span>
                <span className="text-[var(--text-muted)] text-xs hidden sm:inline" dir="rtl">
                  {surah.nameAr}
                </span>
                {isOfflineSource && (
                  <span className="text-[10px] text-[var(--accent-primary)] font-medium whitespace-nowrap">
                    · Offline
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowReciterMenu((prev) => !prev)}
                className="flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-ink)] transition-colors truncate max-w-full cursor-pointer mt-0.5"
              >
                <span className="truncate">{reciter.nameEn}</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </button>
            </div>
          </div>

          {/* Center: Transport & Scrubber (Desktop/Tablet) */}
          <div className="hidden md:flex flex-1 flex-col items-center gap-1 max-w-xl">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onPrevSurah}
                disabled={surah.number <= 1}
                aria-label="Previous surah"
                className="text-[var(--text-secondary)] hover:text-[var(--text-ink)] disabled:opacity-35 transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleRepeat}
                aria-label={repeat ? 'Disable repeat surah' : 'Repeat surah'}
                title={repeat ? 'Repeat enabled' : 'Repeat surah'}
                className={`transition-colors cursor-pointer ${
                  repeat ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onNextSurah}
                disabled={surah.number >= 114}
                aria-label="Next surah"
                className="text-[var(--text-secondary)] hover:text-[var(--text-ink)] disabled:opacity-35 transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full flex items-center gap-2.5 text-[11px] text-[var(--text-muted)] tabular-nums">
              <span className="w-10 text-right">{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.5}
                value={duration > 0 ? Math.min(currentTime, duration) : 0}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek audio position"
                className="audio-scrubber flex-1"
              />
              <span className="w-10">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right: Speed, Offline Save & Reciter Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onCycleSpeed}
              title="Change playback speed"
              className="hidden sm:inline-flex items-center justify-center px-2 h-8 text-xs font-medium tabular-nums rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {playbackRate}×
            </button>

            <button
              type="button"
              onClick={onPrevSurah}
              disabled={surah.number <= 1}
              aria-label="Previous surah"
              className="md:hidden w-8 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNextSurah}
              disabled={surah.number >= 114}
              aria-label="Next surah"
              className="md:hidden w-8 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onDownloadCurrent}
              disabled={downloadProgress !== null}
              title={isCached ? 'Saved for offline listening' : 'Save this surah for offline listening'}
              className={`inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                isCached
                  ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)]'
              }`}
            >
              {downloadProgress !== null ? (
                <span className="tabular-nums">{downloadProgress}%</span>
              ) : isCached ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Saved</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Save Offline</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowReciterMenu((prev) => !prev)}
              aria-label="Choose reciter"
              className="hidden sm:inline-flex md:hidden items-center justify-center w-8 h-8 rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Hide audio bar"
                className="w-8 h-8 inline-flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
