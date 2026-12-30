import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Terminal,
  TableProperties,
  ListChecks,
  Search,
  Copy,
  Download,
  Trash2,
  Check,
  Eye,
  Lock,
} from 'lucide-react';
import type {
  ConsoleLogEntry,
  LogLevel,
  OperationRecord,
  PartitionEntry,
} from '../types/edl';

export type RightPanelTab = 'console' | 'partitions' | 'operations';

interface ConsolePartitionPanelProps {
  activeTab: RightPanelTab;
  onTabChange: (tab: RightPanelTab) => void;
  logs: ConsoleLogEntry[];
  onClearLogs: () => void;
  onExportLogs: () => void;
  partitions: PartitionEntry[];
  selectedPartitionIds: string[];
  onTogglePartitionSelect: (id: string) => void;
  onToggleSelectAllVisible: (visibleIds: string[]) => void;
  onInspectHex: (partition: PartitionEntry) => void;
  onEraseSelected: () => void;
  onBackupSelected: () => void;
  operations: OperationRecord[];
  onClearOperations: () => void;
  busy: boolean;
}

const LOG_LEVEL_CLASS: Record<LogLevel, string> = {
  INFO: 'text-[#b7c0d0]',
  OK: 'text-emerald-400',
  SUCCESS: 'text-emerald-300 font-medium',
  PROGRESS: 'text-[#6cb2ff]',
  WARN: 'text-amber-300',
  ERROR: 'text-red-400 font-medium',
};

const PARTITION_STATUS_CLASS: Record<PartitionEntry['status'], string> = {
  READY: 'text-[#9aa4b4]',
  VERIFIED: 'text-emerald-400',
  FLASHING: 'text-[#60a5fa] font-semibold',
  WRITTEN: 'text-emerald-300 font-medium',
  'BACKED UP': 'text-sky-300',
  ERASED: 'text-amber-300',
  PROTECTED: 'text-amber-400/90',
};

