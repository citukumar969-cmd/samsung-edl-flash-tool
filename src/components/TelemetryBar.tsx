import { RefreshCw, Plug, PlugZap } from 'lucide-react';
import type { DeviceModelConfig, EDLPortInfo } from '../types/edl';

interface TelemetryBarProps {
  connected: boolean;
  onToggleConnect: () => void;
  ports: EDLPortInfo[];
  selectedPort: string;
  onSelectPort: (port: string) => void;
  onScanPorts: () => void;
  activeModel: DeviceModelConfig;
  busy: boolean;
}

export function TelemetryBar({
  connected,
  onToggleConnect,
  ports,
  selectedPort,
  onSelectPort,
  onScanPorts,
  activeModel,
  busy,
}: TelemetryBarProps) {
  return (
    <div className="shrink-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 px-4 py-2 bg-[#181b21] border-b border-[#282e39]">
      {/* Left Cluster: Connection Status + COM Port Selector */}
      <div className="flex items-center gap-3 min-w-0 flex-wrap sm:flex-nowrap">
        <button
          type="button"
          onClick={onToggleConnect}
          disabled={busy}
          title={connected ? 'Click to disconnect port' : 'Click to connect port'}
          className={`flex items-center gap-2 h-8 px-3 rounded-[5px] border text-[11.5px] font-semibold tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 ${
            connected
              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/20'
              : 'bg-red-500/10 border-red-500/35 text-red-400 hover:bg-red-500/18'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? 'bg-emerald-400' : 'bg-red-400'
            }`}
          />
          {connected ? (
            <PlugZap className="w-3.5 h-3.5" />
          ) : (
            <Plug className="w-3.5 h-3.5" />
          )}
          <span>{connected ? 'CONNECTED' : 'DISCONNECTED'}</span>
        </button>

        <div className="h-5 w-px bg-[#2a303b] hidden sm:block shrink-0" />

        <div className="flex items-center gap-1.5 min-w-0">
          <label
            htmlFor="com-port-select"
            className="text-[11px] font-medium text-[#8a94a6] whitespace-nowrap shrink-0 hidden md:inline"
          >
            Port
          </label>
          <select
            id="com-port-select"
            value={selectedPort}
            onChange={(e) => onSelectPort(e.target.value)}
            disabled={busy}
            className="h-8 px-2.5 pr-7 rounded-[5px] bg-[#12151a] border border-[#2f3644] text-[12px] font-mono text-[#e5e8ee] focus:outline-none focus:border-[#3b82f6] min-w-[235px] max-w-[330px] truncate disabled:opacity-50"
          >
            {ports.map((p) => (
              <option key={p.port} value={p.port}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onScanPorts}
            disabled={busy}
            title="Rescan Qualcomm 9008 COM ports"
            className="h-8 w-8 flex items-center justify-center rounded-[5px] bg-[#20252e] border border-[#2f3644] text-[#b5bdc9] hover:text-white hover:bg-[#2a313d] transition-colors shrink-0 disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Right Cluster: Chipset & Mode Readout (clean unboxed text with hairline separators) */}
      <div className="flex items-center gap-4 text-[12px] shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-[#808a9c]">Chipset</span>
          <span className="font-mono font-medium text-[#e6eaf0] tabular-nums">
            {activeModel.chipset}
          </span>
        </div>

        <span aria-hidden="true" className="text-[#394150]">
          |
        </span>

        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-[#808a9c]">Mode</span>
          <span className="font-medium text-[#7ab3ff]">
            EDL Emergency Download Mode
          </span>
        </div>
      </div>
    </div>
  );
}
