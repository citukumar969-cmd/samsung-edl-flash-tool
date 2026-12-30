import type { PartitionEntry } from '../types/edl';

export function buildDefaultPartitions(storageBytes: number): PartitionEntry[] {
  const is512 = storageBytes >= 500_000_000_000;
  const is128 = storageBytes <= 130_000_000_000;

  const userdataGB = is512 ? 462.4 : is128 ? 98.6 : 216.8;
  const userdataSectors = Math.round((userdataGB * 1024 * 1024 * 1024) / 4096);

  return [
    {
      id: 'lun1-xbl',
      name: 'xbl',
      lun: 1,
      startSector: '0x00000006',
      numSectors: 1536,
      sizeLabel: '6.0 MB',
      sizeBytes: 6 * 1024 * 1024,
      type: 'Boot',
      slot: 'BL',
      status: 'READY',
    },
    {
      id: 'lun1-xbl_config',
      name: 'xbl_config',
      lun: 1,
      startSector: '0x00000606',
      numSectors: 64,
      sizeLabel: '256 KB',
      sizeBytes: 256 * 1024,
      type: 'Boot',
      slot: 'BL',
      status: 'READY',
    },
    {
      id: 'lun4-abl',
      name: 'abl',
      lun: 4,
      startSector: '0x00001000',
      numSectors: 512,
      sizeLabel: '2.0 MB',
      sizeBytes: 2 * 1024 * 1024,
      type: 'Boot',
      slot: 'BL',
      status: 'READY',
    },
    {
      id: 'lun4-tz',
      name: 'tz',
      lun: 4,
      startSector: '0x00001200',
      numSectors: 1024,
      sizeLabel: '4.0 MB',
      sizeBytes: 4 * 1024 * 1024,
      type: 'Security',
      slot: 'BL',
      status: 'VERIFIED',
      protected: true,
    },
    {
      id: 'lun4-hyp',
      name: 'hyp',
      lun: 4,
      startSector: '0x00001600',
      numSectors: 2048,
      sizeLabel: '8.0 MB',
      sizeBytes: 8 * 1024 * 1024,
      type: 'Security',
      slot: 'BL',
      status: 'READY',
    },
    {
      id: 'lun4-keymaster',
      name: 'keymaster',
      lun: 4,
      startSector: '0x00001E00',
      numSectors: 128,
      sizeLabel: '512 KB',
      sizeBytes: 512 * 1024,
      type: 'Security',
      status: 'PROTECTED',
      protected: true,
    },
    {
      id: 'lun0-param',
      name: 'param',
      lun: 0,
      startSector: '0x00008000',
      numSectors: 2048,
      sizeLabel: '8.0 MB',
      sizeBytes: 8 * 1024 * 1024,
      type: 'Firmware',
      slot: 'BL',
      status: 'READY',
    },
    {
      id: 'lun0-boot',
      name: 'boot',
      lun: 0,
      startSector: '0x00010000',
      numSectors: 24576,
      sizeLabel: '96.0 MB',
      sizeBytes: 96 * 1024 * 1024,
      type: 'System',
      slot: 'AP',
      status: 'READY',
    },
    {
      id: 'lun0-vendor_boot',
      name: 'vendor_boot',
      lun: 0,
      startSector: '0x00016000',
      numSectors: 24576,
      sizeLabel: '96.0 MB',
      sizeBytes: 96 * 1024 * 1024,
      type: 'Vendor',
      slot: 'AP',
      status: 'READY',
    },
    {
      id: 'lun0-dtbo',
      name: 'dtbo',
      lun: 0,
      startSector: '0x0001C000',
      numSectors: 6144,
      sizeLabel: '24.0 MB',
      sizeBytes: 24 * 1024 * 1024,
      type: 'System',
      slot: 'AP',
      status: 'READY',
    },
    {
      id: 'lun0-vbmeta',
      name: 'vbmeta',
      lun: 0,
      startSector: '0x0001D800',
      numSectors: 32,
      sizeLabel: '128 KB',
      sizeBytes: 128 * 1024,
      type: 'Security',
      slot: 'AP',
      status: 'VERIFIED',
    },
    {
      id: 'lun0-recovery',
      name: 'recovery',
      lun: 0,
      startSector: '0x0001E000',
      numSectors: 26624,
      sizeLabel: '104.0 MB',
      sizeBytes: 104 * 1024 * 1024,
      type: 'System',
      slot: 'AP',
      status: 'READY',
    },
    {
      id: 'lun0-super',
      name: 'super',
      lun: 0,
      startSector: '0x00030000',
      numSectors: 2981888,
      sizeLabel: '11.4 GB',
      sizeBytes: 11.4 * 1024 * 1024 * 1024,
      type: 'System',
      slot: 'AP',
      status: 'READY',
    },
    {
      id: 'lun0-prism',
      name: 'prism',
      lun: 0,
      startSector: '0x00308000',
      numSectors: 307200,
      sizeLabel: '1.2 GB',
      sizeBytes: 1.2 * 1024 * 1024 * 1024,
      type: 'Vendor',
      slot: 'CSC',
      status: 'READY',
    },
    {
      id: 'lun0-optics',
      name: 'optics',
      lun: 0,
      startSector: '0x00353000',
      numSectors: 16384,
      sizeLabel: '64.0 MB',
      sizeBytes: 64 * 1024 * 1024,
      type: 'Vendor',
      slot: 'CSC',
      status: 'READY',
    },
    {
      id: 'lun0-cache',
      name: 'cache',
      lun: 0,
      startSector: '0x00357000',
      numSectors: 153600,
      sizeLabel: '600.0 MB',
      sizeBytes: 600 * 1024 * 1024,
      type: 'User',
      slot: 'CSC',
      status: 'READY',
    },
    {
      id: 'lun4-modem',
      name: 'modem',
      lun: 4,
      startSector: '0x00004000',
      numSectors: 71680,
      sizeLabel: '280.0 MB',
      sizeBytes: 280 * 1024 * 1024,
      type: 'Modem',
      slot: 'CP',
      status: 'READY',
    },
    {
      id: 'lun5-modemst1',
      name: 'modemst1',
      lun: 5,
      startSector: '0x00000006',
      numSectors: 1024,
      sizeLabel: '4.0 MB',
      sizeBytes: 4 * 1024 * 1024,
      type: 'Modem',
      status: 'PROTECTED',
      protected: true,
    },
    {
      id: 'lun5-modemst2',
      name: 'modemst2',
      lun: 5,
      startSector: '0x00000406',
      numSectors: 1024,
      sizeLabel: '4.0 MB',
      sizeBytes: 4 * 1024 * 1024,
      type: 'Modem',
      status: 'PROTECTED',
      protected: true,
    },
    {
      id: 'lun5-efs',
      name: 'efs',
      lun: 5,
      startSector: '0x00001000',
      numSectors: 5120,
      sizeLabel: '20.0 MB',
      sizeBytes: 20 * 1024 * 1024,
      type: 'Security',
      status: 'PROTECTED',
      protected: true,
    },
    {
      id: 'lun5-sec_efs',
      name: 'sec_efs',
      lun: 5,
      startSector: '0x00002400',
      numSectors: 5120,
      sizeLabel: '20.0 MB',
      sizeBytes: 20 * 1024 * 1024,
      type: 'Security',
      status: 'PROTECTED',
      protected: true,
    },
    {
      id: 'lun0-persist',
      name: 'persist',
      lun: 0,
      startSector: '0x0037C800',
      numSectors: 8192,
      sizeLabel: '32.0 MB',
      sizeBytes: 32 * 1024 * 1024,
      type: 'Firmware',
      status: 'READY',
    },
    {
      id: 'lun0-metadata',
      name: 'metadata',
      lun: 0,
      startSector: '0x0037E800',
      numSectors: 8192,
      sizeLabel: '32.0 MB',
      sizeBytes: 32 * 1024 * 1024,
      type: 'User',
      status: 'READY',
    },
    {
      id: 'lun0-userdata',
      name: 'userdata',
      lun: 0,
      startSector: '0x00380800',
      numSectors: userdataSectors,
      sizeLabel: `${userdataGB.toFixed(1)} GB`,
      sizeBytes: Math.round(userdataGB * 1024 * 1024 * 1024),
      type: 'User',
      slot: 'USERDATA',
      status: 'READY',
    },
  ];
}

