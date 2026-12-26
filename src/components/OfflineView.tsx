import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  Play,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  NARRATION_ORDER,
  NARRATIONS,
  POPULAR_OFFLINE_SURAHS,
} from '../constants';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getStorageUsageEstimate } from '../services/audioCache';
import { SURAHS } from '../services/mushafStore';
import {
  CachedAudioEntry,
  NarrationId,
  NarrationStorageStatus,
  Reciter,
} from '../types';
import { formatBytes } from '../utils/arabic';
import { PWAInstallButton } from './PWAInstallButton';

interface OfflineViewProps {
  narration: NarrationId;
  activeReciter: Reciter;
  statuses: NarrationStorageStatus[];
  narrationProgress: Partial<Record<NarrationId, number>>;
  cachedAudio: CachedAudioEntry[];
  downloadingSurahs: Record<number, number>;
  error: string | null;
  onDownloadNarration: (n: NarrationId) => void;
  onDeleteNarration: (n: NarrationId) => void;
  onDownloadAllNarrations: () => void;
  onDownloadSurahAudio: (surahNumber: number) => void;
  onPlayCachedEntry: (entry: CachedAudioEntry) => void;
  onDeleteCachedEntry: (entry: CachedAudioEntry) => void;
}

export const OfflineView: React.FC<OfflineViewProps> = ({
  narration,
  activeReciter,
  statuses,
  narrationProgress,
  cachedAudio,
  downloadingSurahs,
  error,
  onDownloadNarration,
  onDeleteNarration,
  onDownloadAllNarrations,
  onDownloadSurahAudio,
  onPlayCachedEntry,
  onDeleteCachedEntry,
}) => {
  const isOnline = useOnlineStatus();
  const [estimate, setEstimate] = useState<{ used: number; quota: number } | null>(null);

  useEffect(() => {
    void getStorageUsageEstimate().then(setEstimate);
  }, [statuses, cachedAudio]);

  const totalTextBytes = statuses.reduce((acc, s) => acc + s.sizeBytes, 0);
  const totalAudioBytes = cachedAudio.reduce((acc, a) => acc + a.sizeBytes, 0);
  const allTextsCached = statuses.length > 0 && statuses.every((s) => s.cached);

  const popularSurahs = POPULAR_OFFLINE_SURAHS.map((num) =>
    SURAHS.find((s) => s.number === num)!
  ).filter(Boolean);

  const cachedForActiveReciter = new Set(
    cachedAudio.filter((a) => a.reciterId === activeReciter.id).map((a) => a.surah)
  );

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-36 space-y-10">
      {/* Header & Connectivity */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-ink)] tracking-tight">
            Offline Library
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Download complete Mushaf texts, fonts, and surah recitations to read and listen without internet access.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isOnline ? 'text-[var(--accent-primary)]' : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline Mode'}
          </span>
          <PWAInstallButton variant="primary" />
        </div>
      </div>

      {error && (
        <div className="p-3.5 text-xs rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* Storage Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-8 border-b border-[var(--border-hairline)]">
        <div>
          <div className="text-xs text-[var(--text-muted)]">Mushaf Texts Saved</div>
          <div className="font-display text-3xl font-semibold text-[var(--text-ink)] tabular-nums mt-1">
            {statuses.filter((s) => s.cached).length} / 3
          </div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
            {formatBytes(totalTextBytes)} in IndexedDB
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--text-muted)]">Audio Recitations</div>
          <div className="font-display text-3xl font-semibold text-[var(--text-ink)] tabular-nums mt-1">
            {cachedAudio.length}
          </div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
            {formatBytes(totalAudioBytes)} cached locally
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5" />
            Browser Storage
          </div>
          <div className="font-display text-3xl font-semibold text-[var(--text-ink)] tabular-nums mt-1">
            {estimate ? formatBytes(estimate.used) : formatBytes(totalTextBytes + totalAudioBytes)}
          </div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
            {estimate && estimate.quota > 0
              ? `of ${formatBytes(estimate.quota)} available`
              : 'Persisted on this device'}
          </div>
        </div>
      </div>

      {/* Mushaf Texts Section */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--text-ink)]">
              Medina Mushaf Editions
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Includes all 604 pages, authentic King Fahd Complex fonts, and full Arabic search index.
            </p>
          </div>
          {!allTextsCached && (
            <button
              type="button"
              onClick={onDownloadAllNarrations}
              disabled={!isOnline}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download All 3 Editions
            </button>
          )}
        </div>

        <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
          {NARRATION_ORDER.map((id) => {
            const info = NARRATIONS[id];
            const status = statuses.find((s) => s.narration === id);
            const prog = narrationProgress[id];
            const isCached = Boolean(status?.cached);
            const isDownloading = prog !== undefined && prog < 100;

            return (
              <div key={id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-base font-semibold text-[var(--text-ink)]">
                      {info.fullTitleEn}
                    </span>
                    <span dir="rtl" className={`${info.fontClass} text-lg text-[var(--accent-primary)] dark:text-[var(--accent-gold)]`}>
                      {info.labelAr}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                    {info.imamNote} · {isCached ? formatBytes(status!.sizeBytes) : `~${info.approxSizeLabel}`}
                  </div>
                  {isDownloading && (
                    <div className="w-48 h-1.5 mt-2 rounded-full bg-[var(--border-hairline)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent-primary)] transition-all duration-150"
                        style={{ width: `${Math.max(5, prog)}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isCached ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] px-2">
                        <Check className="w-3.5 h-3.5" />
                        Ready offline
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteNarration(id)}
                        aria-label={`Remove ${info.labelEn} offline copy`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-red-700 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDownloadNarration(id)}
                      disabled={isDownloading || !isOnline}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isDownloading ? `Downloading ${prog}%` : 'Download'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Audio Downloads for Current Reciter */}
      <div>
        <div className="mb-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-ink)]">
            Save Recitations Offline
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Active reciter: <span className="font-medium text-[var(--text-ink)]">{activeReciter.nameEn}</span> ({NARRATIONS[narration].fullTitleEn}). Save individual surahs for offline listening, or download any of the 114 surahs from the Index tab.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-[var(--border-hairline)]">
          {popularSurahs.map((surah) => {
            const isSaved = cachedForActiveReciter.has(surah.number);
            const prog = downloadingSurahs[surah.number];
            return (
              <div
                key={surah.number}
                className="py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium text-[var(--text-ink)] tabular-nums">
                      {surah.number}. {surah.nameEn}
                    </span>
                    <span dir="rtl" className="text-sm text-[var(--text-muted)]">
                      {surah.nameAr}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadSurahAudio(surah.number)}
                  disabled={isSaved || prog !== undefined || !isOnline}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:cursor-default ${
                    isSaved
                      ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--accent-gold-soft)] disabled:opacity-50'
                  }`}
                >
                  {prog !== undefined ? (
                    <span className="tabular-nums">{prog}%</span>
                  ) : isSaved ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Save
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cached Audio List */}
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--text-ink)] mb-4">
          Downloaded Audio ({cachedAudio.length})
        </h2>
        {cachedAudio.length === 0 ? (
          <div className="py-8 border-t border-b border-[var(--border-hairline)] text-sm text-[var(--text-secondary)] text-center">
            No surah recordings saved offline yet. Tap &ldquo;Save&rdquo; above or in the audio bar while listening.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {cachedAudio.map((entry) => (
              <div key={entry.key} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-ink)] truncate">
                    {entry.surah}. {entry.surahEn} <span dir="rtl" className="text-[var(--text-muted)] font-normal">{entry.surahAr}</span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5 truncate">
                    {entry.reciterNameEn} · {NARRATIONS[entry.narration].labelEn} · {formatBytes(entry.sizeBytes)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayCachedEntry(entry)}
                    aria-label={`Play offline ${entry.surahEn}`}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCachedEntry(entry)}
                    aria-label={`Delete offline ${entry.surahEn}`}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-red-700 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
