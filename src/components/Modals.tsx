import { useState } from 'react';
import {
  X,
  AlertTriangle,
  Copy,
  Check,
  Download,
  Code2,
  SlidersHorizontal,
  BookOpen,
  Info,
} from 'lucide-react';
import type { EDLSettings, PartitionEntry } from '../types/edl';
import { generateHexPreview } from '../data/partitions';
import { PYSIDE6_PROJECT_FILES } from '../data/pyside6Export';

interface ModalFrameProps {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

function ModalFrame({ title, onClose, wide, children }: ModalFrameProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${
          wide ? 'max-w-[860px]' : 'max-w-[520px]'
        } bg-[#1b1f27] border border-[#323947] rounded-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col max-h-[86vh]`}
      >
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#282f3b] bg-[#20252e]">
          <h3 className="text-[13px] font-semibold text-[#eef1f6]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-7 h-7 flex items-center justify-center rounded-[4px] text-[#8d97a8] hover:bg-[#2d3544] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function EraseConfirmModal({
  partitions,
  initialSelectedIds,
  onConfirm,
  onClose,
}: {
  partitions: PartitionEntry[];
  initialSelectedIds: string[];
  onConfirm: (selected: PartitionEntry[]) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string[]>(() =>
    initialSelectedIds.length > 0
      ? initialSelectedIds
      : partitions.filter((p) => p.name === 'cache').map((p) => p.id)
  );

  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const chosen = partitions.filter((p) => picked.includes(p.id));
  const hasProtected = chosen.some((p) => p.protected);

  return (
    <ModalFrame title="Erase Partitions" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 rounded-[6px] bg-amber-500/10 border border-amber-500/30 text-[12px] text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <p>
            Select the GPT partitions to clear via Firehose{' '}
            <span className="font-mono">&lt;erase /&gt;</span>. Protected security/EFS
            partitions are flagged below.
          </p>
        </div>

        <div className="max-h-[260px] overflow-y-auto divide-y divide-[#242a34] border border-[#2b3240] rounded-[6px] bg-[#13161b]">
          {partitions.map((p) => (
            <label
              key={p.id}
              className="flex items-center justify-between px-3 py-2 text-[12px] cursor-pointer hover:bg-[#1a1f28]"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <input
                  type="checkbox"
                  className="fluent-check"
                  checked={picked.includes(p.id)}
                  onChange={() => toggle(p.id)}
                />
                <span className="font-mono text-[#eef1f6]">{p.name}</span>
                <span className="text-[11px] font-mono text-[#7c8799]">
                  LUN {p.lun}
                </span>
                {p.protected && (
                  <span className="text-[10.5px] font-mono text-amber-400">
                    PROTECTED
                  </span>
                )}
              </span>
              <span className="font-mono text-[11px] text-[#8d97a8] tabular-nums">
                {p.sizeLabel}
              </span>
            </label>
          ))}
        </div>

        {hasProtected && (
          <p className="text-[11.5px] text-red-300">
            Caution: Erasing EFS, modemst, or keymaster partitions without a backup can permanently remove IMEI/calibration data.
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-[5px] bg-[#232934] border border-[#343d4d] text-[12px] font-medium text-[#d8dde6] hover:bg-[#2c3442]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => onConfirm(chosen)}
            className="h-8 px-4 rounded-[5px] bg-red-600 hover:bg-red-500 text-[12px] font-semibold text-white disabled:opacity-45"
          >
            Erase {chosen.length} {chosen.length === 1 ? 'Partition' : 'Partitions'}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function HexPeekModal({
  partition,
  onClose,
}: {
  partition: PartitionEntry;
  onClose: () => void;
}) {
  const rows = generateHexPreview(partition);
  return (
    <ModalFrame
      title={`Hex Sector Peek — ${partition.name} (LUN ${partition.lun})`}
      onClose={onClose}
      wide
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-mono text-[#9aa4b4]">
          <span>Start Sector: {partition.startSector}</span>
          <span>Sectors: {partition.numSectors.toLocaleString()}</span>
          <span>Size: {partition.sizeLabel}</span>
          <span>Type: {partition.type}</span>
        </div>
        <pre className="p-3.5 rounded-[6px] bg-[#0f1216] border border-[#272e3a] font-mono text-[11.5px] leading-[1.7] text-[#c7d1e0] overflow-x-auto select-text">
          {rows.join('\n')}
        </pre>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-[5px] bg-[#232934] border border-[#343d4d] text-[12px] font-medium text-[#e5e8ee] hover:bg-[#2c3442]"
          >
            Close
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function SettingsModal({
  settings,
  dryRun,
  onSave,
  onClose,
}: {
  settings: EDLSettings;
  dryRun: boolean;
  onSave: (next: EDLSettings, dryRun: boolean) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<EDLSettings>(settings);
  const [draftDryRun, setDraftDryRun] = useState(dryRun);

  return (
    <ModalFrame title="Preferences & Firehose Settings" onClose={onClose}>
      <div className="space-y-4 text-[12px]">
        <div className="flex items-center gap-2 text-[#7ab3ff] text-[11.5px] font-medium">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Protocol &amp; Worker Parameters</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-[#9aa4b4] text-[11.5px]">Max Payload Size</span>
            <select
              value={draft.packetSizeKB}
              onChange={(e) =>
                setDraft((d) => ({ ...d, packetSizeKB: Number(e.target.value) }))
              }
              className="w-full h-8 px-2 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[#eef1f6] font-mono"
            >
              <option value={256}>256 KB</option>
              <option value={512}>512 KB</option>
              <option value={1024}>1024 KB (Default)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[#9aa4b4] text-[11.5px]">Firehose Timeout</span>
            <select
              value={draft.firehoseTimeoutSec}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  firehoseTimeoutSec: Number(e.target.value),
                }))
              }
              className="w-full h-8 px-2 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[#eef1f6] font-mono"
            >
              <option value={10}>10 sec</option>
              <option value={15}>15 sec</option>
              <option value={30}>30 sec</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[#9aa4b4] text-[11.5px]">Storage Memory Type</span>
            <select
              value={draft.storageType}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  storageType: e.target.value as 'ufs' | 'emmc',
                }))
              }
              className="w-full h-8 px-2 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[#eef1f6] font-mono"
            >
              <option value="ufs">UFS (4096 B sector)</option>
              <option value="emmc">eMMC (512 B sector)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[#9aa4b4] text-[11.5px]">Console Verbosity</span>
            <select
              value={draft.verbosity}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  verbosity: e.target.value as 'standard' | 'verbose',
                }))
              }
              className="w-full h-8 px-2 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[#eef1f6]"
            >
              <option value="standard">Standard</option>
              <option value="verbose">Verbose (XML/Port Trace)</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[#9aa4b4] text-[11.5px]">Dry-Run Simulation Speed</span>
          <select
            value={draft.simulationSpeed}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                simulationSpeed: e.target.value as 'normal' | 'fast' | 'instant',
              }))
            }
            className="w-full h-8 px-2 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[#eef1f6]"
          >
            <option value="normal">Normal (realistic streaming)</option>
            <option value="fast">Fast (2.5× speed)</option>
            <option value="instant">Instant (rapid testing)</option>
          </select>
        </label>

        <label className="flex items-start gap-2.5 pt-2 border-t border-[#262d3a] cursor-pointer">
          <input
            type="checkbox"
            className="fluent-check mt-0.5"
            checked={draftDryRun}
            onChange={(e) => setDraftDryRun(e.target.checked)}
          />
          <span>
            <span className="block font-medium text-[#eef1f6]">
              Safe Dry-Run / Simulation Mode
            </span>
            <span className="block text-[11px] text-[#7c8799]">
              Recommended when testing workflows without Qualcomm 9008 hardware attached.
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-[5px] bg-[#232934] border border-[#343d4d] text-[#d8dde6] hover:bg-[#2c3442]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(draft, draftDryRun)}
            className="h-8 px-4 rounded-[5px] bg-[#2563eb] hover:bg-[#3170f5] font-semibold text-white"
          >
            Save Settings
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function PySide6ExportModal({
  onClose,
  modelsJsonString,
}: {
  onClose: () => void;
  modelsJsonString: string;
}) {
  const allFiles = [
    ...PYSIDE6_PROJECT_FILES,
    {
      filename: 'models.json',
      targetPath: 'models.json',
      language: 'json',
      description: 'Active target device model configuration loaded via resource_path("models.json").',
      content: modelsJsonString,
    },
  ];
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const file = allFiles[activeIdx];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = () => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ModalFrame title="Export Python PySide6 + PyInstaller EXE Project" onClose={onClose} wide>
      <div className="space-y-3">
        <div className="flex items-start gap-2.5 text-[12px] text-[#9aa4b4]">
          <Code2 className="w-4 h-4 text-[#60a5fa] shrink-0 mt-0.5" />
          <p>
            1-click Windows <span className="font-mono text-[#dce2ec]">.exe</span> build bundle: includes{' '}
            <span className="font-mono text-[#dce2ec]">resource_path()</span> (<span className="font-mono text-[#dce2ec]">sys._MEIPASS</span>),{' '}
            <span className="font-mono text-[#dce2ec]">SamsungEDLFlashTool.spec</span>,{' '}
            <span className="font-mono text-[#dce2ec]">build_exe.bat</span>, and GitHub Actions workflow.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-b border-[#28303e] pb-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            {allFiles.map((f, idx) => (
              <button
                key={f.targetPath}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setCopied(false);
                }}
                className={`h-7 px-2.5 rounded-[4px] font-mono text-[11px] transition-colors whitespace-nowrap ${
                  idx === activeIdx
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-[#14171d] border border-[#2c3442] text-[#9ea8b8] hover:text-white'
                }`}
              >
                {f.filename}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-[4px] bg-[#222731] border border-[#323a48] text-[11px] text-[#dce2ec] hover:bg-[#2c3340] whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-[4px] bg-[#2563eb] text-[11px] font-medium text-white hover:bg-[#3170f5] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <p className="text-[#8a96ab]">{file.description}</p>
          <span className="font-mono text-[11px] text-[#7ab3ff] whitespace-nowrap">
            Path: {file.targetPath}
          </span>
        </div>

        <pre className="p-3.5 rounded-[6px] bg-[#0f1216] border border-[#272e3a] font-mono text-[11px] leading-[1.55] text-[#d2dae7] max-h-[380px] overflow-auto select-text">
          {file.content}
        </pre>
      </div>
    </ModalFrame>
  );
}

export function HelpGuideModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalFrame title="EDL Connection & Test Point Guide" onClose={onClose}>
      <div className="space-y-3 text-[12px] text-[#b7c0d0] leading-relaxed">
        <div className="flex items-center gap-2 text-[#7ab3ff] font-medium">
          <BookOpen className="w-4 h-4" />
          <span>Entering Qualcomm HS-USB QDLoader 9008 Mode</span>
        </div>
        <ol className="list-decimal list-inside space-y-2 text-[#c8d0dd]">
          <li>Install signed Qualcomm HS-USB QDLoader 9008 Windows drivers.</li>
          <li>Power off the handset completely and disconnect the battery flex if using Test Point mode.</li>
          <li>Short the model-specific EDL clock/data test point pads to ground while plugging USB (or insert a 910k deep-flash cable).</li>
          <li>Click the Refresh button next to the COM Port selector and confirm <span className="font-mono text-emerald-400">05C6:9008</span> enumerates.</li>
          <li>Select the matching target model profile and signed <span className="font-mono">.elf / .mbn</span> Firehose programmer, then click <strong>Send Firehose Loader</strong>.</li>
        </ol>
        <p className="text-[11.5px] text-[#838fa3] pt-2 border-t border-[#262d3a]">
          Note: Dry-Run Simulation mode is active by default so every handshake, GPT scan, backup, and flash workflow can be tested safely without hardware.
        </p>
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-[5px] bg-[#232934] border border-[#343d4d] text-[#eef1f6] hover:bg-[#2c3442]"
          >
            Got it
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function AboutModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalFrame title="About" onClose={onClose}>
      <div className="space-y-3 text-[12px] text-[#b7c0d0]">
        <div className="flex items-center gap-2 text-[#eef1f6] font-semibold text-[13.5px]">
          <Info className="w-4 h-4 text-[#60a5fa]" />
          <span>SAMSUNG EDL FLASH TOOL v4.2 (Qualcomm 9008)</span>
        </div>
        <p className="leading-relaxed">
          Interactive Fluent Dark desktop utility simulator engineered with a clean separation between UI panels and the asynchronous <span className="font-mono text-[#dce2ec]">EDLController</span> backend so the project exports straight to Python + PySide6.
        </p>
        <div className="divide-y divide-[#252c38] border-t border-b border-[#252c38] text-[11.5px] font-mono">
          <div className="py-1.5 flex justify-between">
            <span className="text-[#7c8799]">Controller Interface</span>
            <span className="text-[#dce2ec]">EDLController (QThread-ready)</span>
          </div>
          <div className="py-1.5 flex justify-between">
            <span className="text-[#7c8799]">Model Schema</span>
            <span className="text-[#dce2ec]">models.json v1.2</span>
          </div>
          <div className="py-1.5 flex justify-between">
            <span className="text-[#7c8799]">Default Safety</span>
            <span className="text-amber-300">Dry-Run Simulation ON</span>
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-[5px] bg-[#232934] border border-[#343d4d] text-[#eef1f6] hover:bg-[#2c3442]"
          >
            Close
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
