import { useRef } from 'react';
import {
  FolderOpen,
  HardDriveDownload,
  Info,
  Power,
  Trash2,
  OctagonX,
  Zap,
} from 'lucide-react';
import type {
  FirmwareSlotKey,
  FirmwareSlotState,
  FlashOptions,
} from '../types/edl';

interface FirmwareFlashPanelProps {
  slots: FirmwareSlotState[];
  onToggleSlot: (key: FirmwareSlotKey) => void;
  onChangeSlotPath: (key: FirmwareSlotKey, path: string, sizeBytes?: number) => void;
  onLoadDefaultPackage: () => void;
  onClearSlots: () => void;
  options: FlashOptions;
  onToggleOption: (key: keyof FlashOptions) => void;
  onReadInfo: () => void;
  onFlashFirmware: () => void;
  onOpenEraseDialog: () => void;
  onRebootSystem: () => void;
  onAbort: () => void;
  busy: boolean;
}

const OPTION_META: {
  key: keyof FlashOptions;
  label: string;
  hint: string;
  caution?: boolean;
}[] = [
  {
    key: 'autoReboot',
    label: 'Auto Reboot',
    hint: 'Issue Firehose reset after verified write completes',
  },
  {
    key: 'skipSuperVerification',
    label: 'Skip Super Partition Verification',
    hint: 'Bypass sparse CRC check on dynamic super image',
  },
  {
    key: 'writeEfsBackup',
    label: 'Write EFS Backup',
    hint: 'Dump efs, sec_efs, and modemst1/2 before flashing',
  },
  {
    key: 'wipeCache',
    label: 'Wipe Cache',
    hint: 'Clear cache partition to prevent stale Dalvik artifacts',
  },
  {
    key: 'formatUserdata',
    label: 'Format Userdata',
    hint: 'Destructive wipe of F2FS/ext4 user storage partition',
    caution: true,
  },
];

