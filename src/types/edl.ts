export type FirmwareSlotKey = 'BL' | 'AP' | 'CP' | 'CSC' | 'USERDATA';

export type ConnectionMode = 'test_point' | 'edl_cable' | 'sahara';

export type LogLevel = 'INFO' | 'OK' | 'SUCCESS' | 'PROGRESS' | 'WARN' | 'ERROR';

export type LogChannel = 'SYS' | 'PORT' | 'SAHARA' | 'FIREHOSE' | 'GPT' | 'FLASH' | 'ERASE';

export type PartitionStatus =
  | 'READY'
  | 'VERIFIED'
  | 'FLASHING'
  | 'WRITTEN'
  | 'BACKED UP'
  | 'ERASED'
  | 'PROTECTED';

export interface DeviceModelConfig {
  id: string;
  name: string;
  modelCode: string;
  bitVersion: string;
  chipset: string;
  socShort: string;
  brand: string;
  programmer: string;
  programmerHash: string;
  knoxStatus: string;
  hwId: string;
  pkHash: string;
  storage: string;
  storageBytes: number;
  batteryPct: number;
  batteryVoltage: string;
  androidVersion: string;
  defaultFirmware: Record<FirmwareSlotKey, string>;
}

export interface EDLPortInfo {
  port: string;
  description: string;
  label: string;
  vidPid: string;
  isEdl9008: boolean;
}

export interface PartitionEntry {
  id: string;
  name: string;
  lun: number;
  startSector: string;
  numSectors: number;
  sizeLabel: string;
  sizeBytes: number;
  type: 'Boot' | 'System' | 'Modem' | 'Security' | 'User' | 'Firmware' | 'Vendor';
  slot?: FirmwareSlotKey;
  status: PartitionStatus;
  protected?: boolean;
}

export interface FirmwareSlotState {
  key: FirmwareSlotKey;
  label: string;
  description: string;
  enabled: boolean;
  path: string;
  sizeLabel: string;
  sizeBytes: number;
}

export interface FlashOptions {
  autoReboot: boolean;
  skipSuperVerification: boolean;
  writeEfsBackup: boolean;
  wipeCache: boolean;
  formatUserdata: boolean;
}

export interface ConsoleLogEntry {
  id: string;
  timestamp: string;
  channel: LogChannel;
  level: LogLevel;
  message: string;
}

export interface OperationRecord {
  id: string;
  command: string;
  summary: string;
  startedAt: string;
  durationMs: number;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED' | 'ABORTED';
  dryRun: boolean;
}

export interface ProgressSnapshot {
  overallPct: number;
  overallLabel: string;
  partitionPct: number;
  partitionLabel: string;
  speedMBps: number;
  bytesWritten: number;
  totalBytes: number;
}

export interface EDLSettings {
  packetSizeKB: number;
  firehoseTimeoutSec: number;
  storageType: 'ufs' | 'emmc';
  verbosity: 'standard' | 'verbose';
  simulationSpeed: 'normal' | 'fast' | 'instant';
}