export function ConsolePartitionPanel({
  activeTab,
  onTabChange,
  logs,
  onClearLogs,
  onExportLogs,
  partitions,
  selectedPartitionIds,
  onTogglePartitionSelect,
  onToggleSelectAllVisible,
  onInspectHex,
  onEraseSelected,
  onBackupSelected,
  operations,
  onClearOperations,
  busy,
}: ConsolePartitionPanelProps) {
  const [logFilter, setLogFilter] = useState<'ALL' | 'OK' | 'WARN' | 'ERROR'>('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [copied, setCopied] = useState(false);

  const [partSearch, setPartSearch] = useState('');
  const [lunFilter, setLunFilter] = useState<'ALL' | number>('ALL');

  const logBottomRef = useRef<HTMLDivElement>(null);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((entry) => {
      if (logFilter === 'OK' && entry.level !== 'OK' && entry.level !== 'SUCCESS') {
        return false;
      }
      if (logFilter === 'WARN' && entry.level !== 'WARN') return false;
      if (logFilter === 'ERROR' && entry.level !== 'ERROR') return false;
      if (q) {
        return (
          entry.message.toLowerCase().includes(q) ||
          entry.channel.toLowerCase().includes(q) ||
          entry.timestamp.includes(q)
        );
      }
      return true;
    });
  }, [logs, logFilter, logSearch]);

  const filteredPartitions = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    return partitions.filter((p) => {
      if (lunFilter !== 'ALL' && p.lun !== lunFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          (p.slot?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [partitions, partSearch, lunFilter]);

  useEffect(() => {
    if (activeTab === 'console' && autoScroll) {
      logBottomRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [filteredLogs.length, activeTab, autoScroll]);

  const handleCopyLogs = async () => {
    const text = filteredLogs
      .map((l) => `[${l.timestamp}] [${l.channel}] ${l.level}: ${l.message}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const visibleIds = filteredPartitions.map((p) => p.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedPartitionIds.includes(id));

  return (
    <section className="flex flex-col bg-[#1a1e25] border border-[#2a303b] rounded-[7px] min-h-0 overflow-hidden">
      {/* Tab Header */}
      <header className="shrink-0 flex items-center justify-between px-2 border-b border-[#262c36] bg-[#1e222b]">
        <div role="tablist" className="flex items-center gap-0.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'console'}
            onClick={() => onTabChange('console')}
            className={`relative h-10 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'console'
                ? 'text-white'
                : 'text-[#8c96a8] hover:text-[#d5dce6]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Live Console</span>
            {activeTab === 'console' && (
              <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#3b82f6] rounded-t" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'partitions'}
            onClick={() => onTabChange('partitions')}
            className={`relative h-10 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'partitions'
                ? 'text-white'
                : 'text-[#8c96a8] hover:text-[#d5dce6]'
            }`}
          >
            <TableProperties className="w-3.5 h-3.5" />
            <span>Partition Table</span>
            <span className="text-[10.5px] font-mono text-[#7c8799] tabular-nums">
              {partitions.length}
            </span>
            {activeTab === 'partitions' && (
              <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#3b82f6] rounded-t" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'operations'}
            onClick={() => onTabChange('operations')}
            className={`relative h-10 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'operations'
                ? 'text-white'
                : 'text-[#8c96a8] hover:text-[#d5dce6]'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Operations</span>
            {operations.length > 0 && (
              <span className="text-[10.5px] font-mono text-[#7c8799] tabular-nums">
                {operations.length}
              </span>
            )}
            {activeTab === 'operations' && (
              <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#3b82f6] rounded-t" />
            )}
          </button>
        </div>
      </header>

      {/* LIVE CONSOLE TAB */}
      {activeTab === 'console' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#242a34] bg-[#171b21]">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <div className="relative flex-1 max-w-[200px]">
                <Search className="w-3 h-3 text-[#6f7a8e] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Filter logs..."
                  className="w-full h-7 pl-7 pr-2 rounded-[4px] bg-[#111419] border border-[#2c3340] text-[11px] font-mono text-[#dce2ec] placeholder:text-[#5c6678] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>

              <div className="flex items-center bg-[#111419] border border-[#2c3340] rounded-[4px] p-0.5">
                {(['ALL', 'OK', 'WARN', 'ERROR'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLogFilter(lvl)}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded-[3px] transition-colors ${
                      logFilter === lvl
                        ? 'bg-[#2a3240] text-white'
                        : 'text-[#7c8799] hover:text-[#cfd6e2]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setAutoScroll((v) => !v)}
                className={`h-7 px-2 rounded-[4px] text-[10.5px] border transition-colors whitespace-nowrap ${
                  autoScroll
                    ? 'bg-[#2563eb]/15 border-[#3b82f6]/40 text-[#8abaff]'
                    : 'bg-[#1c2129] border-[#2c3340] text-[#8d97a8]'
                }`}
              >
                Auto-scroll
              </button>
              <button
                type="button"
                onClick={handleCopyLogs}
                title="Copy console output"
                className="h-7 w-7 flex items-center justify-center rounded-[4px] bg-[#1c2129] border border-[#2c3340] text-[#9ea8b8] hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onExportLogs}
                title="Export .log file"
                className="h-7 w-7 flex items-center justify-center rounded-[4px] bg-[#1c2129] border border-[#2c3340] text-[#9ea8b8] hover:text-white"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClearLogs}
                title="Clear console"
                className="h-7 w-7 flex items-center justify-center rounded-[4px] bg-[#1c2129] border border-[#2c3340] text-[#9ea8b8] hover:text-red-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-[#0f1216] p-3 font-mono text-[11.5px] leading-[1.6] select-text">
            {filteredLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[#657084] text-[12px]">
                No console entries match the current filter.
              </div>
            ) : (
              <div className="space-y-0.5">
                {filteredLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start gap-2 hover:bg-[#161a21] px-1 rounded-[3px]"
                  >
                    <span className="text-[#596477] shrink-0 tabular-nums">
                      [{entry.timestamp}]
                    </span>
                    <span className="text-[#6f83a3] shrink-0 w-[62px]">
                      {entry.channel}
                    </span>
                    <span className={`min-w-0 break-words ${LOG_LEVEL_CLASS[entry.level]}`}>
                      {entry.message}
                    </span>
                  </div>
                ))}
                <div ref={logBottomRef} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* PARTITION TABLE TAB */}
      {activeTab === 'partitions' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#242a34] bg-[#171b21]">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <div className="relative flex-1 max-w-[180px]">
                <Search className="w-3 h-3 text-[#6f7a8e] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={partSearch}
                  onChange={(e) => setPartSearch(e.target.value)}
                  placeholder="Search partition..."
                  className="w-full h-7 pl-7 pr-2 rounded-[4px] bg-[#111419] border border-[#2c3340] text-[11px] font-mono text-[#dce2ec] placeholder:text-[#5c6678] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>

              <select
                value={lunFilter}
                onChange={(e) =>
                  setLunFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
                }
                aria-label="Filter by LUN"
                className="h-7 px-2 rounded-[4px] bg-[#111419] border border-[#2c3340] text-[11px] font-mono text-[#dce2ec] focus:outline-none focus:border-[#3b82f6]"
              >
                <option value="ALL">All LUNs</option>
                <option value={0}>LUN 0</option>
                <option value={1}>LUN 1</option>
                <option value={4}>LUN 4</option>
                <option value={5}>LUN 5</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={busy || selectedPartitionIds.length === 0}
                onClick={onBackupSelected}
                className="h-7 px-2.5 rounded-[4px] bg-[#212732] border border-[#323a48] text-[11px] font-medium text-[#d5dce6] hover:bg-[#2a3140] whitespace-nowrap disabled:opacity-40"
              >
                Backup ({selectedPartitionIds.length})
              </button>
              <button
                type="button"
                disabled={busy || selectedPartitionIds.length === 0}
                onClick={onEraseSelected}
                className="h-7 px-2.5 rounded-[4px] bg-red-500/12 border border-red-500/35 text-[11px] font-medium text-red-300 hover:bg-red-500/22 whitespace-nowrap disabled:opacity-40"
              >
                Erase
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-[#13161b]">
            <table className="w-full border-collapse text-left text-[11.5px]">
              <thead className="sticky top-0 z-10 bg-[#1c2028] text-[#909bad] border-b border-[#2a313e]">
                <tr className="h-8">
                  <th className="pl-3 pr-1.5 w-8">
                    <input
                      type="checkbox"
                      className="fluent-check"
                      checked={allVisibleSelected}
                      onChange={() => onToggleSelectAllVisible(visibleIds)}
                      aria-label="Select all visible partitions"
                    />
                  </th>
                  <th className="px-2 font-medium">Partition</th>
                  <th className="px-2 font-medium">Start Sector</th>
                  <th className="px-2 font-medium text-right">Size</th>
                  <th className="px-2 font-medium">Type</th>
                  <th className="px-2 font-medium">Status</th>
                  <th className="pr-3 pl-1 text-right font-medium">Hex</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2530] font-mono tabular-nums">
                {filteredPartitions.map((p) => {
                  const selected = selectedPartitionIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onTogglePartitionSelect(p.id)}
                      className={`h-8 cursor-pointer transition-colors ${
                        selected ? 'bg-[#2563eb]/12' : 'hover:bg-[#1a1f27]'
                      }`}
                    >
                      <td className="pl-3 pr-1.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="fluent-check"
                          checked={selected}
                          onChange={() => onTogglePartitionSelect(p.id)}
                          aria-label={`Select partition ${p.name}`}
                        />
                      </td>
                      <td className="px-2 text-[#eef1f6] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{p.name}</span>
                          {p.protected && (
                            <Lock
                              className="w-3 h-3 text-amber-400/80"
                              aria-label="Protected partition"
                            />
                          )}
                        </span>
                      </td>
                      <td className="px-2 text-[#8d99ac] whitespace-nowrap">
                        {p.startSector}
                      </td>
                      <td className="px-2 text-[#d0d7e2] text-right whitespace-nowrap">
                        {p.sizeLabel}
                      </td>
                      <td className="px-2 text-[#9aa4b4] font-sans whitespace-nowrap">
                        {p.type}
                      </td>
                      <td
                        className={`px-2 text-[10.5px] whitespace-nowrap ${PARTITION_STATUS_CLASS[p.status]}`}
                      >
                        {p.status}
                      </td>
                      <td
                        className="pr-3 pl-1 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onInspectHex(p)}
                          title={`Peek hex header of ${p.name}`}
                          className="p-1 rounded hover:bg-[#2a313e] text-[#7c8799] hover:text-[#dce2ec]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredPartitions.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center font-sans text-[12px] text-[#717c90]"
                    >
                      No GPT partitions match your search filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OPERATIONS TAB */}
      {activeTab === 'operations' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 flex items-center justify-between px-3 py-2 border-b border-[#242a34] bg-[#171b21]">
            <span className="text-[11.5px] text-[#9aa4b4]">
              EDLController Worker Queue &amp; History
            </span>
            <button
              type="button"
              disabled={operations.length === 0}
              onClick={onClearOperations}
              className="text-[11px] text-[#8d97a8] hover:text-[#dce2ec] disabled:opacity-40"
            >
              Clear History
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#202631] bg-[#13161b]">
            {operations.length === 0 ? (
              <div className="h-full flex items-center justify-center px-6 text-center text-[12px] text-[#6d788b]">
                Run READ INFO, Send Firehose Loader, FLASH FIRMWARE, or Scan Ports to inspect executed controller jobs.
              </div>
            ) : (
              operations.map((op) => (
                <div key={op.id} className="px-3.5 py-2.5 space-y-1 hover:bg-[#191d25]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-medium text-[#e5eaf2] truncate">
                      {op.command}
                    </span>
                    <span
                      className={`text-[10.5px] font-mono whitespace-nowrap ${
                        op.status === 'COMPLETED'
                          ? 'text-emerald-400'
                          : op.status === 'RUNNING'
                            ? 'text-[#60a5fa]'
                            : op.status === 'ABORTED'
                              ? 'text-amber-300'
                              : 'text-red-400'
                      }`}
                    >
                      {op.status}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[#98a2b3] truncate">
                    {op.summary}
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] font-mono text-[#697487] tabular-nums">
                    <span>{op.startedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {op.status === 'RUNNING'
                        ? 'Executing...'
                        : `${(op.durationMs / 1000).toFixed(2)}s`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{op.dryRun ? 'dry_run=True' : 'hardware'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
