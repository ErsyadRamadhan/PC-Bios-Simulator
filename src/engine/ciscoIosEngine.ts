export type CiscoCliMode = 'USER_EXEC' | 'PRIV_EXEC' | 'GLOBAL_CONFIG' | 'IF_CONFIG' | 'VLAN_CONFIG';

export interface CiscoPortState {
  id: string; // e.g. 'Fa0/1' .. 'Fa0/24', 'Gi0/1', 'Gi0/2'
  shortId: string;
  adminUp: boolean;
  vlanId: number;
  mode: 'access' | 'trunk';
  speed: '100Mbps' | '1Gbps' | '10Gbps';
  description: string;
  connectedDevice: string | null;
  macAddress: string;
  ipAddress?: string;
  subnetMask?: string;
}

export interface CiscoVlanEntry {
  id: number;
  name: string;
  status: 'active' | 'suspend';
}

export interface CiscoSwitchConfig {
  hostname: string;
  vlans: CiscoVlanEntry[];
  ports: CiscoPortState[];
  managementIp: string;
  managementMask: string;
  defaultGateway: string;
  savedAt: number | null;
}

export interface CiscoCliSessionState {
  mode: CiscoCliMode;
  selectedPorts: string[];
  selectedVlanId: number | null;
}

export interface CiscoCliCommandResult {
  outputLines: string[];
  nextConfig: CiscoSwitchConfig;
  nextSession: CiscoCliSessionState;
  clearScreen?: boolean;
  /** Non-undefined when Gi0/1 WAN uplink admin status explicitly changed. */
  nextLabNetworkOnline?: boolean;
}

export function createDefaultCiscoSwitchConfig(): CiscoSwitchConfig {
  const ports: CiscoPortState[] = [];

  for (let i = 1; i <= 24; i += 1) {
    const id = `Fa0/${i}`;
    const pcHex = i.toString(16).padStart(2, '0');
    let connectedDevice: string | null = null;
    let description = `UNUSED-PORT-${i}`;
    let vlanId = 10;
    let speed: '100Mbps' | '1Gbps' = '1Gbps';

    if (i <= 16) {
      const pcName = `PC-${String(i).padStart(2, '0')}`;
      connectedDevice = pcName;
      description = `WORKSTATION-${pcName}`;
      vlanId = 10;
    } else if (i === 17) {
      connectedDevice = 'LAB-SRV-01';
      description = 'SERVER-COMPUTE-01';
      vlanId = 20;
    } else if (i === 18) {
      connectedDevice = 'LAB-NAS-02';
      description = 'STORAGE-NAS-RAID10';
      vlanId = 20;
    } else if (i === 19) {
      connectedDevice = 'INFOCUS-LAB';
      description = 'PROJECTOR-INFOCUS';
      vlanId = 30;
      speed = '100Mbps';
    } else if (i === 20) {
      connectedDevice = 'DOSEN-LAPTOP';
      description = 'MEJA-DOSEN-UPLINK';
      vlanId = 30;
    }

    ports.push({
      id,
      shortId: `fa0/${i}`,
      adminUp: i <= 20,
      vlanId,
      mode: 'access',
      speed,
      description,
      connectedDevice,
      macAddress: `001a.2b3c.10${pcHex}`,
    });
  }

  ports.push(
    {
      id: 'Gi0/1',
      shortId: 'gi0/1',
      adminUp: true,
      vlanId: 1,
      mode: 'trunk',
      speed: '10Gbps',
      description: 'WAN-UPLINK-UNIKOM-CORE',
      connectedDevice: 'CORE-GW-UNIKOM',
      macAddress: '001a.2b3c.ff01',
      ipAddress: '10.10.42.254',
      subnetMask: '255.255.255.0',
    },
    {
      id: 'Gi0/2',
      shortId: 'gi0/2',
      adminUp: true,
      vlanId: 1,
      mode: 'trunk',
      speed: '10Gbps',
      description: 'BACKUP-FIBER-SFP',
      connectedDevice: 'DIST-SW-LT4',
      macAddress: '001a.2b3c.ff02',
    }
  );

  return {
    hostname: 'UNIKOM-SW1',
    vlans: [
      { id: 1, name: 'default', status: 'active' },
      { id: 10, name: 'LAB-PC', status: 'active' },
      { id: 20, name: 'SERVER-NAS', status: 'active' },
      { id: 30, name: 'DOSEN-AV', status: 'active' },
      { id: 99, name: 'MGMT-NET', status: 'active' },
    ],
    ports,
    managementIp: '10.10.42.2',
    managementMask: '255.255.255.0',
    defaultGateway: '10.10.42.254',
    savedAt: null,
  };
}

