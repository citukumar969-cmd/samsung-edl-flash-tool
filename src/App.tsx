import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import modelsSeed from './data/models.json';
import { buildDefaultPartitions } from './data/partitions';
import { EDLController } from './controllers/EDLController';
import type {
  ConnectionMode,
  ConsoleLogEntry,
  DeviceModelConfig,
  EDLPortInfo,
  EDLSettings,
  FirmwareSlotKey,
  FirmwareSlotState,
  FlashOptions,
  LogChannel,
  LogLevel,
  OperationRecord,
  PartitionEntry,
  PartitionStatus,
  ProgressSnapshot,
} from './types/edl';
import { MenuBar, type MenuGroup } from './components/MenuBar';
import { TelemetryBar } from './components/TelemetryBar';
import { DeviceConnectionPanel } from './components/DeviceConnectionPanel';
import { FirmwareFlashPanel } from './components/FirmwareFlashPanel';
import {
  ConsolePartitionPanel,
  type RightPanelTab,
} from './components/ConsolePartitionPanel';
import { StatusProgressFooter } from './components/StatusProgressFooter';
import {
  AboutModal,
  EraseConfirmModal,
  HelpGuideModal,
  HexPeekModal,
  PySide6ExportModal,
  SettingsModal,
} from './components/Modals';

const INITIAL_PORTS: EDLPortInfo[] = [
  {
    port: 'COM14',
    description: 'Qualcomm HS-USB QDLoader 9008',
    label: 'COM14 - Qualcomm HS-USB QDLoader 9008',
    vidPid: '05C6:9008',
    isEdl9008: true,
  },
  {
    port: 'COM11',
    description: 'Samsung Mobile USB Modem',
    label: 'COM11 - Samsung Mobile USB Modem',
    vidPid: '04E8:685D',
    isEdl9008: false,
  },
  {
    port: 'COM22',
    description: 'Qualcomm HS-USB Diagnostics 9091',
    label: 'COM22 - Qualcomm HS-USB Diagnostics 9091',
    vidPid: '05C6:9091',
    isEdl9008: false,
  },
];

const DEFAULT_SLOT_SIZES: Record<FirmwareSlotKey, { label: string; bytes: number; desc: string }> = {
  BL: { label: '84.2 MB', bytes: 84.2 * 1024 * 1024, desc: 'Bootloader / XBL / ABL' },
  AP: { label: '7.42 GB', bytes: 7.42 * 1024 * 1024 * 1024, desc: 'System / Super / Boot' },
  CP: { label: '280.4 MB', bytes: 280.4 * 1024 * 1024, desc: 'Modem / Baseband' },
  CSC: { label: '1.31 GB', bytes: 1.31 * 1024 * 1024 * 1024, desc: 'Region / Prism / Optics' },
  USERDATA: { label: '412.0 MB', bytes: 412 * 1024 * 1024, desc: 'Carrier / User Data' },
};

function makeSlotsFromModel(model: DeviceModelConfig): FirmwareSlotState[] {
  return (['BL', 'AP', 'CP', 'CSC', 'USERDATA'] as FirmwareSlotKey[]).map((key) => {
    const fileName = model.defaultFirmware[key] || '';
    return {
      key,
      label: key,
      description: DEFAULT_SLOT_SIZES[key].desc,
      enabled: key !== 'USERDATA' && fileName.length > 0,
      path: fileName ? `C:\\Firmware\\${model.modelCode}\\${fileName}` : '',
      sizeLabel: fileName ? DEFAULT_SLOT_SIZES[key].label : '0 B',
      sizeBytes: fileName ? DEFAULT_SLOT_SIZES[key].bytes : 0,
    };
  });
}

