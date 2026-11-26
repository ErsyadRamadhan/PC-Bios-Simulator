import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  FolderOpen,
  Globe,
  HardDrive,
  Info,
  LogOut,
  Monitor,
  Power,
  RotateCw,
  Search,
  Settings,
  Sliders,
  Trash2,
  User,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useSimulationStore } from '../../store';
import { WindowsLogo } from '../common/WindowsLogo';
import { DesktopWindow, type DesktopAppId, type WindowInstance } from './DesktopWindow';
import { DiskManagementApp } from './DiskManagementApp';
import { FileExplorerApp } from './FileExplorerApp';
import {
  ControlPanelApp,
  DeviceManagerApp,
  EdgeApp,
  RecycleBinApp,
  SettingsApp,
  SystemInfoApp,
} from './SystemApps';
import { TaskManagerApp } from './TaskManagerApp';

const APP_CATALOG: Array<{
  id: DesktopAppId;
  title: string;
  shortLabel: string;
  width: number;
  height: number;
}> = [
  { id: 'explorer', title: 'File Explorer - This PC', shortLabel: 'File Explorer', width: 640, height: 420 },
  { id: 'diskmgmt', title: 'Disk Management', shortLabel: 'Disk Management', width: 680, height: 430 },
  { id: 'taskmgr', title: 'Task Manager', shortLabel: 'Task Manager', width: 600, height: 430 },
  { id: 'msinfo', title: 'System Information', shortLabel: 'System Info', width: 580, height: 420 },
  { id: 'devmgmt', title: 'Device Manager', shortLabel: 'Device Manager', width: 520, height: 410 },
  { id: 'settings', title: 'Settings', shortLabel: 'Settings', width: 620, height: 420 },
  { id: 'control', title: 'Control Panel', shortLabel: 'Control Panel', width: 600, height: 400 },
  { id: 'edge', title: 'Microsoft Edge', shortLabel: 'Microsoft Edge', width: 620, height: 410 },
  { id: 'recycle', title: 'Recycle Bin', shortLabel: 'Recycle Bin', width: 460, height: 320 },
];