export function getCiscoPrompt(
  config: CiscoSwitchConfig,
  session: CiscoCliSessionState
): string {
  const host = config.hostname || 'Switch';
  switch (session.mode) {
    case 'USER_EXEC':
      return `${host}>`;
    case 'PRIV_EXEC':
      return `${host}#`;
    case 'GLOBAL_CONFIG':
      return `${host}(config)#`;
    case 'IF_CONFIG':
      return `${host}(config-if)#`;
    case 'VLAN_CONFIG':
      return `${host}(config-vlan)#`;
  }
}

function normalizePortSpec(token: string): string | null {
  const clean = token.trim().toLowerCase().replace(/\s+/g, '');
  const faMatch = clean.match(/^(?:fastethernet|fa|f)0\/(\d+)$/);
  if (faMatch) {
    const n = Number(faMatch[1]);
    if (n >= 1 && n <= 24) return `Fa0/${n}`;
  }
  const giMatch = clean.match(/^(?:gigabitethernet|gi|g)0\/(\d+)$/);
  if (giMatch) {
    const n = Number(giMatch[1]);
    if (n >= 1 && n <= 2) return `Gi0/${n}`;
  }
  return null;
}

function parseInterfaceSelection(rawArg: string): string[] {
  const trimmed = rawArg.trim().toLowerCase();
  // interface range fa0/1-4 or fa0/1 - 4
  const rangeMatch = trimmed.match(/^(?:range\s+)?(?:fastethernet|fa|f)0\/(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const start = Math.max(1, Math.min(24, Number(rangeMatch[1])));
    const end = Math.max(1, Math.min(24, Number(rangeMatch[2])));
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    const ids: string[] = [];
    for (let i = lo; i <= hi; i += 1) {
      ids.push(`Fa0/${i}`);
    }
    return ids;
  }
  const single = normalizePortSpec(trimmed);
  return single ? [single] : [];
}

function isValidIpv4(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

function formatShowIpIntBrief(config: CiscoSwitchConfig, labNetworkOnline: boolean): string[] {
  const lines = [
    'Interface              IP-Address      OK? Method Status                Protocol',
  ];
  for (const port of config.ports) {
    const effectiveUp = port.id === 'Gi0/1' ? port.adminUp && labNetworkOnline : port.adminUp;
    const status = effectiveUp ? 'up' : 'administratively down';
    const proto = effectiveUp && port.connectedDevice ? 'up' : 'down';
    const ip = port.ipAddress ?? 'unassigned';
    const ifacePad = port.id.padEnd(22, ' ');
    const ipPad = ip.padEnd(15, ' ');
    const statusPad = status.padEnd(21, ' ');
    lines.push(`${ifacePad} ${ipPad} YES manual ${statusPad} ${proto}`);
  }
  lines.push(
    `${'Vlan99'.padEnd(22, ' ')} ${config.managementIp.padEnd(15, ' ')} YES manual ${'up'.padEnd(21, ' ')} up`
  );
  return lines;
}

function formatShowVlanBrief(config: CiscoSwitchConfig): string[] {
  const lines = [
    'VLAN Name                             Status    Ports',
    '---- -------------------------------- --------- -------------------------------',
  ];
  for (const v of config.vlans) {
    const memberPorts = config.ports
      .filter((p) => p.mode === 'access' && p.vlanId === v.id)
      .map((p) => p.id)
      .join(', ');
    lines.push(
      `${String(v.id).padEnd(4, ' ')} ${v.name.padEnd(32, ' ')} ${v.status.padEnd(9, ' ')} ${memberPorts || '-'}`
    );
  }
  return lines;
}

function formatShowRunningConfig(config: CiscoSwitchConfig): string[] {
  const lines = [
    'Building configuration...',
    '',
    'Current configuration : 1842 bytes',
    '!',
    'version 15.2',
    `hostname ${config.hostname}`,
    '!',
  ];
  for (const v of config.vlans) {
    if (v.id === 1) continue;
    lines.push(`vlan ${v.id}`);
    lines.push(` name ${v.name}`);
  }
  lines.push('!');
  for (const p of config.ports) {
    lines.push(`interface ${p.id}`);
    if (p.description) lines.push(` description ${p.description}`);
    if (p.mode === 'trunk') {
      lines.push(' switchport mode trunk');
    } else {
      lines.push(` switchport access vlan ${p.vlanId}`);
      lines.push(' switchport mode access');
    }
    if (p.ipAddress && p.subnetMask) {
      lines.push(` ip address ${p.ipAddress} ${p.subnetMask}`);
    }
    if (!p.adminUp) lines.push(' shutdown');
    lines.push('!');
  }
  lines.push('interface Vlan99');
  lines.push(` ip address ${config.managementIp} ${config.managementMask}`);
  lines.push('!');
  lines.push(`ip default-gateway ${config.defaultGateway}`);
  lines.push('end');
  return lines;
}

function formatShowMacTable(config: CiscoSwitchConfig, labNetworkOnline: boolean): string[] {
  const lines = [
    '          Mac Address Table',
    '-------------------------------------------',
    'Vlan    Mac Address       Type        Ports',
    '----    -----------       --------    -----',
  ];
  for (const p of config.ports) {
    const active = p.id === 'Gi0/1' ? p.adminUp && labNetworkOnline : p.adminUp;
    if (!active || !p.connectedDevice) continue;
    lines.push(
      `${String(p.vlanId).padEnd(7, ' ')} ${p.macAddress.padEnd(17, ' ')} DYNAMIC     ${p.id} (${p.connectedDevice})`
    );
  }
  return lines;
}

function runSimulatedPing(
  target: string,
  config: CiscoSwitchConfig,
  labNetworkOnline: boolean
): string[] {
  const cleanTarget = target.trim();
  if (!cleanTarget) {
    return ['% Incomplete command. Contoh: ping 8.8.8.8 atau ping 10.10.42.1 atau ping pc-01'];
  }
  const gi1 = config.ports.find((p) => p.id === 'Gi0/1');
  const wanOnline = Boolean(gi1?.adminUp) && labNetworkOnline;

  // Check if pinging a specific workstation PC-01..PC-16
  const pcMatch = cleanTarget.toUpperCase().match(/^PC-?(\d{1,2})$/);
  let reachable = false;
  let resolvedLabel = cleanTarget;
  if (pcMatch) {
    const num = Number(pcMatch[1]);
    if (num >= 1 && num <= 16) {
      const port = config.ports.find((p) => p.id === `Fa0/${num}`);
      resolvedLabel = `10.10.42.${100 + num} (PC-${String(num).padStart(2, '0')})`;
      reachable = Boolean(port?.adminUp);
    }
  } else if (cleanTarget === '10.10.42.1' || cleanTarget.toUpperCase() === 'LAB-SRV-01') {
    const srvPort = config.ports.find((p) => p.id === 'Fa0/17');
    resolvedLabel = '10.10.42.1 (LAB-SRV-01)';
    reachable = Boolean(srvPort?.adminUp);
  } else if (cleanTarget === '10.10.42.2' || cleanTarget === config.managementIp) {
    resolvedLabel = `${config.managementIp} (${config.hostname} MGMT)`;
    reachable = true;
  } else if (cleanTarget === config.defaultGateway || cleanTarget === '10.10.42.254') {
    resolvedLabel = `${config.defaultGateway} (Gateway Gi0/1)`;
    reachable = wanOnline;
  } else {
    // External IP / DNS (e.g. 8.8.8.8, 1.1.1.1, unikom.ac.id)
    reachable = wanOnline;
  }

  if (reachable) {
    return [
      `Type escape sequence to abort.`,
      `Sending 5, 100-byte ICMP Echos to ${resolvedLabel}, timeout is 2 seconds:`,
      `!!!!!`,
      `Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms`,
    ];
  }
  return [
    `Type escape sequence to abort.`,
    `Sending 5, 100-byte ICMP Echos to ${resolvedLabel}, timeout is 2 seconds:`,
    `.....`,
    `Success rate is 0 percent (0/5) - Request timed out (cek status port / uplink Gi0/1)`,
  ];
}

export function executeCiscoIosCommand(
  rawInput: string,
  config: CiscoSwitchConfig,
  session: CiscoCliSessionState,
  labNetworkOnline: boolean
): CiscoCliCommandResult {
  const trimmed = rawInput.trim();
  const nextConfig: CiscoSwitchConfig = {
    ...config,
    vlans: config.vlans.map((v) => ({ ...v })),
    ports: config.ports.map((p) => ({ ...p })),
  };
  const nextSession: CiscoCliSessionState = {
    ...session,
    selectedPorts: [...session.selectedPorts],
  };

  if (!trimmed) {
    return { outputLines: [], nextConfig, nextSession };
  }

  const lower = trimmed.toLowerCase();
  const tokens = trimmed.split(/\s+/);
  const cmd = tokens[0].toLowerCase();

  // Clear terminal
  if (cmd === 'clear' || cmd === 'cls') {
    return { outputLines: [], nextConfig, nextSession, clearScreen: true };
  }

  // Help / ?
  if (cmd === '?' || cmd === 'help') {
    const common = [
      'Perintah Cisco IOS tersedia pada mode ini:',
      ...(session.mode === 'USER_EXEC'
        ? [
            '  enable (en)                 Masuk ke Privileged EXEC (#)',
            '  show ip interface brief     Lihat status 24 port & uplink',
            '  show vlan brief             Lihat daftar VLAN & anggota port',
            '  show version                Info perangkat Cisco Catalyst 2960-X',
            '  ping <ip|pc-01|8.8.8.8>     Uji konektivitas ICMP',
          ]
        : []),
      ...(session.mode === 'PRIV_EXEC'
        ? [
            '  configure terminal (conf t) Masuk ke Global Configuration',
            '  show running-config (sh run)Tampilkan konfigurasi aktif',
            '  show ip interface brief     Lihat status seluruh port switch',
            '  show vlan brief             Lihat tabel VLAN',
            '  show mac address-table      Lihat tabel MAC PC-01..PC-16',
            '  ping <ip|pc-01|8.8.8.8>     Uji konektivitas ICMP',
            '  write memory (wr)           Simpan konfigurasi ke NVRAM',
            '  reload                      Reset switch ke default Lab UNIKOM',
            '  disable                     Kembali ke User EXEC (>)',
          ]
        : []),
      ...(session.mode === 'GLOBAL_CONFIG'
        ? [
            '  hostname <nama>             Ubah hostname switch',
            '  interface <fa0/1|gi0/1>     Konfigurasi port tertentu',
            '  interface range fa0/1-4     Konfigurasi beberapa port sekaligus',
            '  vlan <id>                   Buat / edit VLAN (mis. vlan 40)',
            '  do <show/ping>              Jalankan perintah EXEC langsung',
            '  exit / end                  Keluar dari mode konfigurasi',
          ]
        : []),
      ...(session.mode === 'IF_CONFIG'
        ? [
            '  shutdown / no shutdown      Matikan / nyalakan port (efek LED 3D!)',
            '  switchport mode access|trunkAtur mode port',
            '  switchport access vlan <id> Pindahkan port ke VLAN tertentu',
            '  description <teks>          Beri label deskripsi port',
            '  ip address <ip> <mask>      Atur IP (khusus uplink Gi0/1)',
            '  exit / end                  Kembali ke Global Config / EXEC',
          ]
        : []),
      ...(session.mode === 'VLAN_CONFIG'
        ? [
            '  name <NAMA_VLAN>            Ubah nama VLAN aktif',
            '  exit / end                  Kembali ke Global Config / EXEC',
          ]
        : []),
    ];
    return { outputLines: common, nextConfig, nextSession };
  }

  // Support `do <exec command>` from any config mode
  if (
    cmd === 'do' &&
    (session.mode === 'GLOBAL_CONFIG' ||
      session.mode === 'IF_CONFIG' ||
      session.mode === 'VLAN_CONFIG')
  ) {
    const inner = trimmed.slice(2).trim();
    const innerResult = executeCiscoIosCommand(
      inner,
      nextConfig,
      { mode: 'PRIV_EXEC', selectedPorts: [], selectedVlanId: null },
      labNetworkOnline
    );
    return {
      ...innerResult,
      nextSession,
    };
  }

  // Mode navigation: end / exit / disable / enable
  if (cmd === 'end') {
    if (session.mode !== 'USER_EXEC') {
      nextSession.mode = 'PRIV_EXEC';
      nextSession.selectedPorts = [];
      nextSession.selectedVlanId = null;
      return {
        outputLines: ['%SYS-5-CONFIG_I: Configured from console by console'],
        nextConfig,
        nextSession,
      };
    }
    return { outputLines: [], nextConfig, nextSession };
  }

  if (cmd === 'exit') {
    if (session.mode === 'IF_CONFIG' || session.mode === 'VLAN_CONFIG') {
      nextSession.mode = 'GLOBAL_CONFIG';
      nextSession.selectedPorts = [];
      nextSession.selectedVlanId = null;
    } else if (session.mode === 'GLOBAL_CONFIG') {
      nextSession.mode = 'PRIV_EXEC';
      return {
        outputLines: ['%SYS-5-CONFIG_I: Configured from console by console'],
        nextConfig,
        nextSession,
      };
    } else if (session.mode === 'PRIV_EXEC') {
      nextSession.mode = 'USER_EXEC';
    }
    return { outputLines: [], nextConfig, nextSession };
  }

  if (cmd === 'enable' || cmd === 'en') {
    if (session.mode === 'USER_EXEC') {
      nextSession.mode = 'PRIV_EXEC';
      return { outputLines: [], nextConfig, nextSession };
    }
    return { outputLines: ['Sudah berada di Privileged mode.'], nextConfig, nextSession };
  }

  if (cmd === 'disable') {
    if (session.mode === 'PRIV_EXEC') {
      nextSession.mode = 'USER_EXEC';
      return { outputLines: [], nextConfig, nextSession };
    }
  }

  // Show commands & Ping (available in USER_EXEC and PRIV_EXEC)
  if (session.mode === 'USER_EXEC' || session.mode === 'PRIV_EXEC') {
    if (cmd === 'ping') {
      return {
        outputLines: runSimulatedPing(tokens.slice(1).join(' '), nextConfig, labNetworkOnline),
        nextConfig,
        nextSession,
      };
    }

    if (cmd === 'show' || cmd === 'sh') {
      const rest = tokens.slice(1).join(' ').toLowerCase();
      if (rest.startsWith('ip int') || rest.startsWith('int status')) {
        return {
          outputLines: formatShowIpIntBrief(nextConfig, labNetworkOnline),
          nextConfig,
          nextSession,
        };
      }
      if (rest.startsWith('vlan')) {
        return {
          outputLines: formatShowVlanBrief(nextConfig),
          nextConfig,
          nextSession,
        };
      }
      if (rest.startsWith('mac')) {
        return {
          outputLines: formatShowMacTable(nextConfig, labNetworkOnline),
          nextConfig,
          nextSession,
        };
      }
      if (rest.startsWith('ver')) {
        return {
          outputLines: [
            'Cisco IOS Software, C2960X Software (C2960X-UNIVERSALK9-M), Version 15.2(7)E8',
            'UNIKOM Lab Hardware Komputer · Rack-01 Core Distribution Switch',
            `Hostname: ${nextConfig.hostname} | Management IP: ${nextConfig.managementIp}`,
            '24 FastEthernet/IEEE 802.3 interfaces + 2 GigabitEthernet SFP+ Uplinks',
            `Uplink Gi0/1 Status: ${labNetworkOnline && nextConfig.ports.find((p) => p.id === 'Gi0/1')?.adminUp ? 'ONLINE' : 'OFFLINE'}`,
          ],
          nextConfig,
          nextSession,
        };
      }
      if (rest.startsWith('run')) {
        if (session.mode !== 'PRIV_EXEC') {
          return {
            outputLines: ['% Ketik "enable" terlebih dahulu untuk melihat running-config.'],
            nextConfig,
            nextSession,
          };
        }
        return {
          outputLines: formatShowRunningConfig(nextConfig),
          nextConfig,
          nextSession,
        };
      }
      return {
        outputLines: [
          '% Invalid show command. Coba: sh ip int br | sh vlan br | sh run | sh mac | sh ver',
        ],
        nextConfig,
        nextSession,
      };
    }

    if (session.mode === 'PRIV_EXEC') {
      if (
        lower === 'configure terminal' ||
        lower === 'conf t' ||
        lower === 'config t' ||
        lower === 'configure'
      ) {
        nextSession.mode = 'GLOBAL_CONFIG';
        return {
          outputLines: ['Enter configuration commands, one per line.  End with CNTL/Z or "end".'],
          nextConfig,
          nextSession,
        };
      }
      if (
        lower === 'wr' ||
        lower === 'write' ||
        lower === 'write memory' ||
        lower.startsWith('copy run')
      ) {
        nextConfig.savedAt = Date.now();
        return {
          outputLines: ['Building configuration...', '[OK] Konfigurasi tersimpan ke startup-config (NVRAM).'],
          nextConfig,
          nextSession,
        };
      }
      if (cmd === 'reload') {
        const fresh = createDefaultCiscoSwitchConfig();
        return {
          outputLines: [
            'System configuration reloaded to UNIKOM Lab factory defaults.',
            '%LINK-3-UPDOWN: All core lab interfaces restored.',
          ],
          nextConfig: fresh,
          nextSession: { mode: 'PRIV_EXEC', selectedPorts: [], selectedVlanId: null },
          nextLabNetworkOnline: true,
        };
      }
    }
  }

  // Global Configuration commands
  if (session.mode === 'GLOBAL_CONFIG') {
    if (cmd === 'hostname' && tokens[1]) {
      const cleanHost = tokens[1].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
      if (cleanHost) {
        nextConfig.hostname = cleanHost;
        return { outputLines: [], nextConfig, nextSession };
      }
    }

    if (cmd === 'interface' || cmd === 'int') {
      const arg = tokens.slice(1).join(' ');
      const selected = parseInterfaceSelection(arg);
      if (selected.length === 0) {
        return {
          outputLines: [
            '% Invalid interface. Contoh: int fa0/1 | int range fa0/1-4 | int gi0/1',
          ],
          nextConfig,
          nextSession,
        };
      }
      nextSession.mode = 'IF_CONFIG';
      nextSession.selectedPorts = selected;
      return { outputLines: [], nextConfig, nextSession };
    }

    if (cmd === 'vlan' && tokens[1]) {
      const id = Math.floor(Number(tokens[1]));
      if (Number.isFinite(id) && id >= 2 && id <= 4094) {
        if (!nextConfig.vlans.some((v) => v.id === id)) {
          nextConfig.vlans.push({ id, name: `VLAN${String(id).padStart(4, '0')}`, status: 'active' });
          nextConfig.vlans.sort((a, b) => a.id - b.id);
        }
        nextSession.mode = 'VLAN_CONFIG';
        nextSession.selectedVlanId = id;
        return { outputLines: [], nextConfig, nextSession };
      }
      return {
        outputLines: ['% VLAN ID harus antara 2 sampai 4094.'],
        nextConfig,
        nextSession,
      };
    }

    if (lower.startsWith('ip default-gateway ') && tokens[2] && isValidIpv4(tokens[2])) {
      nextConfig.defaultGateway = tokens[2];
      return { outputLines: [], nextConfig, nextSession };
    }
  }

  // VLAN Configuration commands
  if (session.mode === 'VLAN_CONFIG' && session.selectedVlanId !== null) {
    if (cmd === 'name' && tokens[1]) {
      const cleanName = tokens[1].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
      const targetVlan = nextConfig.vlans.find((v) => v.id === session.selectedVlanId);
      if (targetVlan && cleanName) {
        targetVlan.name = cleanName;
        return { outputLines: [], nextConfig, nextSession };
      }
    }
  }

  // Interface Configuration commands
  if (session.mode === 'IF_CONFIG' && session.selectedPorts.length > 0) {
    const targets = nextConfig.ports.filter((p) => session.selectedPorts.includes(p.id));

    if (cmd === 'shutdown' || cmd === 'shut') {
      const out: string[] = [];
      let nextNet: boolean | undefined;
      for (const p of targets) {
        p.adminUp = false;
        out.push(`%LINK-5-CHANGED: Interface ${p.id}, changed state to administratively down`);
        if (p.id === 'Gi0/1') nextNet = false;
      }
      return { outputLines: out, nextConfig, nextSession, nextLabNetworkOnline: nextNet };
    }

    if (lower === 'no shutdown' || lower === 'no shut') {
      const out: string[] = [];
      let nextNet: boolean | undefined;
      for (const p of targets) {
        p.adminUp = true;
        out.push(`%LINK-3-UPDOWN: Interface ${p.id}, changed state to up`);
        if (p.id === 'Gi0/1') nextNet = true;
      }
      return { outputLines: out, nextConfig, nextSession, nextLabNetworkOnline: nextNet };
    }

    if (cmd === 'description' || cmd === 'desc') {
      const text = tokens.slice(1).join(' ').slice(0, 32);
      for (const p of targets) {
        p.description = text;
      }
      return { outputLines: [], nextConfig, nextSession };
    }

    if (lower.startsWith('switchport mode ') || lower.startsWith('sw mode ')) {
      const m = tokens[tokens.length - 1]?.toLowerCase();
      if (m === 'access' || m === 'trunk') {
        for (const p of targets) {
          p.mode = m;
        }
        return { outputLines: [], nextConfig, nextSession };
      }
    }

    if (lower.startsWith('switchport access vlan ') || lower.startsWith('sw ac vlan ')) {
      const vid = Math.floor(Number(tokens[tokens.length - 1]));
      if (Number.isFinite(vid) && vid >= 1 && vid <= 4094) {
        const out: string[] = [];
        if (!nextConfig.vlans.some((v) => v.id === vid)) {
          nextConfig.vlans.push({
            id: vid,
            name: `VLAN${String(vid).padStart(4, '0')}`,
            status: 'active',
          });
          nextConfig.vlans.sort((a, b) => a.id - b.id);
          out.push(`% Access VLAN does not exist. Creating vlan ${vid}`);
        }
        for (const p of targets) {
          p.mode = 'access';
          p.vlanId = vid;
        }
        return { outputLines: out, nextConfig, nextSession };
      }
    }

    if (lower.startsWith('ip address ') && tokens[2] && tokens[3]) {
      if (isValidIpv4(tokens[2]) && isValidIpv4(tokens[3])) {
        for (const p of targets) {
          p.ipAddress = tokens[2];
          p.subnetMask = tokens[3];
        }
        return { outputLines: [], nextConfig, nextSession };
      }
      return {
        outputLines: ['% Bad IP address or subnet mask. Contoh: ip address 10.10.42.254 255.255.255.0'],
        nextConfig,
        nextSession,
      };
    }

    // Allow switching directly to another interface from config-if (just like real Cisco IOS!)
    if (cmd === 'interface' || cmd === 'int') {
      const selected = parseInterfaceSelection(tokens.slice(1).join(' '));
      if (selected.length > 0) {
        nextSession.selectedPorts = selected;
        return { outputLines: [], nextConfig, nextSession };
      }
    }
  }

  return {
    outputLines: [
      `% Invalid input detected at '^' marker ("${trimmed}"). Ketik "?" untuk daftar perintah.`,
    ],
    nextConfig,
    nextSession,
  };
}
