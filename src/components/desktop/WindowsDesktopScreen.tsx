import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronUp,
  Cpu,
  FolderOpen,
  HardDrive,
  Info,
  LogOut,
  Power,
  RotateCw,
  Search,
  Settings,
  Shield,
  Sliders,
  Trash2,
  User,
  Usb,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLabStore, useSimulationStore, useWorkstationId } from '../../store';
import { getDesktopScreenSnapshot, setDesktopScreenSnapshot } from '../../store/desktopScreenSync';
import { WindowsLogo } from '../common/WindowsLogo';
import { DesktopWindow, type DesktopAppId, type WindowInstance } from './DesktopWindow';
import { DiskManagementApp } from './DiskManagementApp';
import { FileExplorerApp } from './FileExplorerApp';
import {
  ControlPanelApp,
  DeviceManagerApp,
  EdgeApp,
  MicrosoftStoreApp,
  RecycleBinApp,
  SettingsApp,
  SystemInfoApp,
  WindowsMailApp,
} from './SystemApps';
import { TaskManagerApp } from './TaskManagerApp';
import {
  Win10ActionCenterIcon,
  Win10CortanaIcon,
  Win10EdgeIcon,
  Win10EthernetIcon,
  Win10FileExplorerIcon,
  Win10HeroWallpaper,
  Win10MailIcon,
  Win10RecycleBinIcon,
  Win10StoreIcon,
  Win10TaskViewIcon,
  Win10WeatherSunIcon,
} from './Windows10Icons';

const APP_CATALOG: Array<{
  id: DesktopAppId;
  title: string;
  shortLabel: string;
  width: number;
  height: number;
}> = [
  { id: 'edge', title: 'Microsoft Edge', shortLabel: 'Microsoft Edge', width: 760, height: 470 },
  { id: 'explorer', title: 'File Explorer - This PC', shortLabel: 'File Explorer', width: 640, height: 420 },
  { id: 'store', title: 'Microsoft Store', shortLabel: 'Microsoft Store', width: 580, height: 400 },
  { id: 'mail', title: 'Mail', shortLabel: 'Mail', width: 540, height: 380 },
  { id: 'diskmgmt', title: 'Disk Management', shortLabel: 'Disk Management', width: 680, height: 430 },
  { id: 'taskmgr', title: 'Task Manager', shortLabel: 'Task Manager', width: 600, height: 430 },
  { id: 'msinfo', title: 'System Information', shortLabel: 'System Info', width: 580, height: 420 },
  { id: 'devmgmt', title: 'Device Manager', shortLabel: 'Device Manager', width: 520, height: 410 },
  { id: 'settings', title: 'Settings', shortLabel: 'Settings', width: 620, height: 420 },
  { id: 'control', title: 'Control Panel', shortLabel: 'Control Panel', width: 600, height: 400 },
  { id: 'recycle', title: 'Recycle Bin', shortLabel: 'Recycle Bin', width: 460, height: 320 },
];

type TaskbarFlyout =
  | null
  | 'WEATHER'
  | 'TRAY'
  | 'NETWORK'
  | 'VOLUME'
  | 'CALENDAR'
  | 'ACTION_CENTER'
  | 'TASK_VIEW';

function format12HourClock(hhMm: string): string {
  const [hStr, mStr] = hhMm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhMm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function formatShortUsDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [yyyy, mm, dd] = parts;
  return `${mm}/${dd}/${yyyy}`;
}

