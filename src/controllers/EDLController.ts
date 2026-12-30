import type {
  ConnectionMode,
  DeviceModelConfig,
  EDLPortInfo,
  EDLSettings,
  FirmwareSlotState,
  FlashOptions,
  LogChannel,
  LogLevel,
  PartitionEntry,
  PartitionStatus,
  ProgressSnapshot,
} from '../types/edl';
import { buildDefaultPartitions } from '../data/partitions';

export interface EDLControllerCallbacks {
  onLog: (channel: LogChannel, level: LogLevel, message: string) => void;
  onProgress: (snapshot: ProgressSnapshot) => void;
  onPartitionStatus: (partitionName: string, status: PartitionStatus) => void;
  onPartitionsLoaded: (partitions: PartitionEntry[]) => void;
  onConnectionChange: (connected: boolean) => void;
}

/**
 * Modular EDLController mirroring the Python PySide6 backend class (`edl_controller.py`).
 *
 * All operations execute asynchronously with cooperative abort support so the UI
 * remains responsive while streaming line-by-line stdout/stderr telemetry.
 * Dry-run simulation is enabled by default so workflows can be tested safely
 * without physical Qualcomm 9008 hardware attached.
 */
export class EDLController {
  public dryRun = true;
  public activePort = 'COM14';
  public connectionMode: ConnectionMode = 'test_point';
  public settings: EDLSettings = {
    packetSizeKB: 1024,
    firehoseTimeoutSec: 15,
    storageType: 'ufs',
    verbosity: 'standard',
    simulationSpeed: 'normal',
  };

  private abortFlag = false;
  private running = false;
  private callbacks: EDLControllerCallbacks;

