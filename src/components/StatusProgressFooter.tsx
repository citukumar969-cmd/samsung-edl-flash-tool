import type { ProgressSnapshot } from '../types/edl';

interface StatusProgressFooterProps {
  progress: ProgressSnapshot;
  busy: boolean;
  readyText: string;
  connectedCount: number;
  elapsedMs: number;
}

function formatElapsed(ms: number): string {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${secs < 10 ? '0' : ''}${secs.toFixed(1)}`;
}

export function StatusProgressFooter({
  progress,
  busy,
  readyText,
  connectedCount,
  elapsedMs,
}: StatusProgressFooterProps) {
  return (
    <footer className="shrink-0 bg-[#15181e] border-t border-[#282e39]">
      {/* Dual Progress Bars */}
      <div className="px-4 py-2.5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#a4aebf] font-medium truncate">
              Overall Progress
              {progress.overallLabel && (
                <span className="text-[#6f7b90] font-normal">
                  {' '}
                  · {progress.overallLabel}
                </span>
              )}
            </span>
            <span className="font-mono text-[#e5e8ee] tabular-nums shrink-0">
              {progress.overallPct}%
            </span>
          </div>
          <div className="h-2 w-full rounded-[3px] bg-[#0e1116] border border-[#232934] overflow-hidden">
            <div
              className={`h-full rounded-[2px] transition-all duration-150 ${
                progress.overallPct === 100 && !busy
                  ? 'bg-emerald-500'
                  : 'bg-[#2f70e0]'
              } ${busy ? 'progress-stripes' : ''}`}
              style={{ width: `${progress.overallPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#a4aebf] font-medium truncate">
              Current Partition Progress
              {progress.partitionLabel && (
                <span className="text-[#6f7b90] font-normal font-mono">
                  {' '}
                  · {progress.partitionLabel}
                </span>
              )}
            </span>
            <span className="font-mono text-[#e5e8ee] tabular-nums shrink-0">
              {progress.partitionPct}%
            </span>
          </div>
          <div className="h-2 w-full rounded-[3px] bg-[#0e1116] border border-[#232934] overflow-hidden">
            <div
              className={`h-full rounded-[2px] transition-all duration-150 ${
                progress.partitionPct === 100 && !busy
                  ? 'bg-emerald-500'
                  : 'bg-[#38bdf8]'
              } ${busy ? 'progress-stripes' : ''}`}
              style={{ width: `${progress.partitionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 h-7 border-t border-[#212731] bg-[#12151a] text-[11px] text-[#8d97a8]">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span
            className={`font-medium truncate ${
              busy ? 'text-[#7ab3ff]' : 'text-[#b9c2d0]'
            }`}
          >
            {readyText}
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
          <span className="text-[#a6b0c0]">
            {connectedCount} {connectedCount === 1 ? 'device' : 'devices'} connected
          </span>
          <span aria-hidden="true" className="text-[#353d4b]">
            |
          </span>
          <span>Elapsed {formatElapsed(elapsedMs)}</span>
          <span aria-hidden="true" className="text-[#353d4b]">
            |
          </span>
          <span className={progress.speedMBps > 0 ? 'text-emerald-400' : 'text-[#8d97a8]'}>
            {progress.speedMBps.toFixed(1)} MB/s
          </span>
        </div>
      </div>
    </footer>
  );
}
