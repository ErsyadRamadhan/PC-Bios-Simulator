import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  Disc,
  Globe,
  HardDrive,
  Monitor,
  Network,
  RotateCcw,
  Shield,
  Trash2,
  User,
  Usb,
} from 'lucide-react';
import { getCpuSpec } from '../../engine/hardware';
import { getVisibleDisks } from '../../engine/diskEngine';
import type { PrivacySettings } from '../../engine/types';
import { useSimulationStore, useWorkstationId } from '../../store';
import type { DesktopAppId } from './DesktopWindow';

export function SystemInfoApp() {
  const pcId = useWorkstationId();
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const installer = useSimulationStore((s) => s.installer);
  const oobe = useSimulationStore((s) => s.oobe);
  const cpu = getCpuSpec(hardware.cpuId);
  const threads = bios.hyperThreading ? cpu.threads : cpu.cores;
  const hostName = `DESKTOP-${pcId.replace('-', '')}`;

  const entries: Array<[string, string]> = [
    ['OS Name', `Microsoft ${installer.edition}`],
    ['Version', '10.0.19045 Build 19045'],
    ['System Name', hostName],
    ['System Type', 'x64-based PC'],
    ['Windows Activation', installer.isActivated ? 'Windows is activated' : 'Not activated'],
    ['System Manufacturer', 'Standard PC'],
    ['System Model', hardware.motherboard],
    ['BIOS Version/Date', `${hardware.biosVendor} ${hardware.biosVersion}, ${bios.systemDate}`],
    ['BIOS Mode', bios.bootMode === 'UEFI' ? 'UEFI' : 'Legacy'],
    [
      'Processor',
      `${cpu.name} @ ${cpu.clockGhz.toFixed(2)}GHz, ${cpu.cores} Core(s), ${threads} Logical Processor(s)`,
    ],
    ['Installed Physical Memory (RAM)', `${hardware.ramGb}.0 GB DDR3-${hardware.ramSpeedMhz}`],
    ['Primary Storage', 'MidasForce SSD 256 GB (SATA III)'],
    ['Display Adapter', hardware.gpu],
    ['Network Adapter', `${hardware.networkAdapter} (${bios.onboardLan ? 'Enabled' : 'Disabled in BIOS'})`],
    ['User Name', oobe.username || 'User'],
    ['Locale / Region', oobe.region],
  ];

  return (
    <div className="flex-1 overflow-y-auto win-scroll text-[12px]" data-testid="system-info-app">
      <div className="px-3 py-2 bg-[#f5f5f5] border-b border-[#dcdcdc] font-semibold text-[#003399]">
        System Summary
      </div>
      <table className="w-full text-left border-collapse">
        <thead className="bg-[#fafafa] border-b border-[#e0e0e0] text-[#555555]">
          <tr>
            <th className="py-1.5 px-3 font-normal w-56 border-r border-[#e5e5e5]">Item</th>
            <th className="py-1.5 px-3 font-normal">Value</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([k, v]) => (
            <tr key={k} className="border-b border-[#f0f0f0] hover:bg-[#e5f3ff]">
              <td className="py-1.5 px-3 font-medium text-[#222222] border-r border-[#f0f0f0]">
                {k}
              </td>
              <td className="py-1.5 px-3 text-[#111111]">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DeviceManagerApp() {
  const pcId = useWorkstationId();
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const cpu = getCpuSpec(hardware.cpuId);
  const visibleDisks = getVisibleDisks(disks, hardware, bios);
  const threads = bios.hyperThreading ? cpu.threads : cpu.cores;
  const hostName = `DESKTOP-${pcId.replace('-', '')}`;

  const categories = [
    {
      id: 'disks',
      label: 'Disk drives',
      icon: HardDrive,
      items: visibleDisks.map((d) => `${d.model} (${d.interfaceType})`),
    },
    {
      id: 'display',
      label: 'Display adapters',
      icon: Monitor,
      items: [hardware.gpu],
    },
    {
      id: 'dvd',
      label: 'DVD/CD-ROM drives',
      icon: Disc,
      items: hardware.opticalAttached ? [hardware.opticalDrive] : [],
    },
    {
      id: 'net',
      label: 'Network adapters',
      icon: Network,
      items: bios.onboardLan
        ? [hardware.networkAdapter]
        : ['[Onboard Realtek LAN Disabled in BIOS]'],
    },
    {
      id: 'cpu',
      label: 'Processors',
      icon: Cpu,
      items: Array.from(
        { length: threads },
        (_, i) => `${cpu.name} CPU @ ${cpu.clockGhz.toFixed(2)}GHz (Thread #${i})`
      ),
    },
    {
      id: 'usb',
      label: 'Universal Serial Bus controllers',
      icon: Usb,
      items: [
        'Intel(R) 6 Series/C200 Series Chipset USB Enhanced Host Controller',
        ...(disks.find((d) => d.isRemovable && d.attached)
          ? ['USB Mass Storage Device (SanDisk)']
          : []),
      ],
    },
  ];

  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    disks: true,
    display: true,
    net: true,
    cpu: true,
  });

  return (
    <div className="flex-1 overflow-y-auto win-scroll p-3 text-[12px] space-y-1" data-testid="device-manager-app">
      <div className="font-semibold text-[#111111] pb-1">
        {hostName} ({hardware.motherboard})
      </div>
      {categories.map((cat) => {
        const isOpen = Boolean(expanded[cat.id]);
        const Icon = cat.icon;
        return (
          <div key={cat.id} className="pl-2">
            <button
              type="button"
              onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !isOpen }))}
              className="flex items-center gap-1.5 py-0.5 hover:bg-[#e5f3ff] w-full text-left cursor-pointer"
            >
              {isOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#555555]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#555555]" />
              )}
              <Icon className="w-3.5 h-3.5 text-[#0078d7]" />
              <span>{cat.label}</span>
            </button>
            {isOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {cat.items.length === 0 ? (
                  <div className="text-[#888888] italic">No hardware attached</div>
                ) : (
                  cat.items.map((item, idx) => (
                    <div key={`${cat.id}-${idx}`} className="py-0.5 text-[#222222]">
                      {item}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SettingsApp() {
  const hardware = useSimulationStore((s) => s.hardware);
  const installer = useSimulationStore((s) => s.installer);
  const oobe = useSimulationStore((s) => s.oobe);
  const updatePrivacy = useSimulationStore((s) => s.updatePrivacy);
  const resetPcFactory = useSimulationStore((s) => s.resetPcFactory);
  const cpu = getCpuSpec(hardware.cpuId);

  const [section, setSection] = useState<'ABOUT' | 'PRIVACY' | 'ACCOUNTS' | 'RECOVERY'>('ABOUT');

  const privacyLabels: Array<{ key: keyof PrivacySettings; label: string }> = [
    { key: 'location', label: 'Location' },
    { key: 'findMyDevice', label: 'Find My Device' },
    { key: 'diagnosticData', label: 'Diagnostic Data' },
    { key: 'tailoredExperiences', label: 'Tailored Experiences' },
    { key: 'advertisingId', label: 'Advertising ID' },
    { key: 'speechRecognition', label: 'Speech Recognition' },
  ];

  return (
    <div className="flex-1 flex min-h-0 text-[12.5px]" data-testid="settings-app">
      <nav className="w-44 bg-[#f2f2f2] border-r border-[#e0e0e0] p-2 space-y-1 shrink-0">
        {(
          [
            ['ABOUT', 'System (About)', Monitor],
            ['PRIVACY', 'Privacy', Shield],
            ['ACCOUNTS', 'Accounts', User],
            ['RECOVERY', 'Recovery', RotateCcw],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`w-full text-left px-2.5 py-2 flex items-center gap-2 cursor-pointer ${
              section === id
                ? 'bg-white border-l-2 border-[#0078d7] font-semibold text-[#005a9e]'
                : 'hover:bg-[#e5e5e5] text-[#222222]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto win-scroll p-5 space-y-4">
        {section === 'ABOUT' && (
          <>
            <h2 className="text-xl font-light text-[#111111]">About</h2>
            <div className="space-y-1.5 text-[12px]">
              <div className="font-semibold text-[#005a9e]">Device specifications</div>
              <div>Motherboard: {hardware.motherboard}</div>
              <div>Processor: {cpu.name} @ {cpu.clockGhz.toFixed(2)} GHz</div>
              <div>Installed RAM: {hardware.ramGb}.0 GB DDR3</div>
              <div>Graphics: {hardware.gpu}</div>
              <div>System type: 64-bit operating system, x64-based processor</div>
            </div>
            <div className="space-y-1.5 text-[12px] pt-3 border-t border-[#e5e5e5]">
              <div className="font-semibold text-[#005a9e]">Windows specifications</div>
              <div>Edition: {installer.edition}</div>
              <div>Version: 22H2 (OS Build 19045.5011)</div>
              <div>
                Activation:{' '}
                {installer.isActivated
                  ? 'Windows is activated with a product key'
                  : 'Windows is not activated'}
              </div>
            </div>
          </>
        )}

        {section === 'PRIVACY' && (
          <>
            <h2 className="text-xl font-light text-[#111111]">Privacy Settings</h2>
            <p className="text-xs text-[#555555]">
              Persisted from Windows 10 OOBE. Changes save automatically.
            </p>
            <div className="space-y-2.5 max-w-md">
              {privacyLabels.map((item) => {
                const enabled = oobe.privacy[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between border-b border-[#eeeeee] pb-2"
                  >
                    <span>{item.label}</span>
                    <button
                      type="button"
                      onClick={() => updatePrivacy({ [item.key]: !enabled })}
                      className={`px-3 py-0.5 text-xs border cursor-pointer ${
                        enabled
                          ? 'bg-[#0078d7] text-white border-[#0078d7]'
                          : 'bg-[#f0f0f0] text-[#333333] border-[#adadad]'
                      }`}
                    >
                      {enabled ? 'On' : 'Off'}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {section === 'ACCOUNTS' && (
          <>
            <h2 className="text-xl font-light text-[#111111]">Your info</h2>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#0078d7] text-white flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="font-semibold text-sm">{oobe.username || 'Admin'}</div>
                <div className="text-xs text-[#555555]">
                  {oobe.accountType === 'MICROSOFT'
                    ? `Microsoft Account (${oobe.microsoftEmail})`
                    : 'Local Account • Administrator'}
                </div>
              </div>
            </div>
          </>
        )}

        {section === 'RECOVERY' && (
          <>
            <h2 className="text-xl font-light text-[#111111]">Recovery</h2>
            <div className="space-y-2 max-w-md">
              <div className="font-semibold">Reset this PC</div>
              <p className="text-xs text-[#555555]">
                Factory reset wipes all virtual disks, partitions, BIOS CMOS values, and Windows
                installation state back to powered-off clean state.
              </p>
              <button
                type="button"
                onClick={resetPcFactory}
                className="win-classic-btn win-classic-btn-primary mt-2"
              >
                Reset this PC (Factory Wipe)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ControlPanelApp({ onLaunchApp }: { onLaunchApp: (app: DesktopAppId) => void }) {
  const items: Array<{ title: string; desc: string; target: DesktopAppId }> = [
    {
      title: 'System and Security (System Information)',
      desc: 'Review installed Windows edition, CPU, RAM, and BIOS mode',
      target: 'msinfo',
    },
    {
      title: 'Hardware and Sound (Device Manager)',
      desc: 'View detected virtual processors, storage drives, GPU, and USB devices',
      target: 'devmgmt',
    },
    {
      title: 'Administrative Tools (Disk Management)',
      desc: 'Inspect GPT/MBR virtual disks, EFI/MSR/Primary/Recovery partitions',
      target: 'diskmgmt',
    },
    {
      title: 'Performance Monitor (Task Manager)',
      desc: 'Monitor simulated CPU cores/threads, RAM utilization, and processes',
      target: 'taskmgr',
    },
    {
      title: 'User Accounts & Privacy (Settings)',
      desc: 'Manage local or Microsoft account and OOBE privacy toggles',
      target: 'settings',
    },
    {
      title: 'File Explorer Options (This PC)',
      desc: 'Browse C: Windows, secondary data drives, DVD drive, and USB media',
      target: 'explorer',
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto win-scroll p-5 space-y-4 text-[12px]" data-testid="control-panel-app">
      <h2 className="text-lg font-normal text-[#003399]">Adjust your computer&apos;s settings</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onLaunchApp(item.target)}
            className="text-left p-3 border border-[#e5e5e5] hover:border-[#0078d7] hover:bg-[#f0f7ff] space-y-1 cursor-pointer"
          >
            <div className="font-semibold text-[#0066cc]">{item.title}</div>
            <div className="text-[11px] text-[#555555]">{item.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function EdgeApp() {
  const oobe = useSimulationStore((s) => s.oobe);
  const bios = useSimulationStore((s) => s.bios);
  const connected = oobe.networkConnected && bios.onboardLan;

  return (
    <div className="flex-1 flex flex-col min-h-0 text-[12px]" data-testid="edge-app">
      <div className="px-3 py-1.5 bg-[#f3f3f3] border-b border-[#dcdcdc] flex items-center gap-2">
        <Globe className="w-4 h-4 text-[#0078d7]" />
        <div className="flex-1 bg-white border border-[#cccccc] px-2.5 py-1 text-[#444444]">
          https://welcome.windows-simulator.local/
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#fafafa]">
        <Globe className="w-12 h-12 text-[#0078d7]" />
        <h2 className="text-xl font-light text-[#111111]">Microsoft Edge (Simulated)</h2>
        <p className="text-xs text-[#555555] max-w-md">
          {connected
            ? `Connected via ${oobe.networkName}. This is a safe, sandboxed Microsoft Edge placeholder inside the Windows 10 Installation Simulator.`
            : 'No internet connection detected. Enable Realtek Ethernet in BIOS or connect in OOBE Network settings.'}
        </p>
      </div>
    </div>
  );
}

export function RecycleBinApp() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-[#666666] gap-2 text-xs">
      <Trash2 className="w-10 h-10 text-[#999999]" />
      <div>Recycle Bin is empty.</div>
    </div>
  );
}
