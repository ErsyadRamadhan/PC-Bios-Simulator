import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Cpu,
  Disc,
  HardDrive,
  Lock,
  Monitor,
  Network,
  RotateCcw,
  RotateCw,
  Shield,
  Trash2,
  User,
  Usb,
} from 'lucide-react';
import { getCpuSpec } from '../../engine/hardware';
import { getVisibleDisks } from '../../engine/diskEngine';
import type { PrivacySettings } from '../../engine/types';
import { useLabStore, useSimulationStore, useWorkstationId } from '../../store';
import type { DesktopAppId } from './DesktopWindow';
import { Win10EdgeIcon, Win10MailIcon, Win10StoreIcon } from './Windows10Icons';

export const EDGE_REDIRECT_URL = 'https://www.instagram.com/ersyadramadhan';
export const EDGE_EMBED_URL = 'https://www.instagram.com/ersyadramadhan/embed/';

function resolveEdgeIframeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return EDGE_EMBED_URL;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const igMatch = normalized.match(/^https?:\/\/(?:www\.)?instagram\.com\/([^/?#]+)\/?$/i);
  if (igMatch) {
    return `https://www.instagram.com/${igMatch[1]}/embed/`;
  }
  return normalized;
}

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
                  <div className="text-[#595959] italic">No hardware attached</div>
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
  const mainPowerOn = useLabStore((s) => s.mainPowerOn);
  const labNetworkOnline = useLabStore((s) => s.labNetworkOnline);
  const connected = oobe.networkConnected && bios.onboardLan && labNetworkOnline && mainPowerOn;
  const [address, setAddress] = useState(EDGE_REDIRECT_URL);
  const [iframeUrl, setIframeUrl] = useState(EDGE_EMBED_URL);
  const [reloadKey, setReloadKey] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const reloadPage = () => {
    setIframeLoaded(false);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 text-[12px] bg-[#f7f7f7]" data-testid="edge-app">
      {/* Chromium Edge Tab Strip */}
      <div className="h-8 bg-[#dfe3e8] px-2 pt-1.5 flex items-end gap-1 border-b border-[#c8ccd2] shrink-0">
        <div className="bg-[#f7f7f7] border border-b-0 border-[#c8ccd2] rounded-t-md px-2.5 py-1 flex items-center gap-2 max-w-[240px] text-[11px] text-[#1f2937]">
          <Win10EdgeIcon size={13} />
          <span className="truncate font-medium">ersyadramadhan • Instagram</span>
        </div>
      </div>

      {/* Navigation & Address Bar */}
      <div className="px-2.5 py-1.5 bg-[#f7f7f7] border-b border-[#d4d4d4] flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1 text-[#6b7280]">
          <span className="p-1 opacity-50">
            <ArrowLeft className="w-3.5 h-3.5" />
          </span>
          <span className="p-1 opacity-50">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
          <button
            type="button"
            onClick={() => {
              if (connected) reloadPage();
            }}
            title="Reload"
            aria-label="Reload page"
            className="p-1 rounded hover:bg-[#e5e7eb] text-[#374151] cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (connected) {
              setIframeLoaded(false);
              setIframeUrl(resolveEdgeIframeUrl(address));
              setReloadKey((k) => k + 1);
            }
          }}
          className="flex-1 flex items-center gap-2 bg-white border border-[#c4c7cc] rounded-full px-3 py-1 focus-within:border-[#0078d7]"
        >
          <Lock className="w-3 h-3 text-[#16a34a] shrink-0" />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-label="Address bar"
            className="w-full bg-transparent text-[11.5px] text-[#1f2937] focus:outline-none"
          />
        </form>
      </div>

      {/* In-PC Live Browser Viewport */}
      {connected ? (
        <div className="relative flex-1 min-h-0 bg-white flex flex-col">
          {!iframeLoaded && (
            <div className="absolute inset-x-0 top-0 py-2 px-3 bg-[#eff6ff] border-b border-[#dbeafe] text-[11px] text-[#1e40af] z-10">
              Loading instagram.com/ersyadramadhan...
            </div>
          )}
          <iframe
            key={reloadKey}
            src={iframeUrl}
            title="Microsoft Edge - Instagram @ersyadramadhan"
            data-testid="edge-live-iframe"
            onLoad={() => setIframeLoaded(true)}
            className="w-full flex-1 border-0 bg-white"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media"
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#fafafa]">
          <Win10EdgeIcon size={48} />
          <h2 className="text-lg font-medium text-[#111111]">Hmmm… can&apos;t reach this page</h2>
          <p className="text-xs text-[#555555] max-w-md">
            {!labNetworkOnline
              ? 'Router Lab pada Rack Server 42U sedang Offline. Buka pintu rack server di pojok belakang kanan dan nyalakan switch router untuk memulihkan internet.'
              : `No internet connection detected. Enable Realtek Ethernet in BIOS or connect in OOBE Network settings to load ${EDGE_REDIRECT_URL}.`}
          </p>
        </div>
      )}
    </div>
  );
}

export function MicrosoftStoreApp() {
  return (
    <div className="flex-1 flex flex-col p-5 bg-[#f9fafb] space-y-4 text-[12px]" data-testid="store-app">
      <div className="flex items-center gap-3 pb-3 border-b border-[#e5e7eb]">
        <Win10StoreIcon size={28} />
        <div>
          <h2 className="text-[16px] font-semibold text-[#111827]">Microsoft Store</h2>
          <p className="text-[11px] text-[#6b7280]">Windows 10 Apps &amp; Utilities</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          { name: 'Windows Terminal', pub: 'Microsoft Corporation', cat: 'Developer Tools' },
          { name: 'PowerToys', pub: 'Microsoft Corporation', cat: 'Utilities' },
          { name: 'Sysinternals Suite', pub: 'Microsoft Corporation', cat: 'Diagnostics' },
          { name: 'HEIF Image Extensions', pub: 'Microsoft Corporation', cat: 'Media' },
        ].map((item) => (
          <div key={item.name} className="bg-white border border-[#e5e7eb] p-3 rounded space-y-1">
            <div className="font-semibold text-[#111827]">{item.name}</div>
            <div className="text-[11px] text-[#6b7280]">{item.pub}</div>
            <div className="text-[10.5px] text-[#0078d7]">Installed • {item.cat}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WindowsMailApp() {
  const oobe = useSimulationStore((s) => s.oobe);
  return (
    <div className="flex-1 flex flex-col p-5 bg-white space-y-3 text-[12px]" data-testid="mail-app">
      <div className="flex items-center gap-2.5 pb-3 border-b border-[#e5e7eb]">
        <Win10MailIcon size={26} />
        <div>
          <h2 className="text-[15px] font-semibold text-[#111827]">Mail · Inbox</h2>
          <p className="text-[11px] text-[#6b7280]">
            Account: {oobe.microsoftEmail || `${oobe.username || 'User'} (Local Profile)`}
          </p>
        </div>
      </div>
      <div className="border border-[#e5e7eb] rounded divide-y divide-[#f1f5f9]">
        <div className="p-3 bg-[#eff6ff]">
          <div className="font-semibold text-[#1e3a8a]">Welcome to Windows 10</div>
          <div className="text-[11px] text-[#475569] mt-0.5">
            Setup completed on MidasForce SSD 256 GB. Your workstation is ready.
          </div>
        </div>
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