export function WindowsDesktopScreen() {
  const pcId = useWorkstationId();
  const initialSnap = useMemo(() => getDesktopScreenSnapshot(pcId), [pcId]);

  const bios = useSimulationStore((s) => s.bios);
  const oobe = useSimulationStore((s) => s.oobe);
  const disks = useSimulationStore((s) => s.disks);
  const mainPowerOn = useLabStore((s) => s.mainPowerOn);
  const labNetworkOnline = useLabStore((s) => s.labNetworkOnline);
  const shutdownWindows = useSimulationStore((s) => s.shutdownWindows);
  const restartFromWindows = useSimulationStore((s) => s.restartFromWindows);
  const signOutWindows = useSimulationStore((s) => s.signOutWindows);

  const [windows, setWindows] = useState<WindowInstance[]>(
    () => initialSnap?.windows.map((w) => ({ ...w })) ?? []
  );
  const topZRef = useRef(
    Math.max(20, ...(initialSnap?.windows.map((w) => w.zIndex) ?? [20]))
  );
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(() => initialSnap?.startMenuOpen ?? false);
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeFlyout, setActiveFlyout] = useState<TaskbarFlyout>(null);
  const [volumeLevel, setVolumeLevel] = useState(72);
  const [muted, setMuted] = useState(false);
  const [nightLight, setNightLight] = useState(() => initialSnap?.nightLight ?? false);
  const [focusAssist, setFocusAssist] = useState(false);
  const [selectedDesktopIcon, setSelectedDesktopIcon] = useState<DesktopAppId | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  // Live taskbar clock synced to BIOS time
  const [clockDisplay, setClockDisplay] = useState(
    () => initialSnap?.clockDisplay ?? bios.systemTime.slice(0, 5)
  );
  useEffect(() => {
    const parts = bios.systemTime.split(':').map(Number);
    let totalSec =
      parts.length === 3 && !parts.some(Number.isNaN)
        ? parts[0] * 3600 + parts[1] * 60 + parts[2]
        : 12 * 3600;
    const id = window.setInterval(() => {
      totalSec = (totalSec + 1) % 86400;
      const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
      const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
      setClockDisplay(`${hh}:${mm}`);
    }, 1000);
    return () => window.clearInterval(id);
  }, [bios.systemTime]);

  const networkUp = oobe.networkConnected && bios.onboardLan && labNetworkOnline && mainPowerOn;
  const usbAttached = Boolean(disks.find((d) => d.isRemovable && d.attached));

  const openApp = (appId: DesktopAppId) => {
    setStartMenuOpen(false);
    setPowerMenuOpen(false);
    setSearchFocused(false);
    setSearchQuery('');
    setActiveFlyout(null);
    setContextMenu(null);

    topZRef.current += 1;
    const nextZ = topZRef.current;
    setWindows((prev) => {
      const existing = prev.find((w) => w.id === appId);
      if (existing) {
        return prev.map((w) =>
          w.id === appId ? { ...w, minimized: false, zIndex: nextZ } : w
        );
      }
      const meta = APP_CATALOG.find((a) => a.id === appId)!;
      const offset = (prev.length % 5) * 26;
      return [
        ...prev,
        {
          id: appId,
          title: meta.title,
          zIndex: nextZ,
          minimized: false,
          maximized: false,
          x: 56 + offset,
          y: 26 + offset,
          width: meta.width,
          height: meta.height,
        },
      ];
    });
  };

  const focusWindow = (appId: DesktopAppId) => {
    setActiveFlyout(null);
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === appId ? { ...w, zIndex: nextZ, minimized: false } : w))
    );
  };

  const toggleFlyout = (flyout: Exclude<TaskbarFlyout, null>) => {
    setStartMenuOpen(false);
    setPowerMenuOpen(false);
    setSearchFocused(false);
    setContextMenu(null);
    setActiveFlyout((prev) => (prev === flyout ? null : flyout));
  };

  const activeWindowId = useMemo(() => {
    const visible = windows.filter((w) => !w.minimized);
    if (visible.length === 0) return null;
    return visible.reduce((a, b) => (a.zIndex > b.zIndex ? a : b)).id;
  }, [windows]);

  useEffect(() => {
    setDesktopScreenSnapshot(pcId, {
      windows,
      activeWindowId,
      startMenuOpen,
      nightLight,
      clockDisplay,
    });
  }, [activeWindowId, clockDisplay, nightLight, pcId, startMenuOpen, windows]);

  // Full keyboard shortcuts for Windows 10 Desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      const inInput =
        active instanceof HTMLElement &&
        (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');

      if (e.key === 'Escape' && !e.shiftKey) {
        if (contextMenu) {
          e.preventDefault();
          setContextMenu(null);
          return;
        }
        if (powerMenuOpen) {
          e.preventDefault();
          setPowerMenuOpen(false);
          return;
        }
        if (activeFlyout) {
          e.preventDefault();
          setActiveFlyout(null);
          return;
        }
        if (startMenuOpen) {
          e.preventDefault();
          setStartMenuOpen(false);
          return;
        }
        if (searchFocused) {
          e.preventDefault();
          setSearchFocused(false);
          setSearchQuery('');
          return;
        }
        if (activeWindowId) {
          e.preventDefault();
          setWindows((prev) => prev.filter((w) => w.id !== activeWindowId));
          return;
        }
      }

      if ((e.altKey && (e.key === 's' || e.key === 'S')) || e.key === 'F2') {
        e.preventDefault();
        setStartMenuOpen((v) => !v);
        setPowerMenuOpen(false);
        setSearchFocused(false);
        setActiveFlyout(null);
        return;
      }

      if (e.key === '/' && !inInput && !startMenuOpen) {
        e.preventDefault();
        setSearchFocused(true);
        setStartMenuOpen(false);
        setActiveFlyout(null);
        searchInputRef.current?.focus();
        return;
      }

      if (e.altKey && e.key === 'F4' && activeWindowId) {
        e.preventDefault();
        setWindows((prev) => prev.filter((w) => w.id !== activeWindowId));
        return;
      }

      if (e.altKey && e.key === 'Tab') {
        const visible = windows.filter((w) => !w.minimized);
        if (visible.length > 1) {
          e.preventDefault();
          const sorted = [...visible].sort((a, b) => b.zIndex - a.zIndex);
          focusWindow(sorted[1].id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFlyout, activeWindowId, contextMenu, powerMenuOpen, searchFocused, startMenuOpen, windows]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return APP_CATALOG;
    return APP_CATALOG.filter(
      (a) => a.title.toLowerCase().includes(q) || a.shortLabel.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const renderAppContent = (id: DesktopAppId) => {
    switch (id) {
      case 'explorer':
        return <FileExplorerApp />;
      case 'diskmgmt':
        return <DiskManagementApp />;
      case 'taskmgr':
        return <TaskManagerApp />;
      case 'msinfo':
        return <SystemInfoApp />;
      case 'devmgmt':
        return <DeviceManagerApp />;
      case 'settings':
        return <SettingsApp />;
      case 'control':
        return <ControlPanelApp onLaunchApp={openApp} />;
      case 'edge':
        return <EdgeApp />;
      case 'store':
        return <MicrosoftStoreApp />;
      case 'mail':
        return <WindowsMailApp />;
      case 'recycle':
        return <RecycleBinApp />;
    }
  };

  const formattedClock = format12HourClock(clockDisplay);
  const formattedDate = formatShortUsDate(bios.systemDate);

  return (
    <div
      className="w-full h-full win-ui relative overflow-hidden select-none"
      onClick={() => {
        setStartMenuOpen(false);
        setPowerMenuOpen(false);
        setSearchFocused(false);
        setActiveFlyout(null);
        setContextMenu(null);
        setSelectedDesktopIcon(null);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.min(rect.width - 190, Math.max(8, e.clientX - rect.left));
        const y = Math.min(rect.height - 210, Math.max(8, e.clientY - rect.top));
        setStartMenuOpen(false);
        setActiveFlyout(null);
        setContextMenu({ x, y });
      }}
      data-testid="windows-desktop-screen"
    >
      {/* Authentic Bright Light-Blue Windows 10 Hero Wallpaper */}
      <Win10HeroWallpaper />

      {/* Night Light tint if toggled */}
      {nightLight && (
        <div className="pointer-events-none absolute inset-0 bg-[#ff9329]/15 z-30" />
      )}

      {/* Fresh-Install Desktop Icons: Only Recycle Bin & Microsoft Edge */}
      <div className="relative z-10 p-2.5 flex flex-col gap-3 w-[88px]">
        <button
          type="button"
          onDoubleClick={() => openApp('recycle')}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedDesktopIcon('recycle');
            openApp('recycle');
          }}
          data-testid="desktop-icon-recycle"
          data-kbd-autofocus={
            !startMenuOpen && !searchFocused && !activeWindowId ? 'true' : undefined
          }
          className={`flex flex-col items-center gap-1 p-1.5 rounded-[2px] border text-white text-center cursor-pointer ${
            selectedDesktopIcon === 'recycle'
              ? 'bg-white/25 border-white/45'
              : 'border-transparent hover:bg-white/15 hover:border-white/25'
          }`}
        >
          <Win10RecycleBinIcon size={38} />
          <span className="text-[11.5px] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            Recycle Bin
          </span>
        </button>

        <button
          type="button"
          onDoubleClick={() => openApp('edge')}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedDesktopIcon('edge');
            openApp('edge');
          }}
          data-testid="desktop-icon-edge"
          className={`flex flex-col items-center gap-1 p-1.5 rounded-[2px] border text-white text-center cursor-pointer ${
            selectedDesktopIcon === 'edge'
              ? 'bg-white/25 border-white/45'
              : 'border-transparent hover:bg-white/15 hover:border-white/25'
          }`}
        >
          <Win10EdgeIcon size={38} showShortcutArrow />
          <span className="text-[11.5px] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            Microsoft Edge
          </span>
        </button>
      </div>

      {/* Desktop Right-Click Context Menu */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="absolute z-50 w-44 bg-[#f2f2f2] text-[#111111] border border-[#cccccc] shadow-xl py-1 text-[12px]"
        >
          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-[#dadada] cursor-pointer"
          >
            Refresh
          </button>
          <div className="my-1 border-t border-[#d8d8d8]" />
          <button
            type="button"
            onClick={() => openApp('settings')}
            className="w-full text-left px-3 py-1.5 hover:bg-[#dadada] cursor-pointer"
          >
            Display settings
          </button>
          <button
            type="button"
            onClick={() => openApp('control')}
            className="w-full text-left px-3 py-1.5 hover:bg-[#dadada] cursor-pointer"
          >
            Control Panel
          </button>
          <button
            type="button"
            onClick={() => openApp('explorer')}
            className="w-full text-left px-3 py-1.5 hover:bg-[#dadada] cursor-pointer"
          >
            Open File Explorer
          </button>
        </div>
      )}

      {/* Open Application Windows */}
      {windows.map((win) => (
        <DesktopWindow
          key={win.id}
          win={win}
          active={activeWindowId === win.id}
          onFocus={() => focusWindow(win.id)}
          onClose={() => setWindows((prev) => prev.filter((w) => w.id !== win.id))}
          onMinimize={() =>
            setWindows((prev) =>
              prev.map((w) => (w.id === win.id ? { ...w, minimized: true } : w))
            )
          }
          onToggleMaximize={() =>
            setWindows((prev) =>
              prev.map((w) => (w.id === win.id ? { ...w, maximized: !w.maximized } : w))
            )
          }
          onMove={(x, y) =>
            setWindows((prev) => prev.map((w) => (w.id === win.id ? { ...w, x, y } : w)))
          }
        >
          {renderAppContent(win.id)}
        </DesktopWindow>
      ))}

      {/* Task View Overlay */}
      {activeFlyout === 'TASK_VIEW' && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setActiveFlyout(null);
          }}
          className="absolute inset-0 bottom-10 z-30 bg-[#0b1526]/75 backdrop-blur-md p-6 flex flex-col gap-4"
        >
          <div className="text-white text-sm font-medium">Task View · Open Windows</div>
          {windows.length === 0 ? (
            <div className="text-white/75 text-xs">No open application windows.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-3xl">
              {windows.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => focusWindow(w.id)}
                  className="bg-[#1e293b]/90 hover:bg-[#2563eb]/40 border border-white/25 p-4 text-left text-white rounded cursor-pointer"
                >
                  <div className="text-xs font-semibold truncate">{w.title}</div>
                  <div className="text-[10.5px] text-white/70 mt-1">
                    {w.minimized ? 'Minimized' : 'Active'}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Windows 10 Start Menu */}
      {startMenuOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid="start-menu"
          data-kbd-modal="true"
          className="absolute bottom-10 left-0 z-40 w-[520px] max-w-[96vw] h-[420px] max-h-[calc(100%-48px)] bg-[#1f1f1f]/95 text-white border border-[#3a3a3a] shadow-2xl flex backdrop-blur-md"
        >
          {/* Left Icon Rail */}
          <div className="w-12 bg-[#161616] flex flex-col justify-end items-center py-2 gap-1 relative shrink-0">
            <button
              type="button"
              onClick={signOutWindows}
              title={`Sign out (${oobe.username || 'Admin'})`}
              className="w-10 h-10 flex items-center justify-center hover:bg-white/15 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openApp('settings')}
              title="Settings"
              className="w-10 h-10 flex items-center justify-center hover:bg-white/15 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setPowerMenuOpen((v) => !v)}
                title="Power"
                data-testid="start-power-btn"
                className="w-10 h-10 flex items-center justify-center hover:bg-white/15 cursor-pointer"
              >
                <Power className="w-4 h-4" />
              </button>

              {powerMenuOpen && (
                <div
                  className="absolute bottom-11 left-0 w-36 bg-[#262626] border border-[#444444] shadow-xl py-1 text-xs z-50"
                  data-kbd-modal="true"
                >
                  <button
                    type="button"
                    onClick={shutdownWindows}
                    data-testid="start-shutdown-btn"
                    data-kbd-autofocus="true"
                    className="w-full text-left px-3 py-2 hover:bg-[#3a3a3a] flex items-center gap-2 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" /> Shut down
                  </button>
                  <button
                    type="button"
                    onClick={restartFromWindows}
                    data-testid="start-restart-btn"
                    className="w-full text-left px-3 py-2 hover:bg-[#3a3a3a] flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> Restart
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Middle App List */}
          <div className="w-48 border-r border-[#333333] p-2 overflow-y-auto space-y-0.5 text-xs">
            <div className="px-2 py-1.5 text-[11px] text-[#a3a3a3] flex items-center gap-1.5 border-b border-[#333333] mb-1">
              <User className="w-3.5 h-3.5" />
              <span className="truncate font-medium text-white">{oobe.username || 'Admin'}</span>
            </div>
            {APP_CATALOG.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => openApp(app.id)}
                data-testid={`start-app-${app.id}`}
                data-kbd-autofocus={app.id === 'explorer' && !powerMenuOpen ? 'true' : undefined}
                className="w-full text-left px-2.5 py-1.5 hover:bg-white/15 truncate cursor-pointer"
              >
                {app.shortLabel}
              </button>
            ))}
          </div>

          {/* Right Live Tiles Grid */}
          <div className="flex-1 p-3 overflow-y-auto">
            <div className="text-[11px] text-[#bbbbbb] mb-2">Productivity &amp; System</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => openApp('edge')}
                className="h-20 bg-[#0078d7] hover:bg-[#1a8ae3] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Win10EdgeIcon size={22} />
                <span>Microsoft Edge</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('explorer')}
                className="h-20 bg-[#005a9e] hover:bg-[#0b6db8] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <FolderOpen className="w-5 h-5" />
                <span>File Explorer</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('diskmgmt')}
                className="h-20 bg-[#0284c7] hover:bg-[#0369a1] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <HardDrive className="w-5 h-5" />
                <span>Disk Management</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('taskmgr')}
                className="h-20 bg-[#107c10] hover:bg-[#169616] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Activity className="w-5 h-5" />
                <span>Task Manager</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('msinfo')}
                className="h-20 bg-[#4b5563] hover:bg-[#5f6b7a] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Info className="w-5 h-5" />
                <span>System Info</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('devmgmt')}
                className="h-20 bg-[#374151] hover:bg-[#4b5563] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Cpu className="w-5 h-5" />
                <span>Device Manager</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('store')}
                className="h-20 bg-[#0063b1] hover:bg-[#0f74c4] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Win10StoreIcon size={20} />
                <span>Microsoft Store</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('control')}
                className="h-20 bg-[#1e40af] hover:bg-[#1d4ed8] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Sliders className="w-5 h-5" />
                <span>Control Panel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Results Popup */}
      {searchFocused && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-10 left-12 z-40 w-72 bg-[#1f1f1f] text-white border border-[#3a3a3a] shadow-2xl p-2 space-y-1 text-xs"
        >
          <div className="px-2 py-1 text-[11px] text-[#a3a3a3]">Best match</div>
          {filteredApps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => openApp(app.id)}
              className="w-full text-left px-2.5 py-1.5 hover:bg-[#0078d7] cursor-pointer"
            >
              {app.title}
            </button>
          ))}
          {filteredApps.length === 0 && (
            <div className="px-2.5 py-2 text-[#a3a3a3]">No matching apps found.</div>
          )}
        </div>
      )}

      {/* Taskbar Tray Flyouts */}
      {activeFlyout === 'WEATHER' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-11 right-48 z-40 w-64 bg-[#1f2937]/95 text-white border border-white/15 shadow-2xl p-4 rounded-sm text-xs space-y-2 backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm">Local Weather</span>
            <Win10WeatherSunIcon />
          </div>
          <div className="text-2xl font-light">30°C • Sunny</div>
          <div className="text-white/75 text-[11px]">Jakarta · {formattedDate}</div>
        </div>
      )}

      {activeFlyout === 'TRAY' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-11 right-36 z-40 bg-[#1f1f1f]/95 text-white border border-[#3a3a3a] shadow-2xl p-2.5 flex items-center gap-3 text-xs backdrop-blur-md"
        >
          <span title="Windows Security: No actions needed" className="p-1.5 hover:bg-white/10 rounded">
            <Shield className="w-4 h-4 text-[#4ade80]" />
          </span>
          <span title="Recycle Bin" onClick={() => openApp('recycle')} className="p-1.5 hover:bg-white/10 rounded cursor-pointer">
            <Trash2 className="w-4 h-4 text-[#93c5fd]" />
          </span>
          {usbAttached && (
            <span title="Safely Remove SanDisk USB" className="p-1.5 hover:bg-white/10 rounded">
              <Usb className="w-4 h-4 text-[#fbbf24]" />
            </span>
          )}
        </div>
      )}

      {activeFlyout === 'NETWORK' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-11 right-24 z-40 w-64 bg-[#1f1f1f]/95 text-white border border-[#3a3a3a] shadow-2xl p-3.5 text-xs space-y-2 backdrop-blur-md"
        >
          <div className="font-semibold text-sm">{oobe.networkName}</div>
          <div className={networkUp ? 'text-[#4ade80]' : 'text-[#f87171]'}>
            {networkUp ? 'Connected · Internet access' : 'Not connected'}
          </div>
          <button
            type="button"
            onClick={() => openApp('settings')}
            className="text-[#60a5fa] hover:underline text-[11px] cursor-pointer"
          >
            Network &amp; Internet settings
          </button>
        </div>
      )}

      {activeFlyout === 'VOLUME' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-11 right-16 z-40 w-64 bg-[#1f1f1f]/95 text-white border border-[#3a3a3a] shadow-2xl p-3.5 text-xs space-y-2 backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span>Speakers (Realtek High Definition Audio)</span>
            <span className="font-semibold">{muted ? 0 : volumeLevel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute speakers' : 'Mute speakers'}
              className="p-1 hover:bg-white/10 rounded cursor-pointer"
            >
              {muted || volumeLevel === 0 ? (
                <VolumeX className="w-4 h-4 text-[#f87171]" />
              ) : (
                <Volume2 className="w-4 h-4 text-white" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volumeLevel}
              onChange={(e) => {
                setMuted(false);
                setVolumeLevel(Number(e.target.value));
              }}
              className="w-full accent-[#0078d7]"
            />
          </div>
        </div>
      )}

      {activeFlyout === 'CALENDAR' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-11 right-2 z-40 w-64 bg-[#1f1f1f]/95 text-white border border-[#3a3a3a] shadow-2xl p-4 text-xs space-y-2 backdrop-blur-md"
        >
          <div className="text-2xl font-light">{formattedClock}</div>
          <div className="text-[#60a5fa]">{bios.systemDate}</div>
          <div className="pt-2 border-t border-white/10 text-[11px] text-white/75">
            CMOS System Clock synchronized.
          </div>
        </div>
      )}

      {activeFlyout === 'ACTION_CENTER' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-10 right-0 top-0 z-40 w-72 bg-[#1f1f1f]/95 text-white border-l border-[#3a3a3a] shadow-2xl p-4 flex flex-col justify-between text-xs backdrop-blur-md"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Action Center</span>
              <button
                type="button"
                onClick={() => setActiveFlyout(null)}
                className="text-white/60 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="text-white/60 py-8 text-center">No new notifications</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => openApp('settings')}
              className="p-2.5 bg-[#2d2d2d] hover:bg-[#3a3a3a] text-left cursor-pointer"
            >
              All settings
            </button>
            <button
              type="button"
              onClick={() => setNightLight((v) => !v)}
              className={`p-2.5 text-left cursor-pointer ${
                nightLight ? 'bg-[#0078d7]' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a]'
              }`}
            >
              Night light
            </button>
            <button
              type="button"
              onClick={() => setFocusAssist((v) => !v)}
              className={`p-2.5 text-left cursor-pointer ${
                focusAssist ? 'bg-[#0078d7]' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a]'
              }`}
            >
              Focus assist
            </button>
            <button
              type="button"
              onClick={() => openApp('edge')}
              className="p-2.5 bg-[#2d2d2d] hover:bg-[#3a3a3a] text-left cursor-pointer"
            >
              Microsoft Edge
            </button>
          </div>
        </div>
      )}

      {/* Authentic Windows 10 Taskbar */}
      <footer
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-0 inset-x-0 h-10 bg-[#0d1117]/95 text-white border-t border-white/10 z-40 flex items-center justify-between"
      >
        <div className="flex items-center h-full min-w-0">
          {/* Start Button */}
          <button
            type="button"
            onClick={() => {
              setStartMenuOpen((v) => !v);
              setSearchFocused(false);
              setActiveFlyout(null);
            }}
            aria-label="Start"
            data-testid="taskbar-start-btn"
            className={`w-11 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0 ${
              startMenuOpen ? 'bg-white/20' : ''
            }`}
          >
            <WindowsLogo size={16} color="#ffffff" />
          </button>

          {/* Search Box */}
          <div className="hidden sm:flex items-center bg-white text-black h-full w-56 px-2.5 gap-2 border-r border-black/20">
            <Search className="w-3.5 h-3.5 text-[#333333] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Type here to search"
              value={searchQuery}
              onFocus={() => {
                setSearchFocused(true);
                setStartMenuOpen(false);
                setActiveFlyout(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredApps.length > 0) {
                  e.preventDefault();
                  openApp(filteredApps[0].id);
                }
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="taskbar-search-input"
              className="w-full bg-transparent text-xs text-black placeholder:text-[#555555] focus:outline-none"
            />
          </div>

          {/* Cortana & Task View */}
          <button
            type="button"
            aria-label="Cortana"
            title="Talk to Cortana"
            onClick={() => {
              setSearchFocused(true);
              searchInputRef.current?.focus();
            }}
            className="w-9 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0"
          >
            <Win10CortanaIcon />
          </button>

          <button
            type="button"
            aria-label="Task View"
            title="Task View"
            data-testid="taskbar-taskview-btn"
            onClick={() => toggleFlyout('TASK_VIEW')}
            className={`w-9 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0 ${
              activeFlyout === 'TASK_VIEW' ? 'bg-white/20' : ''
            }`}
          >
            <Win10TaskViewIcon />
          </button>

          {/* Authentic Pinned Taskbar Icons (Edge, File Explorer, Microsoft Store, Mail) */}
          <div className="flex items-center h-full overflow-x-auto">
            {(
              [
                ['edge', 'Microsoft Edge', <Win10EdgeIcon key="e" size={20} />],
                ['explorer', 'File Explorer', <Win10FileExplorerIcon key="f" size={20} />],
                ['store', 'Microsoft Store', <Win10StoreIcon key="s" size={20} />],
                ['mail', 'Mail', <Win10MailIcon key="m" size={20} />],
              ] as const
            ).map(([id, label, iconNode]) => {
              const win = windows.find((w) => w.id === id);
              const isOpen = Boolean(win);
              const isFocused = activeWindowId === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  data-testid={`taskbar-app-${id}`}
                  onClick={() => openApp(id)}
                  className={`h-full w-11 flex items-center justify-center relative hover:bg-white/15 cursor-pointer shrink-0 ${
                    isFocused ? 'bg-white/20' : ''
                  }`}
                >
                  {iconNode}
                  {isOpen && (
                    <span
                      className={`absolute bottom-0 left-1 right-1 h-0.5 ${
                        isFocused ? 'bg-[#76b9ed]' : 'bg-white/60'
                      }`}
                    />
                  )}
                </button>
              );
            })}

            {/* Additional non-pinned open windows */}
            {windows
              .filter((w) => !['edge', 'explorer', 'store', 'mail'].includes(w.id))
              .map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => focusWindow(w.id)}
                  className={`h-full px-2.5 text-[11px] max-w-32 truncate relative hover:bg-white/15 cursor-pointer ${
                    activeWindowId === w.id ? 'bg-white/20' : ''
                  }`}
                >
                  {w.title}
                  <span className="absolute bottom-0 left-1 right-1 h-0.5 bg-[#76b9ed]" />
                </button>
              ))}
          </div>
        </div>

        {/* Right System Tray (Weather, Chevron, Ethernet, Volume, Clock/Date, Action Center, Show Desktop) */}
        <div className="flex items-center h-full text-[11px] shrink-0">
          <button
            type="button"
            data-testid="taskbar-weather-btn"
            onClick={() => toggleFlyout('WEATHER')}
            className="hidden md:flex items-center gap-1.5 h-full px-2.5 hover:bg-white/15 cursor-pointer"
          >
            <Win10WeatherSunIcon />
            <span className="text-[11px] text-white/90">30°C Sunny</span>
          </button>

          <button
            type="button"
            aria-label="Show hidden icons"
            data-testid="taskbar-tray-btn"
            onClick={() => toggleFlyout('TRAY')}
            className="w-6 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5 text-white/90" />
          </button>

          <button
            type="button"
            aria-label="Network status"
            title={networkUp ? oobe.networkName : 'Not connected'}
            data-testid="taskbar-network-btn"
            onClick={() => toggleFlyout('NETWORK')}
            className="w-7 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
          >
            <Win10EthernetIcon connected={networkUp} />
          </button>

          <button
            type="button"
            aria-label="Volume"
            data-testid="taskbar-volume-btn"
            onClick={() => toggleFlyout('VOLUME')}
            className="w-7 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
          >
            {muted || volumeLevel === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-white/90" />
            )}
          </button>

          <button
            type="button"
            data-testid="taskbar-clock-btn"
            onClick={() => toggleFlyout('CALENDAR')}
            className="h-full px-2.5 text-center leading-tight hover:bg-white/15 cursor-pointer"
          >
            <div>{formattedClock}</div>
            <div className="text-[10px] text-white/85">{formattedDate}</div>
          </button>

          <button
            type="button"
            aria-label="Action Center"
            data-testid="taskbar-actioncenter-btn"
            onClick={() => toggleFlyout('ACTION_CENTER')}
            className="w-8 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
          >
            <Win10ActionCenterIcon />
          </button>

          {/* Classic Windows Show Desktop Sliver */}
          <button
            type="button"
            aria-label="Show desktop"
            title="Show desktop"
            onClick={() => setWindows((prev) => prev.map((w) => ({ ...w, minimized: true })))}
            className="w-1.5 h-full border-l border-white/25 hover:bg-white/25 cursor-pointer"
          />
        </div>
      </footer>
    </div>
  );
}