export function WindowsDesktopScreen() {
  const bios = useSimulationStore((s) => s.bios);
  const oobe = useSimulationStore((s) => s.oobe);
  const installer = useSimulationStore((s) => s.installer);
  const shutdownWindows = useSimulationStore((s) => s.shutdownWindows);
  const restartFromWindows = useSimulationStore((s) => s.restartFromWindows);
  const signOutWindows = useSimulationStore((s) => s.signOutWindows);

  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const topZRef = useRef(20);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Live taskbar clock synced to BIOS time
  const [clockDisplay, setClockDisplay] = useState(() => bios.systemTime.slice(0, 5));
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

  const openApp = (appId: DesktopAppId) => {
    setStartMenuOpen(false);
    setPowerMenuOpen(false);
    setSearchFocused(false);
    setSearchQuery('');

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
          x: 42 + offset,
          y: 22 + offset,
          width: meta.width,
          height: meta.height,
        },
      ];
    });
  };

  const focusWindow = (appId: DesktopAppId) => {
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === appId ? { ...w, zIndex: nextZ, minimized: false } : w))
    );
  };

  const activeWindowId = useMemo(() => {
    const visible = windows.filter((w) => !w.minimized);
    if (visible.length === 0) return null;
    return visible.reduce((a, b) => (a.zIndex > b.zIndex ? a : b)).id;
  }, [windows]);

  // Full keyboard shortcuts for Windows 10 Desktop (Alt+S/F2 Start, / Search, Alt+F4 Close, Alt+Tab Switch, ESC)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      const inInput =
        active instanceof HTMLElement &&
        (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');

      if (e.key === 'Escape' && !e.shiftKey) {
        if (powerMenuOpen) {
          e.preventDefault();
          setPowerMenuOpen(false);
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
        return;
      }

      if (e.key === '/' && !inInput && !startMenuOpen) {
        e.preventDefault();
        setSearchFocused(true);
        setStartMenuOpen(false);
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
  }, [activeWindowId, powerMenuOpen, searchFocused, startMenuOpen, windows]);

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
      case 'recycle':
        return <RecycleBinApp />;
    }
  };

  const desktopIcons: Array<{
    id: DesktopAppId;
    label: string;
    icon: typeof Monitor;
    color: string;
  }> = [
    { id: 'explorer', label: 'This PC', icon: Monitor, color: '#60a5fa' },
    { id: 'recycle', label: 'Recycle Bin', icon: Trash2, color: '#d1d5db' },
    { id: 'edge', label: 'Microsoft Edge', icon: Globe, color: '#38bdf8' },
    { id: 'control', label: 'Control Panel', icon: Sliders, color: '#93c5fd' },
  ];

  const networkUp = oobe.networkConnected && bios.onboardLan;

  return (
    <div
      className="w-full h-full win-ui relative overflow-hidden select-none"
      onClick={() => {
        if (startMenuOpen) setStartMenuOpen(false);
        if (powerMenuOpen) setPowerMenuOpen(false);
        if (searchFocused) setSearchFocused(false);
      }}
      data-testid="windows-desktop-screen"
      style={{
        background:
          'radial-gradient(ellipse at 68% 46%, #1c78c8 0%, #0b417a 42%, #041933 78%, #020c1a 100%)',
      }}
    >
      {/* Authentic Windows 10 Hero Window Light-Beam Wallpaper SVG */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-50"
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="winHeroBeam" x1="0%" y1="0%" x2="100%" y2="55%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#0284c7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#020c1a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="730,175 1280,10 1280,350 730,360" fill="url(#winHeroBeam)" />
        <polygon points="730,375 1280,380 1280,715 730,550" fill="url(#winHeroBeam)" />
        <polygon points="745,195 925,152 925,342 745,347" fill="#7dd3fc" fillOpacity="0.22" />
        <polygon points="945,147 1150,96 1150,336 945,341" fill="#bae6fd" fillOpacity="0.28" />
        <polygon points="745,367 925,371 925,556 745,515" fill="#38bdf8" fillOpacity="0.18" />
        <polygon points="945,372 1150,377 1150,608 945,561" fill="#7dd3fc" fillOpacity="0.22" />
      </svg>

      {/* Desktop Icons Grid */}
      <div className="relative z-10 p-3 flex flex-col gap-3 w-28">
        {desktopIcons.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onDoubleClick={() => openApp(item.id)}
              onClick={(e) => {
                e.stopPropagation();
                openApp(item.id);
              }}
              data-testid={`desktop-icon-${item.id}`}
              data-kbd-autofocus={
                item.id === 'explorer' && !startMenuOpen && !searchFocused && !activeWindowId
                  ? 'true'
                  : undefined
              }
              className="flex flex-col items-center gap-1 p-1.5 rounded-sm hover:bg-white/15 focus:bg-white/20 text-white text-center cursor-pointer"
            >
              <Icon className="w-8 h-8 drop-shadow" style={{ color: item.color }} />
              <span className="text-[11px] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Subtle watermark if unactivated (authentic Windows 10 behavior!) */}
      {!installer.isActivated && (
        <div className="pointer-events-none absolute bottom-12 right-5 z-10 text-right text-white/45 text-xs leading-snug">
          <div className="text-sm">Activate Windows</div>
          <div>Go to Settings to activate {installer.edition}.</div>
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

      {/* Windows 10 Start Menu */}
      {startMenuOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid="start-menu"
          data-kbd-modal="true"
          className="absolute bottom-10 left-0 z-40 w-[500px] max-w-[96vw] h-[400px] max-h-[calc(100%-48px)] bg-[#1f1f1f]/95 text-white border border-[#3a3a3a] shadow-2xl flex backdrop-blur-md"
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
            <div className="text-[11px] text-[#bbbbbb] mb-2">System &amp; Tools</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => openApp('explorer')}
                className="h-20 bg-[#0078d7] hover:bg-[#1a8ae3] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <FolderOpen className="w-5 h-5" />
                <span>File Explorer</span>
              </button>
              <button
                type="button"
                onClick={() => openApp('diskmgmt')}
                className="h-20 bg-[#005a9e] hover:bg-[#0b6db8] p-2.5 flex flex-col justify-between text-left cursor-pointer"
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
                onClick={() => openApp('settings')}
                className="h-20 bg-[#0063b1] hover:bg-[#0f74c4] p-2.5 flex flex-col justify-between text-left cursor-pointer"
              >
                <Settings className="w-5 h-5" />
                <span>Settings</span>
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
            <div className="px-2.5 py-2 text-[#888888]">No matching apps found.</div>
          )}
        </div>
      )}

      {/* Windows 10 Taskbar */}
      <footer
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-0 inset-x-0 h-10 bg-[#101010]/95 text-white border-t border-[#2a2a2a] z-40 flex items-center justify-between"
      >
        <div className="flex items-center h-full min-w-0">
          {/* Start Button */}
          <button
            type="button"
            onClick={() => {
              setStartMenuOpen((v) => !v);
              setSearchFocused(false);
            }}
            aria-label="Start"
            data-testid="taskbar-start-btn"
            className={`w-12 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0 ${
              startMenuOpen ? 'bg-white/20' : ''
            }`}
          >
            <WindowsLogo size={16} color="#ffffff" />
          </button>

          {/* Search Box */}
          <div className="hidden sm:flex items-center bg-white text-black h-full w-56 px-2.5 gap-2 border-r border-[#2a2a2a]">
            <Search className="w-3.5 h-3.5 text-[#444444] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Type here to search (/)"
              value={searchQuery}
              onFocus={() => {
                setSearchFocused(true);
                setStartMenuOpen(false);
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

          {/* Pinned & Active Windows */}
          <div className="flex items-center h-full overflow-x-auto">
            {(
              [
                ['explorer', FolderOpen, 'File Explorer'],
                ['edge', Globe, 'Microsoft Edge'],
                ['diskmgmt', HardDrive, 'Disk Management'],
                ['taskmgr', Activity, 'Task Manager'],
              ] as const
            ).map(([id, Icon, label]) => {
              const win = windows.find((w) => w.id === id);
              const isOpen = Boolean(win);
              const isFocused = activeWindowId === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => openApp(id)}
                  className={`h-full px-3 flex items-center justify-center relative hover:bg-white/15 cursor-pointer ${
                    isFocused ? 'bg-white/20' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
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
              .filter((w) => !['explorer', 'edge', 'diskmgmt', 'taskmgr'].includes(w.id))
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

        {/* System Tray */}
        <div className="flex items-center gap-3 px-3 h-full text-[11px] shrink-0">
          <span title={networkUp ? oobe.networkName : 'Not connected'}>
            {networkUp ? (
              <Wifi className="w-3.5 h-3.5 text-white" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-[#f87171]" />
            )}
          </span>
          <Volume2 className="w-3.5 h-3.5 text-white/90" />
          <div className="text-right leading-tight">
            <div>{clockDisplay}</div>
            <div className="text-[10px] text-white/80">{bios.systemDate}</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