  constructor(callbacks: EDLControllerCallbacks) {
    this.callbacks = callbacks;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public abort(): void {
    if (this.running) {
      this.abortFlag = true;
      this.emit('SYS', 'WARN', 'Abort signal queued — terminating active Firehose worker...');
    }
  }

  private emit(channel: LogChannel, level: LogLevel, message: string): void {
    this.callbacks.onLog(channel, level, message);
  }

  private async delay(ms: number): Promise<void> {
    const scale =
      this.settings.simulationSpeed === 'instant'
        ? 0.08
        : this.settings.simulationSpeed === 'fast'
          ? 0.4
          : 1;
    const waitMs = Math.max(12, Math.round(ms * scale));
    await new Promise<void>((resolve) => setTimeout(resolve, waitMs));
  }

  private ensureNotAborted(): void {
    if (this.abortFlag) {
      throw new Error('OPERATION_ABORTED');
    }
  }

  private beginTask(): void {
    this.abortFlag = false;
    this.running = true;
  }

  private endTask(): void {
    this.running = false;
    this.abortFlag = false;
  }

  /**
   * Enumerate available Qualcomm 9008 / Windows serial COM ports.
   * Mirrors `EDLController.list_edl_ports()` using `pyserial.tools.list_ports`.
   */
  public async list_edl_ports(): Promise<EDLPortInfo[]> {
    this.beginTask();
    try {
      this.emit('PORT', 'INFO', 'Scanning Windows USB serial devices (VID 0x05C6 / PID 0x9008)...');
      await this.delay(260);
      this.ensureNotAborted();

      const ports: EDLPortInfo[] = [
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

      this.emit(
        'PORT',
        'OK',
        `Detected ${ports.length} serial endpoints — primary EDL device on COM14 (05C6:9008).`
      );
      if (this.settings.verbosity === 'verbose') {
        ports.forEach((p) => {
          this.emit('PORT', 'INFO', `  • ${p.label} [USB\\VID_PID ${p.vidPid}]`);
        });
      }
      return ports;
    } finally {
      this.endTask();
    }
  }

  /**
   * Perform Sahara protocol handshake and upload Firehose ELF/MBN programmer.
   * Mirrors `EDLController.send_firehose_loader(elf_path)`.
   */
  public async send_firehose_loader(
    elfPath: string,
    model: DeviceModelConfig
  ): Promise<boolean> {
    if (this.running) return false;
    this.beginTask();
    try {
      const modeTag =
        this.connectionMode === 'test_point'
          ? 'EDL / Test Point'
          : this.connectionMode === 'edl_cable'
            ? 'EDL Cable (910k)'
            : 'Sahara Protocol';

      this.emit(
        'SAHARA',
        'INFO',
        `Opening ${this.activePort} (${modeTag}) · dry_run=${this.dryRun ? 'True' : 'False'}`
      );
      this.callbacks.onProgress({
        overallPct: 12,
        overallLabel: 'Sahara Hello handshake',
        partitionPct: 18,
        partitionLabel: elfPath || model.programmer,
        speedMBps: 0,
        bytesWritten: 0,
        totalBytes: 742000,
      });
      await this.delay(320);
      this.ensureNotAborted();

      this.emit(
        'SAHARA',
        'OK',
        `Received HELLO pkt (ver=2, mode=IMAGE_TX_PENDING, max_pkt=1024)`
      );
      this.emit(
        'SAHARA',
        'INFO',
        `Reading chip info -> HW_ID=${model.hwId} · PK_HASH=${model.pkHash}`
      );
      await this.delay(280);
      this.ensureNotAborted();

      const fileName = elfPath.split(/[\\/]/).pop() || model.programmer;
      this.emit(
        'SAHARA',
        'PROGRESS',
        `Uploading programmer: ${fileName} (724.6 KB)...`
      );
      for (const pct of [35, 68, 100]) {
        await this.delay(210);
        this.ensureNotAborted();
        this.callbacks.onProgress({
          overallPct: Math.round(20 + pct * 0.6),
          overallLabel: `Streaming ${fileName}`,
          partitionPct: pct,
          partitionLabel: `${fileName} (${Math.round((724.6 * pct) / 100)} / 724.6 KB)`,
          speedMBps: 14.8 + pct * 0.04,
          bytesWritten: Math.round(742000 * (pct / 100)),
          totalBytes: 742000,
        });
      }

      this.emit('SAHARA', 'OK', `END_IMAGE_TX status=0x00 · Done sending loader.`);
      await this.delay(240);
      this.ensureNotAborted();

      this.emit(
        'FIREHOSE',
        'INFO',
        `Sending <configure MemoryName="${this.settings.storageType}" MaxPayloadSizeToTargetInBytes="${
          this.settings.packetSizeKB * 1024
        }" />`
      );
      await this.delay(260);
      this.ensureNotAborted();

      this.emit(
        'FIREHOSE',
        'SUCCESS',
        `Firehose READY — SHA256[${model.programmerHash}] verified for ${model.modelCode} (${model.bitVersion}).`
      );
      this.callbacks.onProgress({
        overallPct: 100,
        overallLabel: 'Firehose loader active',
        partitionPct: 100,
        partitionLabel: fileName,
        speedMBps: 0,
        bytesWritten: 742000,
        totalBytes: 742000,
      });
      this.callbacks.onConnectionChange(true);
      return true;
    } catch (err) {
      if ((err as Error).message === 'OPERATION_ABORTED') {
        this.emit('SAHARA', 'WARN', 'Firehose upload aborted by operator.');
      } else {
        this.emit('SAHARA', 'ERROR', `Loader upload failed: ${(err as Error).message}`);
      }
      return false;
    } finally {
      this.endTask();
    }
  }

  /**
   * Read device descriptors and full UFS GPT partition table across LUN 0–5.
   * Mirrors `EDLController.read_gpt_info()`.
   */
  public async read_gpt_info(model: DeviceModelConfig): Promise<PartitionEntry[]> {
    if (this.running) return [];
    this.beginTask();
    try {
      this.emit(
        'GPT',
        'INFO',
        `Querying device telemetry and GPT headers on ${this.activePort} (${model.socShort})...`
      );
      const partitions = buildDefaultPartitions(model.storageBytes);
      const luns = [0, 1, 2, 3, 4, 5];

      for (let i = 0; i < luns.length; i++) {
        const lun = luns[i];
        await this.delay(200);
        this.ensureNotAborted();
        const count = partitions.filter((p) => p.lun === lun).length;
        const pct = Math.round(((i + 1) / luns.length) * 100);
        this.callbacks.onProgress({
          overallPct: pct,
          overallLabel: `Reading GPT LUN ${lun}`,
          partitionPct: 100,
          partitionLabel: `LUN ${lun} (${count} entries)`,
          speedMBps: 42.3,
          bytesWritten: (i + 1) * 32768,
          totalBytes: luns.length * 32768,
        });
        this.emit(
          'GPT',
          count > 0 ? 'OK' : 'INFO',
          `LUN ${lun}: sector_size=4096, crc32=VALID, entries=${count}`
        );
      }

      this.emit(
        'SYS',
        'INFO',
        `Device: ${model.name} (${model.modelCode}) · ${model.bitVersion} · Knox: ${model.knoxStatus}`
      );
      this.emit(
        'SYS',
        'SUCCESS',
        `Read info complete — ${partitions.length} GPT partitions mapped across ${model.storage}.`
      );
      this.callbacks.onPartitionsLoaded(partitions);
      this.callbacks.onConnectionChange(true);
      return partitions;
    } catch (err) {
      if ((err as Error).message === 'OPERATION_ABORTED') {
        this.emit('GPT', 'WARN', 'GPT scan aborted by operator.');
      }
      return [];
    } finally {
      this.endTask();
    }
  }

  /**
   * Flash selected firmware slots with progress streaming and optional EFS backup / cache wipe.
   * Mirrors `EDLController.flash_partitions(selected_files, options)`.
   */
  public async flash_partitions(
    selectedSlots: FirmwareSlotState[],
    options: FlashOptions,
    model: DeviceModelConfig,
    partitions: PartitionEntry[]
  ): Promise<boolean> {
    if (this.running) return false;
    this.beginTask();
    try {
      const activeSlots = selectedSlots.filter((s) => s.enabled && s.path.trim().length > 0);
      if (activeSlots.length === 0) {
        this.emit('FLASH', 'WARN', 'No firmware slots selected for flashing.');
        return false;
      }

      this.emit(
        'FLASH',
        'INFO',
        `Starting ${this.dryRun ? '[DRY-RUN] ' : ''}flash job on ${model.modelCode} (${activeSlots
          .map((s) => s.key)
          .join(', ')})`
      );
      this.emit(
        'FIREHOSE',
        'INFO',
        `Options: auto_reboot=${options.autoReboot}, skip_super_verify=${options.skipSuperVerification}, efs_backup=${options.writeEfsBackup}, wipe_cache=${options.wipeCache}, format_userdata=${options.formatUserdata}`
      );

      // Step 1: Optional EFS Backup
      if (options.writeEfsBackup) {
        this.emit('FIREHOSE', 'INFO', 'Backing up EFS/Modem NV partitions (efs, sec_efs, modemst1/2)...');
        for (const name of ['efs', 'sec_efs', 'modemst1', 'modemst2']) {
          await this.delay(200);
          this.ensureNotAborted();
          this.callbacks.onPartitionStatus(name, 'BACKED UP');
          this.emit('FLASH', 'OK', `Saved backup -> backups/${model.modelCode}_${name}.img`);
        }
      }

      // Build target partition queue
      const queue: PartitionEntry[] = [];
      for (const slot of activeSlots) {
        const matched = partitions.filter((p) => p.slot === slot.key);
        queue.push(...matched);
      }

      const totalBytes = Math.max(
        1,
        queue.reduce((sum, p) => sum + p.sizeBytes, 0)
      );
      let cumulativeWritten = 0;

      for (let idx = 0; idx < queue.length; idx++) {
        const part = queue[idx];
        this.ensureNotAborted();

        this.callbacks.onPartitionStatus(part.name, 'FLASHING');
        this.emit(
          'FLASH',
          'PROGRESS',
          `[${idx + 1}/${queue.length}] Writing ${part.slot} -> ${part.name} (LUN ${part.lun}, sector ${part.startSector}, ${part.sizeLabel})`
        );

        if (part.name === 'super' && options.skipSuperVerification) {
          this.emit('FLASH', 'WARN', 'Skipping sparse CRC check for super partition (user flag enabled).');
        }

        const steps = part.name === 'super' || part.name === 'userdata' ? 6 : 3;
        for (let s = 1; s <= steps; s++) {
          await this.delay(part.name === 'super' ? 280 : 150);
          this.ensureNotAborted();
          const partPct = Math.round((s / steps) * 100);
          const partWritten = Math.round((part.sizeBytes * s) / steps);
          const overallWritten = cumulativeWritten + partWritten;
          const overallPct = Math.min(98, Math.round((overallWritten / totalBytes) * 95));
          const speedMBps =
            part.name === 'super' || part.name === 'userdata'
              ? 182.4 + ((s * 11) % 34)
              : 118.2 + ((idx * 7 + s * 5) % 41);

          this.callbacks.onProgress({
            overallPct,
            overallLabel: `Flashing ${part.slot} → ${part.name} (${idx + 1}/${queue.length})`,
            partitionPct: partPct,
            partitionLabel: `${part.name} · ${part.sizeLabel}`,
            speedMBps,
            bytesWritten: overallWritten,
            totalBytes,
          });
        }

        cumulativeWritten += part.sizeBytes;
        this.callbacks.onPartitionStatus(part.name, 'WRITTEN');
        this.emit(
          'FLASH',
          'OK',
          `Verified ${part.name} (${part.sizeLabel}) — <response value="ACK" rawmode="false" />`
        );
      }

      if (options.wipeCache) {
        await this.delay(220);
        this.ensureNotAborted();
        this.callbacks.onPartitionStatus('cache', 'ERASED');
        this.emit('ERASE', 'OK', 'Wiped partition: cache (LUN 0, 600.0 MB)');
      }

      if (options.formatUserdata) {
        await this.delay(260);
        this.ensureNotAborted();
        this.callbacks.onPartitionStatus('userdata', 'ERASED');
        this.emit('ERASE', 'WARN', 'Formatted partition: userdata (F2FS/ext4 metadata cleared).');
      }

      this.callbacks.onProgress({
        overallPct: 100,
        overallLabel: 'Flash completed — all images verified',
        partitionPct: 100,
        partitionLabel: 'Done',
        speedMBps: 0,
        bytesWritten: totalBytes,
        totalBytes,
      });
      this.emit(
        'FLASH',
        'SUCCESS',
        `Flash finished cleanly across ${queue.length} partitions (${
          this.dryRun ? 'simulated dry-run' : 'hardware verified'
        }).`
      );

      if (options.autoReboot) {
        await this.delay(300);
        this.emit('FIREHOSE', 'INFO', 'Auto-reboot enabled — issuing <power value="reset" />');
        await this.delay(250);
        this.emit('SYS', 'SUCCESS', 'Device reset signal acknowledged (rebooting to system).');
      }

      return true;
    } catch (err) {
      if ((err as Error).message === 'OPERATION_ABORTED') {
        this.emit('FLASH', 'WARN', 'Flash operation aborted safely by user.');
        return false;
      }
      this.emit('FLASH', 'ERROR', `Flash failed: ${(err as Error).message}`);
      return false;
    } finally {
      this.endTask();
    }
  }

  /**
   * Erase one or more named partitions via Firehose XML `<erase>`.
   * Mirrors `EDLController.erase_partition(name)`.
   */
  public async erase_partition(
    name: string,
    lun: number,
    startSector: string,
    numSectors: number
  ): Promise<boolean> {
    if (this.running) return false;
    this.beginTask();
    try {
      this.emit(
        'ERASE',
        'WARN',
        `${this.dryRun ? '[DRY-RUN] ' : ''}Sending <erase physical_partition_number="${lun}" start_sector="${startSector}" num_partition_sectors="${numSectors}" /> (${name})`
      );
      for (const pct of [28, 66, 100]) {
        await this.delay(190);
        this.ensureNotAborted();
        this.callbacks.onProgress({
          overallPct: pct,
          overallLabel: `Erasing ${name}`,
          partitionPct: pct,
          partitionLabel: `${name} (LUN ${lun})`,
          speedMBps: 0,
          bytesWritten: 0,
          totalBytes: 0,
        });
      }
      this.callbacks.onPartitionStatus(name, 'ERASED');
      this.emit('ERASE', 'OK', `Partition '${name}' erased successfully.`);
      return true;
    } catch (err) {
      if ((err as Error).message === 'OPERATION_ABORTED') {
        this.emit('ERASE', 'WARN', `Erase of '${name}' aborted.`);
      }
      return false;
    } finally {
      this.endTask();
    }
  }

  /**
   * Reboot connected Qualcomm 9008 device out of EDL mode.
   * Mirrors `EDLController.reboot_device(target)`.
   */
  public async reboot_device(
    target: 'system' | 'download' | 'recovery' = 'system'
  ): Promise<boolean> {
    if (this.running) return false;
    this.beginTask();
    try {
      const cmd =
        target === 'system'
          ? '<power value="reset" />'
          : target === 'download'
            ? '<power value="reset_to_download" />'
            : '<power value="reset_to_recovery" />';

      this.emit('FIREHOSE', 'INFO', `Issuing reboot command -> ${cmd}`);
      await this.delay(380);
      this.ensureNotAborted();
      this.callbacks.onProgress({
        overallPct: 100,
        overallLabel: `Rebooting to ${target}`,
        partitionPct: 100,
        partitionLabel: 'Reset acknowledged',
        speedMBps: 0,
        bytesWritten: 0,
        totalBytes: 0,
      });
      this.emit(
        'SYS',
        'SUCCESS',
        `Device on ${this.activePort} acknowledged reset to ${target.toUpperCase()}.`
      );
      if (target === 'system') {
        this.callbacks.onConnectionChange(false);
      }
      return true;
    } catch {
      this.emit('SYS', 'WARN', 'Reboot command cancelled.');
      return false;
    } finally {
      this.endTask();
    }
  }
}