export function FirmwareFlashPanel({
  slots,
  onToggleSlot,
  onChangeSlotPath,
  onLoadDefaultPackage,
  onClearSlots,
  options,
  onToggleOption,
  onReadInfo,
  onFlashFirmware,
  onOpenEraseDialog,
  onRebootSystem,
  onAbort,
  busy,
}: FirmwareFlashPanelProps) {
  const fileRefs = useRef<Record<FirmwareSlotKey, HTMLInputElement | null>>({
    BL: null,
    AP: null,
    CP: null,
    CSC: null,
    USERDATA: null,
  });

  const enabledCount = slots.filter((s) => s.enabled && s.path.trim().length > 0).length;

  return (
    <section className="flex flex-col bg-[#1a1e25] border border-[#2a303b] rounded-[7px] min-h-0 overflow-hidden">
      {/* Panel Header */}
      <header className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#262c36] bg-[#1e222b]">
        <div className="flex items-center gap-2">
          <HardDriveDownload className="w-3.5 h-3.5 text-[#60a5fa]" />
          <h2 className="text-[12.5px] font-semibold tracking-[0.01em] text-[#eef1f6]">
            Firmware / Flash Parameters
          </h2>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <button
            type="button"
            disabled={busy}
            onClick={onLoadDefaultPackage}
            className="text-[#6aa6ff] hover:text-[#98c1ff] whitespace-nowrap disabled:opacity-40"
          >
            Load Package
          </button>
          <span aria-hidden="true" className="text-[#3a4252]">
            ·
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={onClearSlots}
            className="text-[#8e98aa] hover:text-[#d5dce6] whitespace-nowrap disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </header>

      {/* Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5">
        {/* Firmware Slot Pickers */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-medium text-[#9aa4b4]">Firmware Images</span>
            <span className="font-mono text-[#7c8799] tabular-nums">
              {enabledCount} of {slots.length} queued
            </span>
          </div>

          <div className="divide-y divide-[#242a34] border-t border-b border-[#242a34]">
            {slots.map((slot) => (
              <div key={slot.key} className="py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      className="fluent-check"
                      checked={slot.enabled}
                      disabled={busy}
                      onChange={() => onToggleSlot(slot.key)}
                    />
                    <span className="font-mono text-[12px] font-semibold text-[#eef1f6] w-[72px] shrink-0">
                      {slot.key}
                    </span>
                    <span className="text-[11px] text-[#7c8799] truncate">
                      {slot.description}
                    </span>
                  </label>
                  <span className="text-[11px] font-mono text-[#8e98aa] tabular-nums whitespace-nowrap shrink-0">
                    {slot.path ? slot.sizeLabel : 'Empty'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 pl-6">
                  <input
                    type="text"
                    value={slot.path}
                    disabled={busy}
                    onChange={(e) => onChangeSlotPath(slot.key, e.target.value)}
                    placeholder={`Select ${slot.key}_*.tar.md5 or .img`}
                    className={`flex-1 min-w-0 h-8 px-2.5 rounded-[5px] bg-[#12151a] border text-[11.5px] font-mono placeholder:text-[#555f70] focus:outline-none focus:border-[#3b82f6] disabled:opacity-50 ${
                      slot.enabled && slot.path
                        ? 'border-[#334155] text-[#dce2ec]'
                        : 'border-[#252c38] text-[#7d8798]'
                    }`}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileRefs.current[slot.key]?.click()}
                    className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[5px] bg-[#222731] border border-[#323a48] text-[11.5px] font-medium text-[#d8dde6] hover:bg-[#2c3340] hover:text-white whitespace-nowrap shrink-0 transition-colors disabled:opacity-40"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Browse</span>
                  </button>
                  <input
                    ref={(el) => {
                      fileRefs.current[slot.key] = el;
                    }}
                    type="file"
                    accept=".md5,.tar,.img,.bin,.lz4"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onChangeSlotPath(
                          slot.key,
                          `C:\\Firmware\\${file.name}`,
                          file.size
                        );
                      }
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Flashing Options */}
        <div className="space-y-2">
          <h3 className="text-[11.5px] font-medium text-[#9aa4b4]">
            Flashing Options
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {OPTION_META.map((opt) => (
              <label
                key={opt.key}
                className="flex items-start gap-2.5 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  className="fluent-check mt-0.5"
                  checked={options[opt.key]}
                  disabled={busy}
                  onChange={() => onToggleOption(opt.key)}
                />
                <span className="min-w-0 leading-tight">
                  <span
                    className={`block text-[12px] font-medium transition-colors ${
                      opt.caution && options[opt.key]
                        ? 'text-amber-300'
                        : 'text-[#dce2ec] group-hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="block text-[10.5px] text-[#7c8799] mt-0.5">
                    {opt.hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Primary Action Footer */}
      <div className="shrink-0 px-4 py-3 border-t border-[#262c36] bg-[#171a20] space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onReadInfo}
            className="h-9 px-3 inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#232934] border border-[#353e4f] text-[12px] font-semibold tracking-[0.02em] text-[#e5e9f0] hover:bg-[#2c3442] whitespace-nowrap transition-colors disabled:opacity-45"
          >
            <Info className="w-3.5 h-3.5 text-[#7ab3ff]" />
            <span>READ INFO</span>
          </button>

          {busy ? (
            <button
              type="button"
              onClick={onAbort}
              className="h-9 px-3 inline-flex items-center justify-center gap-2 rounded-[5px] bg-red-600 hover:bg-red-500 text-[12px] font-semibold tracking-[0.02em] text-white whitespace-nowrap transition-colors"
            >
              <OctagonX className="w-3.5 h-3.5" />
              <span>ABORT JOB</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={enabledCount === 0}
              onClick={onFlashFirmware}
              className="h-9 px-3 inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#2563eb] hover:bg-[#3170f5] text-[12px] font-semibold tracking-[0.02em] text-white whitespace-nowrap transition-colors disabled:opacity-45"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>FLASH FIRMWARE</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onOpenEraseDialog}
            className="h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-red-500/10 border border-red-500/30 text-[11.5px] font-semibold tracking-[0.02em] text-red-300 hover:bg-red-500/20 hover:text-red-200 whitespace-nowrap transition-colors disabled:opacity-45"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ERASE PARTITIONS</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onRebootSystem}
            className="h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-[#20252e] border border-[#323a48] text-[11.5px] font-semibold tracking-[0.02em] text-[#cfd6e2] hover:bg-[#2a313e] hover:text-white whitespace-nowrap transition-colors disabled:opacity-45"
          >
            <Power className="w-3.5 h-3.5" />
            <span>REBOOT TO SYSTEM</span>
          </button>
        </div>
      </div>
    </section>
  );
}