export function generateHexPreview(partition: PartitionEntry): string[] {
  const seed = partition.name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const rows: string[] = [];
  const baseAddr = parseInt(partition.startSector, 16) * 4096;

  for (let r = 0; r < 12; r++) {
    const addr = (baseAddr + r * 16).toString(16).padStart(10, '0').toUpperCase();
    const bytes: string[] = [];
    let ascii = '';
    for (let c = 0; c < 16; c++) {
      let val = (seed * 17 + r * 31 + c * 13) & 0xff;
      if (r === 0 && c < partition.name.length && partition.type !== 'Security') {
        val = partition.name.toUpperCase().charCodeAt(c);
      }
      if (r === 0 && c === 0 && partition.name === 'boot') {
        val = 0x41; // ANDROID!
      }
      if (r === 0 && c < 8 && partition.name === 'boot') {
        val = 'ANDROID!'.charCodeAt(c);
      }
      if (r === 0 && c < 4 && partition.name === 'xbl') {
        val = [0x7f, 0x45, 0x4c, 0x46][c]; // ELF magic
      }
      bytes.push(val.toString(16).padStart(2, '0').toUpperCase());
      ascii += val >= 32 && val <= 126 ? String.fromCharCode(val) : '.';
    }
    rows.push(`0x${addr}  ${bytes.slice(0, 8).join(' ')}  ${bytes.slice(8).join(' ')}  |${ascii}|`);
  }
  return rows;
}
