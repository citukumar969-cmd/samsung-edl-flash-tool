import { useRef } from 'react';
import { FolderOpen, Send, Smartphone, Upload } from 'lucide-react';
import type { ConnectionMode, DeviceModelConfig } from '../types/edl';

interface DeviceConnectionPanelProps {
  connectionMode: ConnectionMode;
  onChangeMode: (mode: ConnectionMode) => void;
  models: DeviceModelConfig[];
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  onImportModelsJson: (file: File) => void;
  programmerPath: string;
  onChangeProgrammerPath: (path: string) => void;
  onSendLoader: () => void;
  activeModel: DeviceModelConfig;
  connected: boolean;
  busy: boolean;
}

const MODE_OPTIONS: { id: ConnectionMode; label: string; hint: string }[] = [
  { id: 'test_point', label: 'EDL / Test Point', hint: 'Short PCB test points to USB' },
  { id: 'edl_cable', label: 'EDL Cable (910k)', hint: 'Deep-flash resistor cable' },
  { id: 'sahara', label: 'Sahara Protocol', hint: 'Direct 9008 stream handshake' },
];

export function DeviceConnectionPanel({
  connectionMode,
  onChangeMode,
  models,
  selectedModelId,
  onSelectModel,
  onImportModelsJson,
  programmerPath,
  onChangeProgrammerPath,
  onSendLoader,
  activeModel,
  connected,
  busy,
}: DeviceConnectionPanelProps) {
  const loaderInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const batteryColor =
    activeModel.batteryPct >= 60
      ? 'bg-emerald-500'
      : activeModel.batteryPct >= 30
        ? 'bg-amber-500'
        : 'bg-red-500';

  const knoxTripped = activeModel.knoxStatus.includes('0x1');

  return (
    <section className="flex flex-col bg-[#1a1e25] border border-[#2a303b] rounded-[7px] min-h-0 overflow-hidden">
      {/* Panel Header */}
      <header className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#262c36] bg-[#1e222b]">
        <div className="flex items-center gap-2">
          <Smartphone className="w-3.5 h-3.5 text-[#60a5fa]" />
          <h2 className="text-[12.5px] font-semibold tracking-[0.01em] text-[#eef1f6]">
            Device &amp; Connection
          </h2>
        </div>
        <span className="text-[11px] font-mono text-[#7c8799] tabular-nums">
          {activeModel.bitVersion}
        </span>
      </header>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5">
        {/* Connection Mode Toggles */}
        <div className="space-y-2">
          <span className="block text-[11.5px] font-medium text-[#9aa4b4]">
            Connection Mode
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            {MODE_OPTIONS.map((mode) => {
              const active = connectionMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  disabled={busy}
                  onClick={() => onChangeMode(mode.id)}
                  className={`flex items-center justify-between px-3 py-2 rounded-[5px] border text-left transition-colors disabled:opacity-50 ${
                    active
                      ? 'bg-[#2563eb]/15 border-[#3b82f6]/65 text-white'
                      : 'bg-[#14171c] border-[#29303b] text-[#b4bcc9] hover:bg-[#1e232b] hover:border-[#374050]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium whitespace-nowrap truncate">
                      {mode.label}
                    </div>
                    <div className="text-[10.5px] text-[#7c8799] truncate">
                      {mode.hint}
                    </div>
                  </div>
                  <span
                    className={`w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center ${
                      active ? 'border-[#60a5fa]' : 'border-[#4a5568]'
                    }`}
                  >
                    {active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#60a5fa]" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Model Selector (backed by JSON config) */}
        <div className="pt-4 border-t border-[#262c36] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="model-select"
              className="text-[11.5px] font-medium text-[#9aa4b4]"
            >
              Target Model (models.json)
            </label>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1 text-[11px] text-[#6aa6ff] hover:text-[#96c0ff] whitespace-nowrap disabled:opacity-40"
            >
              <Upload className="w-3 h-3" />
              <span>Load JSON</span>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportModelsJson(file);
                e.target.value = '';
              }}
            />
          </div>

          <select
            id="model-select"
            value={selectedModelId}
            onChange={(e) => onSelectModel(e.target.value)}
            disabled={busy}
            className="w-full h-9 px-2.5 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[12px] text-[#edf0f5] focus:outline-none focus:border-[#3b82f6] disabled:opacity-50"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.modelCode}) - {m.bitVersion}
              </option>
            ))}
          </select>
        </div>

        {/* Firehose / Programmer File Picker */}
        <div className="pt-4 border-t border-[#262c36] space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="firehose-path"
              className="text-[11.5px] font-medium text-[#9aa4b4]"
            >
              Firehose Programmer (.elf / .mbn)
            </label>
            <span className="text-[10.5px] font-mono text-[#7c8799]">
              SHA {activeModel.programmerHash.slice(0, 8)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              id="firehose-path"
              type="text"
              value={programmerPath}
              onChange={(e) => onChangeProgrammerPath(e.target.value)}
              disabled={busy}
              placeholder="Select prog_firehose_*.elf or .mbn"
              className="flex-1 min-w-0 h-8 px-2.5 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[11.5px] font-mono text-[#d8dee9] placeholder:text-[#5c6575] focus:outline-none focus:border-[#3b82f6] disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => loaderInputRef.current?.click()}
              disabled={busy}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[5px] bg-[#222731] border border-[#323a48] text-[11.5px] font-medium text-[#d8dde6] hover:bg-[#2c3340] hover:text-white whitespace-nowrap shrink-0 transition-colors disabled:opacity-40"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Browse</span>
            </button>
            <input
              ref={loaderInputRef}
              type="file"
              accept=".elf,.mbn,.bin"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onChangeProgrammerPath(`C:\\EDL\\Loaders\\${file.name}`);
                }
                e.target.value = '';
              }}
            />
          </div>

          <button
            type="button"
            onClick={onSendLoader}
            disabled={busy || !programmerPath.trim()}
            className="w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-[#232934] border border-[#353e4e] text-[12px] font-medium text-[#dbe3f0] hover:bg-[#2c3442] hover:text-white transition-colors disabled:opacity-45"
          >
            <Send className="w-3.5 h-3.5 text-[#60a5fa]" />
            <span>Send Firehose Loader</span>
          </button>
        </div>

        {/* Device Info Section (flat hairline key-value rows, no nested boxes) */}
        <div className="pt-4 border-t border-[#262c36]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11.5px] font-medium text-[#9aa4b4]">
              Device Info
            </h3>
            <span
              className={`text-[10.5px] font-mono ${
                connected ? 'text-emerald-400' : 'text-[#7c8799]'
              }`}
            >
              {connected ? 'Verified' : 'Cached profile'}
            </span>
          </div>

          <dl className="divide-y divide-[#232934] text-[12px]">
            <div className="py-2 flex items-center justify-between gap-3">
              <dt className="text-[#808a9c] shrink-0">Model</dt>
              <dd className="font-mono text-[#e5e8ee] text-right truncate">
                {activeModel.modelCode} ({activeModel.bitVersion})
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <dt className="text-[#808a9c] shrink-0">Brand</dt>
              <dd className="text-[#d4dbe6] text-right truncate">
                {activeModel.brand}
              </dd>
            </div>
            <div className="py-2 flex items-start justify-between gap-3">
              <dt className="text-[#808a9c] shrink-0">Security / Knox</dt>
              <dd
                className={`text-right font-mono text-[11px] leading-snug ${
                  knoxTripped ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {activeModel.knoxStatus}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <dt className="text-[#808a9c] shrink-0">HW ID</dt>
              <dd className="font-mono text-[11.5px] text-[#dce2ec] tabular-nums">
                {activeModel.hwId}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <dt className="text-[#808a9c] shrink-0">Storage</dt>
              <dd className="font-mono text-[11.5px] text-[#dce2ec] text-right truncate">
                {activeModel.storage}
              </dd>
            </div>
            <div className="py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#808a9c]">Battery</dt>
                <dd className="font-mono text-[11.5px] text-[#e5e8ee] tabular-nums">
                  {activeModel.batteryPct}% · {activeModel.batteryVoltage}
                </dd>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#12151a] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${batteryColor}`}
                  style={{ width: `${activeModel.batteryPct}%` }}
                />
              </div>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