function formatNow(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

let logSeq = 1;

function createLog(channel: LogChannel, level: LogLevel, message: string): ConsoleLogEntry {
  return {
    id: `log-${logSeq++}`,
    timestamp: formatNow(),
    channel,
    level,
    message,
  };
}

function buildBootLogs(model: DeviceModelConfig): ConsoleLogEntry[] {
  return [
    createLog('SYS', 'INFO', 'SAMSUNG EDL FLASH TOOL v4.2 (Qualcomm 9008) initialized.'),
    createLog('SYS', 'WARN', 'Safe Dry-Run simulation mode enabled (no hardware writes performed).'),
    createLog('PORT', 'OK', 'Detected COM14 - Qualcomm HS-USB QDLoader 9008 [USB VID_05C6&PID_9008].'),
    createLog('SAHARA', 'INFO', `Loaded target profile: ${model.name} (${model.modelCode}) - ${model.bitVersion}`),
    createLog('FIREHOSE', 'OK', `Default programmer ready: ${model.programmer}`),
    createLog('GPT', 'OK', `Cached ${buildDefaultPartitions(model.storageBytes).length} GPT partitions across UFS LUN 0–5.`),
  ];
}

export default function App() {
  const initialModels = modelsSeed.models as DeviceModelConfig[];
  const [models, setModels] = useState<DeviceModelConfig[]>(initialModels);
  const [selectedModelId, setSelectedModelId] = useState<string>(initialModels[0].id);

  const activeModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? models[0],
    [models, selectedModelId]
  );

  const [dryRun, setDryRun] = useState(true);
  const [connected, setConnected] = useState(true);
  const [ports, setPorts] = useState<EDLPortInfo[]>(INITIAL_PORTS);
  const [selectedPort, setSelectedPort] = useState<string>('COM14');
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('test_point');
  const [programmerPath, setProgrammerPath] = useState<string>(
    `C:\\EDL\\Loaders\\${initialModels[0].programmer}`
  );
  const [slots, setSlots] = useState<FirmwareSlotState[]>(() =>
    makeSlotsFromModel(initialModels[0])
  );
  const [options, setOptions] = useState<FlashOptions>({
    autoReboot: true,
    skipSuperVerification: false,
    writeEfsBackup: true,
    wipeCache: true,
    formatUserdata: false,
  });
  const [settings, setSettings] = useState<EDLSettings>({
    packetSizeKB: 1024,
    firehoseTimeoutSec: 15,
    storageType: 'ufs',
    verbosity: 'standard',
    simulationSpeed: 'normal',
  });

  const [activeTab, setActiveTab] = useState<RightPanelTab>('console');
  const [logs, setLogs] = useState<ConsoleLogEntry[]>(() =>
    buildBootLogs(initialModels[0])
  );
  const [partitions, setPartitions] = useState<PartitionEntry[]>(() =>
    buildDefaultPartitions(initialModels[0].storageBytes)
  );
  const [selectedPartitionIds, setSelectedPartitionIds] = useState<string[]>([]);
  const [operations, setOperations] = useState<OperationRecord[]>([]);

  const [busy, setBusy] = useState(false);
  const [readyText, setReadyText] = useState('Ready · Dry-Run Simulation Mode');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [progress, setProgress] = useState<ProgressSnapshot>({
    overallPct: 0,
    overallLabel: 'Idle',
    partitionPct: 0,
    partitionLabel: 'Waiting for command',
    speedMBps: 0,
    bytesWritten: 0,
    totalBytes: 0,
  });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<
    | null
    | { type: 'erase' }
    | { type: 'hex'; partition: PartitionEntry }
    | { type: 'settings' }
    | { type: 'pyside6' }
    | { type: 'help' }
    | { type: 'about' }
  >(null);

  const timerRef = useRef<number | null>(null);
  const opStartRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const appendLog = useCallback(
    (channel: LogChannel, level: LogLevel, message: string) => {
      setLogs((prev) => [...prev.slice(-499), createLog(channel, level, message)]);
    },
    []
  );

  const updatePartitionStatus = useCallback(
    (name: string, status: PartitionStatus) => {
      setPartitions((prev) =>
        prev.map((p) => (p.name === name ? { ...p, status } : p))
      );
    },
    []
  );

  const controllerRef = useRef<EDLController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new EDLController({
      onLog: appendLog,
      onProgress: (snap) => setProgress(snap),
      onPartitionStatus: updatePartitionStatus,
      onPartitionsLoaded: (parts) => setPartitions(parts),
      onConnectionChange: (isConn) => setConnected(isConn),
    });
  }

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.dryRun = dryRun;
    ctrl.activePort = selectedPort;
    ctrl.connectionMode = connectionMode;
    ctrl.settings = settings;
  }, [dryRun, selectedPort, connectionMode, settings]);

  useEffect(() => {
    if (busy) {
      opStartRef.current = Date.now();
      setElapsedMs(0);
      timerRef.current = window.setInterval(() => {
        setElapsedMs(Date.now() - opStartRef.current);
      }, 100);
    } else if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [busy]);

  const runOperation = useCallback(
    async (
      command: string,
      summary: string,
      statusLabel: string,
      fn: (ctrl: EDLController) => Promise<boolean>
    ) => {
      const ctrl = controllerRef.current;
      if (!ctrl || ctrl.isRunning()) return;

      const opId = `op-${Date.now()}`;
      const startedAt = formatNow();
      const t0 = Date.now();

      setBusy(true);
      setReadyText(statusLabel);
      setOperations((prev) => [
        {
          id: opId,
          command,
          summary,
          startedAt,
          durationMs: 0,
          status: 'RUNNING',
          dryRun,
        },
        ...prev,
      ]);

      const ok = await fn(ctrl);
      const durationMs = Date.now() - t0;

      setBusy(false);
      setElapsedMs(durationMs);
      setProgress((prev) => ({ ...prev, speedMBps: 0 }));
      setOperations((prev) =>
        prev.map((op) =>
          op.id === opId
            ? {
                ...op,
                durationMs,
                status: ok ? 'COMPLETED' : 'ABORTED',
              }
            : op
        )
      );
      setReadyText(
        ok
          ? `Ready · ${dryRun ? 'Dry-Run Simulation Mode' : 'Live Hardware Mode'}`
          : 'Ready · Last job stopped'
      );
    },
    [dryRun]
  );

  const handleSelectModel = (id: string) => {
    const next = models.find((m) => m.id === id);
    if (!next) return;
    setSelectedModelId(id);
    setProgrammerPath(`C:\\EDL\\Loaders\\${next.programmer}`);
    setSlots(makeSlotsFromModel(next));
    setPartitions(buildDefaultPartitions(next.storageBytes));
    setSelectedPartitionIds([]);
    appendLog(
      'SYS',
      'INFO',
      `Switched target model to ${next.name} (${next.modelCode}) - ${next.bitVersion} [${next.socShort}]`
    );
  };

  const handleImportModelsJson = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      const list: DeviceModelConfig[] = Array.isArray(parsed)
        ? parsed
        : parsed.models;
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error('JSON must contain a non-empty "models" array.');
      }
      setModels(list);
      setSelectedModelId(list[0].id);
      setProgrammerPath(`C:\\EDL\\Loaders\\${list[0].programmer}`);
      setSlots(makeSlotsFromModel(list[0]));
      appendLog('SYS', 'SUCCESS', `Loaded ${list.length} device profiles from ${file.name}.`);
      showToast(`Imported ${list.length} model profiles`);
    } catch (err) {
      appendLog('SYS', 'ERROR', `Failed to load models JSON: ${(err as Error).message}`);
      showToast('Invalid model JSON file');
    }
  };

  const handleScanPorts = () => {
    runOperation(
      'list_edl_ports()',
      'Enumerate Windows Qualcomm 9008 serial ports',
      'Scanning COM ports...',
      async (ctrl) => {
        const list = await ctrl.list_edl_ports();
        if (list.length > 0) {
          setPorts(list);
          const edl = list.find((p) => p.isEdl9008) ?? list[0];
          setSelectedPort(edl.port);
          return true;
        }
        return false;
      }
    );
  };

  const handleSendLoader = () => {
    setActiveTab('console');
    runOperation(
      'send_firehose_loader()',
      programmerPath.split(/[\\/]/).pop() || activeModel.programmer,
      `Uploading Firehose programmer to ${selectedPort}...`,
      (ctrl) => ctrl.send_firehose_loader(programmerPath, activeModel)
    );
  };

  const handleReadInfo = () => {
    runOperation(
      'read_gpt_info()',
      `${activeModel.modelCode} (${activeModel.socShort}) · LUN 0–5`,
      `Reading GPT headers & telemetry from ${selectedPort}...`,
      async (ctrl) => {
        const parts = await ctrl.read_gpt_info(activeModel);
        return parts.length > 0;
      }
    );
  };

  const handleFlashFirmware = () => {
    setActiveTab('console');
    const activeNames = slots
      .filter((s) => s.enabled && s.path.trim().length > 0)
      .map((s) => s.key)
      .join(', ');
    runOperation(
      'flash_partitions()',
      `${activeModel.modelCode} · [${activeNames}]`,
      `Flashing ${activeNames} on ${activeModel.modelCode}...`,
      (ctrl) => ctrl.flash_partitions(slots, options, activeModel, partitions)
    );
  };

  const handleConfirmErase = (targets: PartitionEntry[]) => {
    setModal(null);
    setActiveTab('console');
    runOperation(
      'erase_partition()',
      targets.map((t) => t.name).join(', '),
      `Erasing ${targets.length} partition(s)...`,
      async (ctrl) => {
        for (const t of targets) {
          const ok = await ctrl.erase_partition(
            t.name,
            t.lun,
            t.startSector,
            t.numSectors
          );
          if (!ok) return false;
        }
        setSelectedPartitionIds([]);
        return true;
      }
    );
  };

  const handleBackupSelected = () => {
    const targets = partitions.filter((p) => selectedPartitionIds.includes(p.id));
    if (targets.length === 0) return;
    setActiveTab('console');
    runOperation(
      'backup_partitions()',
      targets.map((t) => t.name).join(', '),
      `Backing up ${targets.length} partition(s)...`,
      async () => {
        for (const t of targets) {
          appendLog(
            'FLASH',
            'INFO',
            `Reading ${t.name} (LUN ${t.lun}, ${t.sizeLabel}) -> backups/${activeModel.modelCode}_${t.name}.img`
          );
          await new Promise((r) => setTimeout(r, 220));
          updatePartitionStatus(t.name, 'BACKED UP');
          appendLog('FLASH', 'OK', `Backup complete: ${t.name}.img`);
        }
        return true;
      }
    );
  };

  const handleReboot = (target: 'system' | 'download' | 'recovery' = 'system') => {
    runOperation(
      `reboot_device("${target}")`,
      `Reboot ${selectedPort} to ${target.toUpperCase()}`,
      `Sending Firehose reset to ${target}...`,
      (ctrl) => ctrl.reboot_device(target)
    );
  };

  const handleExportLogs = () => {
    const text = logs
      .map((l) => `[${l.timestamp}] [${l.channel}] ${l.level}: ${l.message}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samsung_edl_${activeModel.modelCode.toLowerCase()}.log`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported console log');
  };

  const handleExportGptJson = () => {
    const blob = new Blob([JSON.stringify(partitions, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeModel.modelCode.toLowerCase()}_gpt_table.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendLog('GPT', 'OK', `Exported GPT table JSON (${partitions.length} partitions).`);
    showToast('Exported GPT JSON');
  };

  const handleResetWorkspace = () => {
    controllerRef.current?.abort();
    setConnected(true);
    setProgress({
      overallPct: 0,
      overallLabel: 'Idle',
      partitionPct: 0,
      partitionLabel: 'Waiting for command',
      speedMBps: 0,
      bytesWritten: 0,
      totalBytes: 0,
    });
    setElapsedMs(0);
    setPartitions(buildDefaultPartitions(activeModel.storageBytes));
    setSelectedPartitionIds([]);
    setSlots(makeSlotsFromModel(activeModel));
    setLogs(buildBootLogs(activeModel));
    setOperations([]);
    showToast('Workspace reset');
  };

  const handleToggleConnect = () => {
    setConnected((prev) => {
      const next = !prev;
      appendLog(
        'PORT',
        next ? 'OK' : 'WARN',
        next
          ? `Connected to ${selectedPort} (Qualcomm HS-USB QDLoader 9008).`
          : `Closed handle on ${selectedPort}.`
      );
      return next;
    });
  };

  const handleToggleDryRun = () => {
    setDryRun((prev) => {
      const next = !prev;
      appendLog(
        'SYS',
        next ? 'WARN' : 'INFO',
        next
          ? 'Switched to Safe Dry-Run Simulation Mode.'
          : 'Switched to Live Hardware Command Mode (requires native PySide6 + USB driver).'
      );
      setReadyText(
        `Ready · ${next ? 'Dry-Run Simulation Mode' : 'Live Hardware Mode'}`
      );
      return next;
    });
  };

  const menus: MenuGroup[] = [
    {
      id: 'file',
      label: 'File',
      items: [
        {
          label: 'Load Default Firmware Package',
          shortcut: 'Ctrl+O',
          disabled: busy,
          onClick: () => {
            setSlots(makeSlotsFromModel(activeModel));
            appendLog('SYS', 'INFO', `Loaded default package for ${activeModel.modelCode}.`);
          },
        },
        {
          label: 'Export Console Log (.log)',
          shortcut: 'Ctrl+S',
          onClick: handleExportLogs,
        },
        {
          label: 'Export PySide6 Python Source...',
          shortcut: 'Ctrl+E',
          dividerAfter: true,
          onClick: () => setModal({ type: 'pyside6' }),
        },
        {
          label: 'Reset Workspace',
          shortcut: 'Ctrl+R',
          onClick: handleResetWorkspace,
        },
      ],
    },
    {
      id: 'device',
      label: 'Device',
      items: [
        {
          label: 'Scan EDL Ports',
          shortcut: 'F5',
          disabled: busy,
          onClick: handleScanPorts,
        },
        {
          label: connected ? 'Disconnect Active Port' : 'Connect Active Port',
          disabled: busy,
          onClick: handleToggleConnect,
        },
        {
          label: 'Read Device Info & GPT',
          disabled: busy,
          dividerAfter: true,
          onClick: handleReadInfo,
        },
        {
          label: 'Reboot to System',
          disabled: busy,
          onClick: () => handleReboot('system'),
        },
        {
          label: 'Reboot to Download Mode',
          disabled: busy,
          onClick: () => handleReboot('download'),
        },
        {
          label: 'Reboot to Recovery',
          disabled: busy,
          onClick: () => handleReboot('recovery'),
        },
      ],
    },
    {
      id: 'firehose',
      label: 'Firehose',
      items: [
        {
          label: 'Send Programmer Loader (.elf/.mbn)',
          disabled: busy,
          onClick: handleSendLoader,
        },
        {
          label: 'Verify Programmer SHA256',
          onClick: () => {
            setActiveTab('console');
            appendLog(
              'FIREHOSE',
              'OK',
              `SHA256 verified for ${activeModel.programmer} -> [${activeModel.programmerHash}]`
            );
          },
        },
        {
          label: 'Use Sahara Handshake Mode',
          checked: connectionMode === 'sahara',
          onClick: () => setConnectionMode('sahara'),
        },
      ],
    },
    {
      id: 'partitions',
      label: 'Partitions',
      items: [
        {
          label: 'Read GPT Partition Table',
          disabled: busy,
          onClick: () => {
            setActiveTab('partitions');
            handleReadInfo();
          },
        },
        {
          label: 'Open Partition Manager Tab',
          onClick: () => setActiveTab('partitions'),
        },
        {
          label: 'Backup Selected Partitions',
          disabled: busy || selectedPartitionIds.length === 0,
          onClick: handleBackupSelected,
        },
        {
          label: 'Erase Partitions...',
          danger: true,
          disabled: busy,
          onClick: () => setModal({ type: 'erase' }),
        },
      ],
    },
    {
      id: 'tools',
      label: 'Tools',
      items: [
        {
          label: 'Dry-Run Simulation Mode',
          checked: dryRun,
          onClick: handleToggleDryRun,
        },
        {
          label: 'Export GPT Table as JSON',
          onClick: handleExportGptJson,
        },
        {
          label: 'Inspect Active Hex Sector',
          onClick: () => setModal({ type: 'hex', partition: partitions[0] }),
        },
        {
          label: 'Open Operations History',
          onClick: () => setActiveTab('operations'),
        },
      ],
    },
    {
      id: 'settings',
      label: 'Settings',
      items: [
        {
          label: 'Preferences & Firehose Options...',
          shortcut: 'Ctrl+,',
          onClick: () => setModal({ type: 'settings' }),
        },
        {
          label: 'Verbose Console Logging',
          checked: settings.verbosity === 'verbose',
          onClick: () =>
            setSettings((s) => ({
              ...s,
              verbosity: s.verbosity === 'verbose' ? 'standard' : 'verbose',
            })),
        },
      ],
    },
    {
      id: 'help',
      label: 'Help',
      items: [
        {
          label: 'EDL / Test Point Connection Guide',
          onClick: () => setModal({ type: 'help' }),
        },
        {
          label: 'PySide6 Export Architecture',
          dividerAfter: true,
          onClick: () => setModal({ type: 'pyside6' }),
        },
        {
          label: 'About SAMSUNG EDL FLASH TOOL',
          onClick: () => setModal({ type: 'about' }),
        },
      ],
    },
  ];

  const modelsJsonString = useMemo(
    () => JSON.stringify({ schemaVersion: '1.2', models }, null, 2),
    [models]
  );

  return (
    <div
      className={`h-screen w-screen bg-[#0c0e12] text-[#e5e8ee] flex flex-col overflow-hidden ${
        isFullscreen ? 'p-0' : 'p-0 sm:p-2.5 lg:p-3'
      }`}
    >
      {/* Desktop Window Shell */}
      <div
        className={`flex-1 flex flex-col min-h-0 bg-[#14171c] overflow-hidden ${
          isFullscreen
            ? ''
            : 'sm:rounded-[8px] sm:border sm:border-[#2c3340] sm:shadow-[0_24px_64px_rgba(0,0,0,0.65)]'
        }`}
      >
        <MenuBar
          menus={menus}
          dryRun={dryRun}
          onToggleDryRun={handleToggleDryRun}
          onMinimizeToast={() => showToast('Window minimized (web preview mode)')}
          onResetWorkspace={handleResetWorkspace}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        />

        <TelemetryBar
          connected={connected}
          onToggleConnect={handleToggleConnect}
          ports={ports}
          selectedPort={selectedPort}
          onSelectPort={(port) => {
            setSelectedPort(port);
            appendLog('PORT', 'INFO', `Selected serial endpoint ${port}.`);
          }}
          onScanPorts={handleScanPorts}
          activeModel={activeModel}
          busy={busy}
        />

        {/* 3-Column Fluent Workspace */}
        <main className="flex-1 min-h-0 p-2.5 grid grid-cols-1 lg:grid-cols-[minmax(285px,24%)_minmax(370px,36%)_minmax(380px,40%)] gap-2.5 overflow-y-auto lg:overflow-hidden bg-[#12151a]">
          <DeviceConnectionPanel
            connectionMode={connectionMode}
            onChangeMode={(mode) => {
              setConnectionMode(mode);
              appendLog('SAHARA', 'INFO', `Connection mode set to ${mode.replace('_', ' ').toUpperCase()}.`);
            }}
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            onImportModelsJson={handleImportModelsJson}
            programmerPath={programmerPath}
            onChangeProgrammerPath={setProgrammerPath}
            onSendLoader={handleSendLoader}
            activeModel={activeModel}
            connected={connected}
            busy={busy}
          />

          <FirmwareFlashPanel
            slots={slots}
            onToggleSlot={(key) =>
              setSlots((prev) =>
                prev.map((s) => (s.key === key ? { ...s, enabled: !s.enabled } : s))
              )
            }
            onChangeSlotPath={(key, path, sizeBytes) =>
              setSlots((prev) =>
                prev.map((s) =>
                  s.key === key
                    ? {
                        ...s,
                        path,
                        enabled: path.trim().length > 0 ? true : s.enabled,
                        sizeBytes: sizeBytes ?? (path ? DEFAULT_SLOT_SIZES[key].bytes : 0),
                        sizeLabel: sizeBytes
                          ? formatFileSize(sizeBytes)
                          : path
                            ? DEFAULT_SLOT_SIZES[key].label
                            : '0 B',
                      }
                    : s
                )
              )
            }
            onLoadDefaultPackage={() => {
              setSlots(makeSlotsFromModel(activeModel));
              appendLog('SYS', 'INFO', `Loaded default firmware package for ${activeModel.modelCode}.`);
            }}
            onClearSlots={() =>
              setSlots((prev) =>
                prev.map((s) => ({ ...s, enabled: false, path: '', sizeBytes: 0, sizeLabel: '0 B' }))
              )
            }
            options={options}
            onToggleOption={(key) =>
              setOptions((prev) => ({ ...prev, [key]: !prev[key] }))
            }
            onReadInfo={handleReadInfo}
            onFlashFirmware={handleFlashFirmware}
            onOpenEraseDialog={() => setModal({ type: 'erase' })}
            onRebootSystem={() => handleReboot('system')}
            onAbort={() => controllerRef.current?.abort()}
            busy={busy}
          />

          <ConsolePartitionPanel
            activeTab={activeTab}
            onTabChange={setActiveTab}
            logs={logs}
            onClearLogs={() => setLogs([])}
            onExportLogs={handleExportLogs}
            partitions={partitions}
            selectedPartitionIds={selectedPartitionIds}
            onTogglePartitionSelect={(id) =>
              setSelectedPartitionIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              )
            }
            onToggleSelectAllVisible={(visibleIds) =>
              setSelectedPartitionIds((prev) => {
                const allSelected = visibleIds.every((id) => prev.includes(id));
                if (allSelected) {
                  return prev.filter((id) => !visibleIds.includes(id));
                }
                return Array.from(new Set([...prev, ...visibleIds]));
              })
            }
            onInspectHex={(partition) => setModal({ type: 'hex', partition })}
            onEraseSelected={() => setModal({ type: 'erase' })}
            onBackupSelected={handleBackupSelected}
            operations={operations}
            onClearOperations={() => setOperations([])}
            busy={busy}
          />
        </main>

        <StatusProgressFooter
          progress={progress}
          busy={busy}
          readyText={readyText}
          connectedCount={connected ? 1 : 0}
          elapsedMs={elapsedMs}
        />
      </div>

      {/* Transient Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-[5px] bg-[#242a35] border border-[#3a4354] text-[12px] text-[#eef1f6] shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Active Modals */}
      {modal?.type === 'erase' && (
        <EraseConfirmModal
          partitions={partitions}
          initialSelectedIds={selectedPartitionIds}
          onConfirm={handleConfirmErase}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'hex' && (
        <HexPeekModal partition={modal.partition} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'settings' && (
        <SettingsModal
          settings={settings}
          dryRun={dryRun}
          onSave={(nextSettings, nextDryRun) => {
            setSettings(nextSettings);
            setDryRun(nextDryRun);
            setReadyText(
              `Ready · ${nextDryRun ? 'Dry-Run Simulation Mode' : 'Live Hardware Mode'}`
            );
            appendLog(
              'SYS',
              'OK',
              `Settings updated (packet=${nextSettings.packetSizeKB}KB, timeout=${nextSettings.firehoseTimeoutSec}s, storage=${nextSettings.storageType.toUpperCase()}, dry_run=${nextDryRun}).`
            );
            setModal(null);
            showToast('Settings saved');
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'pyside6' && (
        <PySide6ExportModal
          modelsJsonString={modelsJsonString}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'help' && (
        <HelpGuideModal onClose={() => setModal(null)} />
      )}
      {modal?.type === 'about' && <AboutModal onClose={() => setModal(null)} />}
    </div>
  );
}
