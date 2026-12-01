import * as THREE from 'three';
import type { DesktopAppId, WindowInstance } from '../components/desktop/DesktopWindow';
import {
  buildDiskTableRows,
  formatSizeMB,
  getAdjacentUnallocatedRight,
  getInstalledWindowsDisk,
  validateInstallTarget,
} from '../engine/diskEngine';
import {
  WINDOWS_EDITIONS,
  buildBootMenuEntries,
  formatBiosDisplayDate,
  getCpuSpec,
  isDiskPhysicallyConnected,
} from '../engine/hardware';
import {
  clearBiosScreenSnapshot,
  getBiosScreenSnapshot,
  type BiosScreenSnapshot,
  type BiosViewTab,
} from '../store/biosScreenSync';
import {
  clearDesktopScreenSnapshot,
  getDesktopScreenSnapshot,
  type DesktopScreenSnapshot,
} from '../store/desktopScreenSync';
import {
  clearBootMenuUiSnapshot,
  clearSetupUiSnapshot,
  getBootMenuUiSnapshot,
  getSetupUiSnapshot,
  type SetupUiSnapshot,
} from '../store/screenUiSync';
import type { SimulationStoreState, WorkstationId } from '../store/workstationRegistry';

interface ScreenEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
  lastSignature: string;
}

const CANVAS_W = 1024;
const CANVAS_H = 576;
const VIRTUAL_W = 1280;
const VIRTUAL_H = 720;
const SCALE = CANVAS_W / VIRTUAL_W; // 0.8

const BIOS_TABS: readonly BiosViewTab[] = ['Main', 'Advanced', 'Power', 'Boot', 'Tools', 'Exit'];

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawTruncated(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
): void {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  ctx.fillText(`${clipped}…`, x, y);
}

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

function drawMnemonicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  underlineIndex: number,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'left'
): void {
  ctx.fillStyle = color;
  const totalW = ctx.measureText(text).width;
  const startX = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  ctx.fillText(text, startX, y);
  if (underlineIndex >= 0 && underlineIndex < text.length) {
    const prefixW = ctx.measureText(text.slice(0, underlineIndex)).width;
    const charW = Math.max(4, ctx.measureText(text[underlineIndex]).width);
    ctx.fillRect(startX + prefixW, y + 2, charW, 1.1);
  }
  ctx.textAlign = prevAlign;
}

function buildFallbackBiosSnapshot(snap: SimulationStoreState): BiosScreenSnapshot {
  const ssd = snap.disks.find((d) => d.key === 'disk-0');
  const ssdConnected = isDiskPhysicallyConnected(ssd, snap.hardware, snap.bios);

  return {
    activeTab: 'Main',
    submenu: null,
    sectionTitle: 'System Overview',
    selectedIndex: 0,
    rows: [
      { label: 'System Time', value: `[${snap.bios.systemTime}]` },
      { label: 'System Date', value: `[${formatBiosDisplayDate(snap.bios.systemDate)}]` },
      { label: 'Legacy Diskette A', value: `[${snap.bios.legacyDisketteA}]` },
      { label: '► Primary IDE Master', value: ': [Not Detected]', spacerBefore: true },
      { label: '► Primary IDE Slave', value: ': [Not Detected]' },
      {
        label: '► SATA 1',
        value: ssdConnected && ssd ? ': [MidasForce SSD 256]' : ': [Not Detected]',
      },
      { label: '► SATA 2', value: ': [Not Detected]' },
      { label: '► SATA 3', value: ': [Not Detected]' },
      { label: '► SATA 4', value: ': [Not Detected]' },
      { label: '► IDE Configuration', spacerBefore: true },
      { label: '► System Information', spacerBefore: true },
    ],
    helpTitle: 'System Time',
    helpText:
      'Use [ENTER], [TAB] or [SHIFT-TAB] to select a field.\n\nUse [+] or [-] to configure system Time.',
    shortcutActionLine: '+-     Change Field',
    statusMsg: '',
    rev: 0,
  };
}

export class MonitorTextureManager {
  private entries = new Map<WorkstationId, ScreenEntry>();

  getCanvas(pcId: WorkstationId): HTMLCanvasElement {
    this.getTexture(pcId);
    return this.entries.get(pcId)!.canvas;
  }

  getTexture(pcId: WorkstationId): THREE.CanvasTexture {
    let entry = this.entries.get(pcId);
    if (!entry) {
      const canvas = document.createElement('canvas');
      canvas.width = CANVAS_W;
      canvas.height = CANVAS_H;
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas.getContext('2d');
      } catch {
        ctx = null;
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      entry = { canvas, ctx, texture, lastSignature: '' };
      this.entries.set(pcId, entry);
      if (ctx) {
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        this.drawOff(ctx);
      }
      texture.needsUpdate = true;
    }
    return entry.texture;
  }

  syncWorkstation(pcId: WorkstationId, snap: SimulationStoreState): void {
    const tex = this.getTexture(pcId);
    const entry = this.entries.get(pcId)!;

    if (snap.state !== 'BIOS_SETUP') {
      clearBiosScreenSnapshot(pcId);
    }
    if (snap.state !== 'WINDOWS_DESKTOP') {
      clearDesktopScreenSnapshot(pcId);
    }
    if (snap.state !== 'BOOT_MENU') {
      clearBootMenuUiSnapshot(pcId);
    }
    if (
      snap.state !== 'WINDOWS_SETUP' &&
      snap.state !== 'ACTIVATION' &&
      snap.state !== 'EDITION_SELECTION' &&
      snap.state !== 'LICENSE' &&
      snap.state !== 'INSTALLATION_TYPE'
    ) {
      clearSetupUiSnapshot(pcId);
    }

    const biosSnap = snap.state === 'BIOS_SETUP' ? getBiosScreenSnapshot(pcId) : undefined;
    const desktopSnap = snap.state === 'WINDOWS_DESKTOP' ? getDesktopScreenSnapshot(pcId) : undefined;
    const bootMenuSnap = snap.state === 'BOOT_MENU' ? getBootMenuUiSnapshot(pcId) : undefined;
    const setupUiSnap =
      snap.state === 'WINDOWS_SETUP' ||
      snap.state === 'ACTIVATION' ||
      snap.state === 'EDITION_SELECTION' ||
      snap.state === 'LICENSE' ||
      snap.state === 'INSTALLATION_TYPE'
        ? getSetupUiSnapshot(pcId)
        : undefined;

    const totalPct = Math.round(
      snap.installer.stages.reduce((acc, s) => acc + s.progress, 0) /
        Math.max(1, snap.installer.stages.length)
    );
    const stagesSig = snap.installer.stages.map((s) => `${s.status}:${s.progress}`).join(',');
    const disksSig = snap.disks
      .map((d) => `${d.key}:${d.attached ? 1 : 0}:${d.partitions.length}:${d.partitionStyle}`)
      .join(';');

    const sig = [
      snap.state,
      snap.monitorPoweredOn ? 1 : 0,
      snap.hardware.connections.monitorConnected ? 1 : 0,
      snap.hardware.connections.ssdSataDataConnected ? 1 : 0,
      snap.hardware.connections.ssdSataPowerConnected ? 1 : 0,
      snap.hardware.connections.keyboardConnected ? 1 : 0,
      snap.hardware.cpuId,
      snap.hardware.ramGb,
      snap.bios.bootMode,
      snap.bios.bootOrder.join(','),
      snap.bios.sataControllerEnabled ? snap.bios.sataMode : 'OFF',
      snap.bios.onboardLan ? 1 : 0,
      snap.bios.systemTime.slice(0, 5),
      snap.bios.systemDate,
      disksSig,
      snap.installer.setupSubStep,
      snap.installer.edition,
      snap.installer.selectedRowId ?? '',
      snap.installer.licenseAccepted ? 1 : 0,
      snap.installer.productKey,
      stagesSig,
      snap.oobe.region,
      snap.oobe.keyboardLayout,
      snap.oobe.networkConnected ? 1 : 0,
      snap.oobe.username,
      snap.oobe.password ? 1 : 0,
      snap.errorRecovery?.code ?? '',
      biosSnap?.rev ?? 0,
      desktopSnap?.rev ?? 0,
      bootMenuSnap?.rev ?? 0,
      setupUiSnap?.rev ?? 0,
    ].join('|');

    if (sig === entry.lastSignature) return;
    entry.lastSignature = sig;

    const ctx = entry.ctx;
    if (!ctx) {
      tex.needsUpdate = true;
      return;
    }

    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    if (!snap.monitorPoweredOn || snap.state === 'OFF') {
      this.drawOff(ctx);
    } else if (!snap.hardware.connections.monitorConnected) {
      this.drawNoSignal(ctx, pcId, snap.state);
    } else if (snap.state === 'POWERING_ON') {
      this.drawPoweringOn(ctx);
    } else if (snap.state === 'BIOS_POST' || snap.state === 'DEVICE_DETECTION') {
      this.drawPost(ctx, snap);
    } else if (snap.state === 'POST_INSTALL_BOOT') {
      this.drawPostInstallBoot(ctx, snap);
    } else if (snap.state === 'BIOS_SETUP') {
      this.drawBiosSetup(ctx, snap, biosSnap ?? buildFallbackBiosSnapshot(snap));
    } else if (snap.state === 'BOOT_MENU') {
      this.drawBootMenu(ctx, snap, bootMenuSnap?.selectedIndex ?? 0);
    } else if (
      snap.state === 'USB_BOOT' ||
      snap.state === 'WINDOWS_FIRST_BOOT' ||
      snap.state === 'WINDOWS_STARTUP'
    ) {
      this.drawWindowsBootLogo(ctx, snap.state, snap);
    } else if (
      snap.state === 'WINDOWS_SETUP' ||
      snap.state === 'ACTIVATION' ||
      snap.state === 'EDITION_SELECTION' ||
      snap.state === 'LICENSE' ||
      snap.state === 'INSTALLATION_TYPE' ||
      snap.state === 'DISK_SELECTION' ||
      snap.state === 'PARTITION_MANAGEMENT' ||
      snap.state === 'INSTALLATION' ||
      snap.state === 'INSTALL_RESTART'
    ) {
      this.drawWindowsSetup(ctx, snap, totalPct, setupUiSnap);
    } else if (
      snap.state === 'OOBE_REGION' ||
      snap.state === 'OOBE_KEYBOARD' ||
      snap.state === 'OOBE_NETWORK' ||
      snap.state === 'OOBE_ACCOUNT' ||
      snap.state === 'OOBE_PRIVACY' ||
      snap.state === 'OOBE_FINALIZATION'
    ) {
      this.drawOobe(ctx, snap);
    } else if (snap.state === 'SHUTDOWN') {
      this.drawShutdown(ctx);
    } else if (snap.state === 'WINDOWS_LOGIN') {
      this.drawLogin(ctx, snap);
    } else if (snap.state === 'WINDOWS_DESKTOP') {
      this.drawDesktop(ctx, snap, desktopSnap);
    } else {
      this.drawError(ctx, snap);
    }

    tex.needsUpdate = true;
  }

  private drawOff(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#040507';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }

  private drawPoweringOn(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#05070b';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }

  private drawNoSignal(ctx: CanvasRenderingContext2D, pcId: WorkstationId, state: string): void {
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.lineWidth = 2;
    ctx.fillRect(610, 250, 60, 60);
    ctx.strokeRect(610, 250, 60, 60);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`No Video Signal: ${pcId} Monitor Cable Disconnected`, VIRTUAL_W / 2, 354);
    ctx.fillStyle = '#9aa3b2';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText(
      `The PC is powered on (${state}), but the display cable to the monitor is unplugged.`,
      VIRTUAL_W / 2,
      388
    );
    ctx.textAlign = 'left';
  }

  private drawAmiHeader(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    showWinBootMgrTag: boolean
  ): number {
    const cpu = getCpuSpec(snap.hardware.cpuId);
    const ssd = snap.disks.find((d) => d.key === 'disk-0');
    const usb = snap.disks.find((d) => d.isRemovable);
    const ssdConnected = isDiskPhysicallyConnected(ssd, snap.hardware, snap.bios);
    const usbConnected = isDiskPhysicallyConnected(usb, snap.hardware, snap.bios);

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Authentic American Megatrends Red Striped Pyramid Emblem (top-left)
    const lx = 36;
    const ly = 26;
    const lw = 192;
    const lh = 88;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lx + lw / 2, ly);
    ctx.lineTo(lx + lw, ly + lh);
    ctx.lineTo(lx, ly + lh);
    ctx.closePath();
    ctx.clip();

    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = '#e11428';
      ctx.fillRect(lx, ly + i * 8.9 + 0.5, lw, 5.4);
    }

    ctx.fillStyle = 'rgba(143, 13, 27, 0.72)';
    ctx.beginPath();
    ctx.moveTo(lx + lw * 0.5, ly + lh * 0.23);
    ctx.lineTo(lx + lw * 0.36, ly + lh);
    ctx.lineTo(lx + lw * 0.21, ly + lh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(lx + lw * 0.5, ly + lh * 0.48);
    ctx.lineTo(lx + lw * 0.65, ly + lh);
    ctx.lineTo(lx + lw * 0.35, ly + lh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e11428';
    ctx.beginPath();
    ctx.moveTo(lx + lw * 0.5, ly + lh * 0.75);
    ctx.lineTo(lx + lw * 0.57, ly + lh);
    ctx.lineTo(lx + lw * 0.43, ly + lh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px Georgia, "Times New Roman", serif';
    ctx.fillText('American', lx + lw + 18, ly + 41);
    ctx.fillText('Megatrends', lx + lw + 18, ly + 82);

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '19px Consolas, monospace';
    ctx.fillText(`AMIBIOS(C)2021 ${snap.hardware.biosVendor}`, 36, 158);
    ctx.fillText(
      `${snap.hardware.motherboard} ACPI BIOS Revision ${snap.hardware.biosVersion}`,
      36,
      204
    );
    ctx.fillText(`CPU: ${cpu.name}`, 36, 230);
    ctx.fillText(`  Speed: ${Math.round(cpu.clockGhz * 1000)}MHz`, 36, 256);
    ctx.fillText(
      `Total Memory: ${snap.hardware.ramGb * 1024}MB (DDR3-${snap.hardware.ramSpeedMhz})`,
      36,
      302
    );

    const usbDriveCount = usbConnected && usb ? 1 : 0;
    const kbCount = snap.hardware.connections.keyboardConnected ? 1 : 0;
    const mouseCount = snap.hardware.connections.mouseConnected ? 1 : 0;
    ctx.fillText(
      `USB Devices total: ${usbDriveCount} Drive, ${kbCount} Keyboard, ${mouseCount} Mouse, 0 Hub`,
      36,
      348
    );

    ctx.fillText('Detected Devices...', 36, 394);
    const sataSuffix =
      showWinBootMgrTag && snap.bios.bootMode === 'UEFI' && ssd?.hasWindowsBootManager
        ? ' [Windows Boot Manager]'
        : '';
    ctx.fillText(
      `SATA_1: ${ssdConnected && ssd ? `${ssd.model}${sataSuffix}` : 'None'}`,
      36,
      420
    );
    let nextY = 446;
    if (snap.hardware.opticalAttached && snap.bios.sataControllerEnabled) {
      ctx.fillText(`SATA_2: ${snap.hardware.opticalDrive}`, 36, nextY);
      nextY += 26;
    }
    if (usbConnected && usb) {
      ctx.fillText(`USB_1:  ${usb.model} 16GB`, 36, nextY);
      nextY += 26;
    }
    if (!snap.hardware.connections.keyboardConnected) {
      ctx.fillText('Keyboard/Interface Error', 36, nextY);
      nextY += 26;
    }
    return nextY;
  }

  private drawPost(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    this.drawAmiHeader(ctx, snap, false);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '19px Consolas, monospace';
    ctx.fillText('Press DEL or F1 to Run SETUP', 36, 636);
    ctx.fillText('Press F8 or F11 for Boot Menu', 36, 662);
  }

  private drawPostInstallBoot(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    const nextY = this.drawAmiHeader(ctx, snap, true);
    const usb = snap.disks.find((d) => d.isRemovable);
    const usbConnected = isDiskPhysicallyConnected(usb, snap.hardware, snap.bios);
    const showUsbPrompt = Boolean(
      usbConnected && snap.bios.usbBootEnabled && snap.bios.usbMassStorageBoot
    );
    const installedDisk = getInstalledWindowsDisk(snap.disks, snap.hardware, snap.bios);

    ctx.font = '19px Consolas, monospace';
    if (showUsbPrompt) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Press any key to boot from USB...', 36, Math.max(486, nextY + 28));
      ctx.fillStyle = '#d4d4d4';
      ctx.font = '15px Consolas, monospace';
      ctx.fillText(
        `Booting ${installedDisk ? installedDisk.model : 'MidasForce SSD 256 GB'}...`,
        36,
        Math.max(516, nextY + 58)
      );
    } else {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(
        snap.bios.bootMode === 'UEFI'
          ? `Starting Windows Boot Manager (${installedDisk?.model ?? 'MidasForce SSD 256 GB'})...`
          : `Booting from ${installedDisk?.model ?? 'MidasForce SSD 256 GB'}...`,
        36,
        Math.max(486, nextY + 28)
      );
      ctx.fillStyle = '#a3a3a3';
      ctx.font = '15px Consolas, monospace';
      ctx.fillText(
        `Loader: ${snap.bios.bootMode === 'UEFI' ? '\\EFI\\Microsoft\\Boot\\bootmgfw.efi' : '\\bootmgr'}`,
        36,
        Math.max(514, nextY + 56)
      );
    }

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '16px Consolas, monospace';
    ctx.fillText('Press DEL or F1 to Run SETUP', 36, 642);
    ctx.fillText('Press F8 or F11 for Boot Menu', 36, 666);
  }

  private drawBiosSetup(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    view: BiosScreenSnapshot
  ): void {
    // 1. Classic Royal Blue Header ("BIOS SETUP UTILITY")
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BIOS SETUP UTILITY', VIRTUAL_W / 2, 27);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(0, 38, VIRTUAL_W, 1);

    // 2. Classic Navigation Tab Bar (Main | Advanced | Power | Boot | Tools | Exit)
    const tabBarY = 39;
    const tabBarH = 36;
    ctx.fillStyle = '#000080';
    ctx.fillRect(0, tabBarY, VIRTUAL_W, tabBarH);

    ctx.font = 'bold 18px Consolas, monospace';
    let tabX = 16;
    for (const tab of BIOS_TABS) {
      const labelW = ctx.measureText(tab).width;
      const boxW = Math.ceil(labelW) + 40;
      const isActive = tab === view.activeTab;
      const hiddenInSubmenu = view.submenu !== null && !isActive;
      if (isActive) {
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(tabX, tabBarY + 2, boxW, tabBarH - 2);
        ctx.fillStyle = '#0000aa';
        ctx.fillText(tab, tabX + 20, tabBarY + 24);
      } else if (!hiddenInSubmenu) {
        ctx.fillStyle = '#c0c0c0';
        ctx.fillText(tab, tabX + 20, tabBarY + 24);
      }
      tabX += boxW + 4;
    }

    if (view.statusMsg) {
      ctx.fillStyle = '#ffff55';
      ctx.font = '15px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(view.statusMsg, VIRTUAL_W - 18, tabBarY + 23);
      ctx.textAlign = 'left';
    }

    // 3. Main Two-Column Gray Panel
    const panelX = 8;
    const panelY = 82;
    const panelW = VIRTUAL_W - 16;
    const footerH = 38;
    const panelH = VIRTUAL_H - panelY - footerH - 6;
    const splitX = panelX + panelW - 360;

    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // Vertical divider
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(splitX, panelY, 2, panelH);

    // 4. Left Column: Section Title + Rows
    const leftX = panelX + 16;
    const leftW = splitX - leftX - 16;

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 18px Consolas, monospace';
    ctx.fillText(view.sectionTitle, leftX, panelY + 30);
    if (view.submenu) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#000080';
      ctx.font = '16px Consolas, monospace';
      ctx.fillText('[ESC: Back]', leftX + leftW, panelY + 30);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#000080';
    ctx.fillRect(leftX, panelY + 40, leftW, 2);

    let cursorY = panelY + 54;
    if (view.infoLines && view.infoLines.length > 0) {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 16.5px Consolas, monospace';
      for (const infoLine of view.infoLines) {
        ctx.fillText(infoLine, leftX + 12, cursorY + 16);
        cursorY += 24;
      }
      cursorY += 10;
    }

    const rowHeight = 32;
    const visibleRows = view.rows.slice(0, 14);
    for (let i = 0; i < visibleRows.length; i += 1) {
      const row = visibleRows[i];
      if (row.spacerBefore && i > 0) {
        cursorY += 10;
      }
      const ry = cursorY;
      if (ry + rowHeight > panelY + panelH - 8) break;

      const isSelected = i === view.selectedIndex;
      if (isSelected) {
        ctx.fillStyle = '#000080';
        ctx.fillRect(leftX, ry, leftW, rowHeight);
      }

      ctx.font = `${isSelected ? 'bold ' : ''}17px Consolas, monospace`;
      ctx.fillStyle = isSelected ? '#ffffff' : row.readonly ? '#333333' : '#0000aa';

      const indentOffset = row.indent ? 24 : 12;
      const valWidth = row.value ? ctx.measureText(row.value).width + 24 : 0;
      drawTruncated(
        ctx,
        row.label,
        leftX + indentOffset,
        ry + 22,
        Math.max(120, leftW - valWidth - indentOffset - 4)
      );

      if (row.value) {
        ctx.textAlign = 'right';
        ctx.font = `${isSelected || !row.readonly ? 'bold ' : ''}17px Consolas, monospace`;
        ctx.fillStyle = isSelected ? '#ffff55' : '#000000';
        ctx.fillText(row.value, leftX + leftW - 12, ry + 22);
        ctx.textAlign = 'left';
      }
      cursorY += rowHeight + 3;
    }

    // 5. Right Column: Options Box or Item Help (top) + AMI Shortcut Legend (bottom)
    const rightX = splitX + 18;
    const rightW = panelX + panelW - rightX - 16;

    if (view.options && view.options.length > 0) {
      ctx.fillStyle = '#000080';
      ctx.fillRect(rightX, panelY + 12, rightW, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16.5px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Options', rightX + rightW / 2, panelY + 31);
      ctx.textAlign = 'left';

      let optY = panelY + 62;
      ctx.font = 'bold 16px Consolas, monospace';
      for (const opt of view.options) {
        ctx.fillStyle = opt === view.activeOption ? '#000000' : '#0000aa';
        ctx.fillText(opt, rightX + 6, optY);
        optY += 23;
      }

      if (view.helpText && optY + 36 < panelY + panelH - 190) {
        ctx.fillStyle = '#808080';
        ctx.fillRect(rightX, optY + 2, rightW, 1);
        ctx.fillStyle = '#000080';
        ctx.font = '14.5px Consolas, monospace';
        const helpLines = wrapTextLines(ctx, view.helpText, rightW, 4);
        helpLines.forEach((line, idx) => {
          ctx.fillText(line, rightX, optY + 22 + idx * 20);
        });
      }
    } else {
      ctx.fillStyle = '#000080';
      ctx.font = 'bold 16px Consolas, monospace';
      let helpY = panelY + 32;
      const paragraphs = view.helpText.split('\n');
      for (const para of paragraphs) {
        if (!para.trim()) {
          helpY += 14;
          continue;
        }
        const wrapped = wrapTextLines(ctx, para, rightW, 6);
        for (const line of wrapped) {
          ctx.fillText(line, rightX, helpY);
          helpY += 23;
        }
      }
    }

    const shortcuts = [
      '←→     Select Screen',
      '↑↓     Select Item',
      view.shortcutActionLine,
      'F1     General Help',
      'F10    Save and Exit',
      'ESC    Exit',
    ];
    const shortcutBlockY = panelY + panelH - shortcuts.length * 26 - 24;
    ctx.fillStyle = '#808080';
    ctx.fillRect(rightX, shortcutBlockY - 12, rightW, 1);

    ctx.fillStyle = '#0000aa';
    ctx.font = '16px Consolas, monospace';
    shortcuts.forEach((line, idx) => {
      ctx.fillText(line, rightX, shortcutBlockY + 14 + idx * 26);
    });

    // 6. Single Bottom Classic Blue AMI Copyright Footer
    const footerY = VIRTUAL_H - footerH;
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(0, footerY, VIRTUAL_W, footerH);
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(0, footerY, VIRTUAL_W, 2);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16.5px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${snap.hardware.biosVersion} (C)Copyright 1985-2007, ${snap.hardware.biosVendor}`,
      VIRTUAL_W / 2,
      footerY + 25
    );
    ctx.textAlign = 'left';
  }

  private drawBootMenu(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    selectedIndex: number
  ): void {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const entries = buildBootMenuEntries(snap.disks, snap.hardware, snap.bios);
    const totalItems = entries.length + 1;
    const clampedIndex = Math.min(Math.max(0, selectedIndex), totalItems - 1);
    const boxW = 580;
    const boxH = Math.max(250, 148 + totalItems * 38);
    const bx = Math.round((VIRTUAL_W - boxW) / 2);
    const by = Math.round((VIRTUAL_H - boxH) / 2);

    ctx.fillStyle = '#0000aa';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = '#c0c0c0';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(bx, by, boxW, 42);
    ctx.fillStyle = '#000080';
    ctx.font = 'bold 18px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Please select boot device:', VIRTUAL_W / 2, by + 27);
    ctx.textAlign = 'left';

    let rowY = by + 58;
    entries.forEach((entry, idx) => {
      const selected = idx === clampedIndex;
      if (selected) {
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(bx + 16, rowY, boxW - 32, 34);
        ctx.fillStyle = '#000080';
        ctx.font = 'bold 17px Consolas, monospace';
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = '17px Consolas, monospace';
      }
      drawTruncated(ctx, entry.label, bx + 28, rowY + 23, boxW - 56);
      rowY += 38;
    });

    const enterSetupSelected = clampedIndex === entries.length;
    if (enterSetupSelected) {
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(bx + 16, rowY + 4, boxW - 32, 34);
      ctx.fillStyle = '#000080';
      ctx.font = 'bold 17px Consolas, monospace';
    } else {
      ctx.fillStyle = '#ffff55';
      ctx.font = '17px Consolas, monospace';
    }
    ctx.fillText('Enter Setup', bx + 28, rowY + 28);

    ctx.fillStyle = '#000080';
    ctx.fillRect(bx, by + boxH - 52, boxW, 52);
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(bx, by + boxH - 52, boxW, 1);
    ctx.font = '14px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑ and ↓ to move selection • ENTER to select boot device', VIRTUAL_W / 2, by + boxH - 30);
    ctx.fillText(`ESC to enter Setup • Boot Mode: ${snap.bios.bootMode}`, VIRTUAL_W / 2, by + boxH - 12);
    ctx.textAlign = 'left';
  }

  private drawWindowsLogo(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    color = '#00a4ef'
  ): void {
    // Perspective 4-pane Windows 10 logo matching WindowsLogo.tsx (88x88 viewBox)
    const s = size / 88;
    const x0 = cx - size / 2;
    const y0 = cy - size / 2;
    ctx.fillStyle = color;

    const poly = (pts: Array<[number, number]>) => {
      ctx.beginPath();
      ctx.moveTo(x0 + pts[0][0] * s, y0 + pts[0][1] * s);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(x0 + pts[i][0] * s, y0 + pts[i][1] * s);
      }
      ctx.closePath();
      ctx.fill();
    };

    poly([
      [0, 12.4],
      [35.7, 7.5],
      [35.7, 42],
      [0, 42],
    ]);
    poly([
      [40, 7],
      [87.3, 0],
      [87.3, 42],
      [40, 42],
    ]);
    poly([
      [0, 46],
      [35.7, 46],
      [35.7, 80.5],
      [0, 75.6],
    ]);
    poly([
      [40, 46],
      [87.3, 46],
      [87.3, 88],
      [40, 81],
    ]);
  }

  private drawSpinnerDots(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    dotRadius = 3
  ): void {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + i * 0.55;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(angle) * radius,
        cy + Math.sin(angle) * radius,
        dotRadius,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  private drawWindowsBootLogo(
    ctx: CanvasRenderingContext2D,
    state: string,
    snap: SimulationStoreState
  ): void {
    if (state === 'USB_BOOT') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      ctx.fillStyle = '#a3a3a3';
      ctx.font = '14px Consolas, monospace';
      ctx.fillText(
        `Booting from ${snap.bios.bootMode === 'UEFI' ? 'UEFI: ' : ''}SanDisk (Windows 10 Installation Media)...`,
        48,
        56
      );

      const barW = 580;
      const barX = Math.round((VIRTUAL_W - barW) / 2);
      const barY = 580;
      ctx.fillStyle = '#e5e5e5';
      ctx.font = '14px Consolas, monospace';
      ctx.fillText('Windows is loading files...', barX, barY - 12);

      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(barX, barY, barW, 14);
      ctx.strokeStyle = '#808080';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, 14);
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * 0.65), 10);

      ctx.fillStyle = '#808080';
      ctx.font = '13px Consolas, monospace';
      ctx.fillText('\\sources\\boot.wim', barX, barY + 34);
      ctx.textAlign = 'right';
      ctx.fillText('Loading...', barX + barW, barY + 34);
      ctx.textAlign = 'left';
      return;
    }

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    this.drawWindowsLogo(ctx, VIRTUAL_W / 2, 275, 108, '#00a4ef');
    this.drawSpinnerDots(ctx, VIRTUAL_W / 2, 460, 20, 3);

    if (state === 'WINDOWS_FIRST_BOOT') {
      ctx.fillStyle = '#ffffff';
      ctx.font = '300 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Getting devices ready', VIRTUAL_W / 2, 526);
      ctx.textAlign = 'left';
    }
  }

  private drawShutdown(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#0078d7';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    this.drawSpinnerDots(ctx, VIRTUAL_W / 2, 326, 22, 3.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '300 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Shutting down', VIRTUAL_W / 2, 392);
    ctx.textAlign = 'left';
  }

  private drawAeroButton(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    underlineIndex: number,
    disabled = false
  ): void {
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (disabled) {
      grad.addColorStop(0, '#f4f4f4');
      grad.addColorStop(1, '#eaeaea');
    } else {
      grad.addColorStop(0, '#f2f2f2');
      grad.addColorStop(0.5, '#ebebeb');
      grad.addColorStop(0.51, '#dddddd');
      grad.addColorStop(1, '#cfcfcf');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = disabled ? '#adb2b5' : '#707070';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    if (!disabled) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    }

    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    drawMnemonicText(
      ctx,
      label,
      underlineIndex,
      x + w / 2,
      y + Math.round(h / 2) + 4.5,
      disabled ? '#838383' : '#111111',
      'center'
    );
    ctx.textAlign = 'left';
    ctx.restore();
  }

  private drawPartitionHddIcon(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Silver slanted 3D HDD matching WinHddIcon in DiskPartitionScreen.tsx
    ctx.fillStyle = '#e5e8ec';
    ctx.strokeStyle = '#7d848d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 17, y);
    ctx.lineTo(x + 19, y + 6);
    ctx.lineTo(x + 1, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#bfc5ce';
    ctx.strokeStyle = '#6c737c';
    ctx.fillRect(x + 1, y + 6, 18, 4);
    ctx.strokeRect(x + 1, y + 6, 18, 4);
    ctx.fillStyle = '#5da65d';
    ctx.fillRect(x + 13.5, y + 7.3, 3.5, 1.3);
  }

  private drawActionIcon(
    ctx: CanvasRenderingContext2D,
    kind: 'REFRESH' | 'DELETE' | 'FORMAT' | 'NEW' | 'LOAD_DRIVER' | 'EXTEND',
    x: number,
    y: number,
    disabled: boolean
  ): void {
    ctx.save();
    if (kind === 'REFRESH') {
      ctx.strokeStyle = '#2c75c4';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 5, -Math.PI * 0.85, -0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 5, 0.25, Math.PI * 0.9);
      ctx.stroke();
    } else if (kind === 'DELETE') {
      ctx.strokeStyle = disabled ? '#a4a4a4' : '#b73129';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + 3.5, y + 3.5);
      ctx.lineTo(x + 12.5, y + 12.5);
      ctx.moveTo(x + 12.5, y + 3.5);
      ctx.lineTo(x + 3.5, y + 12.5);
      ctx.stroke();
    } else if (kind === 'FORMAT') {
      ctx.fillStyle = disabled ? '#d6d6d6' : '#e6e8eb';
      ctx.strokeStyle = disabled ? '#a4a4a4' : '#737982';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 9);
      ctx.lineTo(x + 8, y + 3.5);
      ctx.lineTo(x + 14, y + 6.5);
      ctx.lineTo(x + 8, y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'NEW') {
      ctx.fillStyle = disabled ? '#bcbcbc' : '#f2b824';
      ctx.strokeStyle = disabled ? '#999999' : '#b87d14';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'LOAD_DRIVER') {
      ctx.fillStyle = '#d9e7f7';
      ctx.strokeStyle = '#6f89a7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'EXTEND') {
      ctx.fillStyle = disabled ? '#d4d4d4' : '#d7dde5';
      ctx.strokeStyle = disabled ? '#a4a4a4' : '#6c7480';
      ctx.lineWidth = 1;
      ctx.fillRect(x + 2, y + 2, 12, 4.5);
      ctx.strokeRect(x + 2, y + 2, 12, 4.5);
      ctx.fillRect(x + 2, y + 9.5, 12, 4.5);
      ctx.strokeRect(x + 2, y + 9.5, 12, 4.5);
      ctx.strokeStyle = disabled ? '#a4a4a4' : '#539c4b';
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 4.5);
      ctx.lineTo(x + 5, y + 11);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWindowsSetup(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    totalPct: number,
    setupUiSnap?: SetupUiSnapshot
  ): void {
    if (snap.state === 'WINDOWS_SETUP' && snap.installer.setupSubStep === 'REPAIR') {
      ctx.fillStyle = '#0078d7';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      ctx.fillStyle = '#ffffff';
      ctx.font = '300 34px "Segoe UI", sans-serif';
      ctx.fillText('Choose an option', 72, 110);
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText('Windows Recovery Environment (WinRE)', 72, VIRTUAL_H - 54);
      return;
    }

    // Authentic radial blue WinPE Setup backdrop
    const grad = ctx.createRadialGradient(640, 250, 40, 640, 360, 760);
    grad.addColorStop(0, '#233b86');
    grad.addColorStop(0.52, '#16245e');
    grad.addColorStop(1, '#0e1640');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Centered 680x510 white Windows Setup dialog with Aero chrome
    const dw = 680;
    const dh = 510;
    const dx = Math.round((VIRTUAL_W - dw) / 2);
    const dy = Math.round((VIRTUAL_H - dh) / 2);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();

    ctx.strokeStyle = '#5c789a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dx, dy, dw, dh);

    // Authentic WinPE Aero blue-silver title bar gradient
    const titleBarH = 36;
    const tbGrad = ctx.createLinearGradient(dx, dy, dx, dy + titleBarH);
    tbGrad.addColorStop(0, '#dce7f4');
    tbGrad.addColorStop(0.5, '#c8d8eb');
    tbGrad.addColorStop(1, '#b8cce4');
    ctx.fillStyle = tbGrad;
    ctx.fillRect(dx + 1, dy + 1, dw - 2, titleBarH - 1);
    ctx.fillStyle = '#9ab0cb';
    ctx.fillRect(dx + 1, dy + titleBarH, dw - 2, 1);

    const hasBackButton =
      (snap.state === 'WINDOWS_SETUP' && snap.installer.setupSubStep === 'INSTALL_NOW') ||
      snap.state === 'ACTIVATION' ||
      snap.state === 'EDITION_SELECTION' ||
      snap.state === 'LICENSE' ||
      snap.state === 'INSTALLATION_TYPE' ||
      snap.state === 'DISK_SELECTION' ||
      snap.state === 'PARTITION_MANAGEMENT';

    let titleTextX = dx + 12;
    if (hasBackButton) {
      // Glossy circular blue Back button matching SetupWindowFrame
      const bx = dx + 22;
      const by = dy + 18;
      const bGrad = ctx.createLinearGradient(bx, by - 11, bx, by + 11);
      bGrad.addColorStop(0, '#5ab4f8');
      bGrad.addColorStop(0.5, '#2277d2');
      bGrad.addColorStop(1, '#134e99');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#124586';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 4, by);
      ctx.lineTo(bx - 4, by);
      ctx.moveTo(bx - 0.5, by - 3.5);
      ctx.lineTo(bx - 4, by);
      ctx.lineTo(bx - 0.5, by + 3.5);
      ctx.stroke();

      titleTextX = dx + 42;
    }

    // Green/blue Windows Setup emblem
    ctx.fillStyle = '#e9f2fb';
    ctx.fillRect(titleTextX, dy + 10, 12, 10);
    ctx.strokeStyle = '#476c98';
    ctx.lineWidth = 1;
    ctx.strokeRect(titleTextX, dy + 10, 12, 10);
    ctx.fillStyle = '#4f8cc9';
    ctx.fillRect(titleTextX + 1, dy + 11, 10, 3);
    ctx.fillStyle = '#82c96e';
    ctx.beginPath();
    ctx.arc(titleTextX + 10, dy + 19, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#13223f';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText('Windows Setup', titleTextX + 20, dy + 23);

    // Glossy red [X] close button top-right
    const closeW = 44;
    const closeH = 20;
    const closeX = dx + dw - closeW - 10;
    const closeY = dy + 1;
    const isCloseDisabled =
      snap.state === 'INSTALLATION' ||
      snap.state === 'INSTALL_RESTART' ||
      (snap.state === 'WINDOWS_SETUP' && snap.installer.setupSubStep === 'STARTING');
    ctx.save();
    if (isCloseDisabled) ctx.globalAlpha = 0.35;
    const cGrad = ctx.createLinearGradient(closeX, closeY, closeX, closeY + closeH);
    cGrad.addColorStop(0, '#e48679');
    cGrad.addColorStop(0.5, '#cb4b3d');
    cGrad.addColorStop(1, '#b12c1f');
    ctx.fillStyle = cGrad;
    ctx.fillRect(closeX, closeY, closeW, closeH);
    ctx.strokeStyle = '#842016';
    ctx.lineWidth = 1;
    ctx.strokeRect(closeX + 0.5, closeY, closeW - 1, closeH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(closeX + 17, closeY + 5);
    ctx.lineTo(closeX + 27, closeY + 15);
    ctx.moveTo(closeX + 27, closeY + 5);
    ctx.lineTo(closeX + 17, closeY + 15);
    ctx.stroke();
    ctx.restore();

    const isPartitionScreen =
      snap.state === 'DISK_SELECTION' || snap.state === 'PARTITION_MANAGEMENT';
    const isInstallNow =
      snap.state === 'WINDOWS_SETUP' && snap.installer.setupSubStep === 'INSTALL_NOW';
    const isStarting =
      snap.state === 'WINDOWS_SETUP' && snap.installer.setupSubStep === 'STARTING';

    // Footer strip (plain pure white for partition screen, classic light gray bar for other Setup steps)
    if (!isPartitionScreen && !isStarting) {
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(dx + 1, dy + dh - 50, dw - 2, 49);
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(dx + 1, dy + dh - 50, dw - 2, 1);
    }

    const cx = dx + 28;
    const cy = dy + 68;
    const innerW = dw - 56;

    if (snap.state === 'WINDOWS_SETUP') {
      if (isStarting) {
        ctx.fillStyle = '#003399';
        ctx.font = '20px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Setup is starting', VIRTUAL_W / 2, dy + 230);
        ctx.fillStyle = '#e6e6e6';
        ctx.fillRect(dx + 200, dy + 255, 280, 10);
        ctx.fillStyle = '#06b025';
        ctx.fillRect(dx + 200, dy + 255, 190, 10);
        ctx.textAlign = 'left';
        return;
      }

      if (isInstallNow) {
        this.drawWindowsLogo(ctx, VIRTUAL_W / 2 - 78, dy + 174, 42, '#0078d7');
        ctx.fillStyle = '#0078d7';
        ctx.font = '300 32px "Segoe UI", sans-serif';
        ctx.fillText('Windows 10', VIRTUAL_W / 2 - 42, dy + 186);

        this.drawAeroButton(ctx, VIRTUAL_W / 2 - 75, dy + 245, 150, 36, 'Install now', 0, false);

        ctx.fillStyle = '#0066cc';
        ctx.font = '12px "Segoe UI", sans-serif';
        drawMnemonicText(ctx, 'Repair your computer', 0, dx + 24, dy + dh - 20, '#0066cc');
        ctx.fillStyle = '#666666';
        ctx.font = '11.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('Windows 10 Setup (64-bit)', dx + dw - 24, dy + dh - 20);
        ctx.textAlign = 'left';
        return;
      }

      this.drawWindowsLogo(ctx, cx + 18, cy + 6, 32, '#0078d7');
      ctx.fillStyle = '#0078d7';
      ctx.font = '300 26px "Segoe UI", sans-serif';
      ctx.fillText('Windows 10', cx + 44, cy + 12);
      ctx.fillStyle = '#666666';
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillText('Windows 10 Installation Media (x64)', cx + 44, cy + 28);
      ctx.fillStyle = '#efefef';
      ctx.fillRect(cx, cy + 44, innerW, 1);

      const fields = [
        ['Language to install:', snap.installer.language],
        ['Time and currency format:', snap.installer.timeCurrency],
        ['Keyboard or input method:', snap.installer.keyboardMethod],
      ];
      ctx.font = '13px "Segoe UI", sans-serif';
      fields.forEach(([lbl, val], i) => {
        const fy = cy + 88 + i * 52;
        ctx.fillStyle = '#222222';
        ctx.textAlign = 'right';
        ctx.fillText(lbl, cx + 210, fy);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#7a7a7a';
        ctx.lineWidth = 1;
        ctx.fillRect(cx + 224, fy - 18, 355, 28);
        ctx.strokeRect(cx + 224, fy - 18, 355, 28);
        ctx.fillStyle = '#000000';
        ctx.fillText(val, cx + 234, fy + 1);
      });

      this.drawAeroButton(ctx, dx + dw - 112, dy + dh - 38, 86, 26, 'Next', 0, false);
      return;
    }

    if (snap.state === 'ACTIVATION') {
      const displayKey = setupUiSnap?.productKey ?? snap.installer.productKey;
      ctx.fillStyle = '#003399';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Activate Windows', cx, cy + 12);
      ctx.fillStyle = '#222222';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(
        "If this is the first time you're installing Windows on this PC, enter a valid product key.",
        cx,
        cy + 46
      );
      ctx.fillStyle = '#333333';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText('Product key', cx, cy + 84);
      ctx.strokeStyle = '#7a7a7a';
      ctx.strokeRect(cx, cy + 94, 420, 32);
      ctx.fillStyle = displayKey ? '#111111' : '#666666';
      ctx.font = '13px Consolas, monospace';
      ctx.fillText(displayKey || 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', cx + 10, cy + 115);

      ctx.font = '12px "Segoe UI", sans-serif';
      drawMnemonicText(
        ctx,
        "I don't have a product key",
        0,
        dx + dw - 280,
        dy + dh - 20,
        '#0066cc'
      );
      this.drawAeroButton(
        ctx,
        dx + dw - 112,
        dy + dh - 38,
        86,
        26,
        'Next',
        0,
        displayKey.trim().length === 0
      );
      return;
    }

    if (snap.state === 'EDITION_SELECTION') {
      const selectedEdition = setupUiSnap?.edition ?? snap.installer.edition;
      ctx.fillStyle = '#003399';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Select the operating system you want to install', cx, cy + 10);
      ctx.strokeStyle = '#828790';
      ctx.strokeRect(cx, cy + 32, innerW, 290);
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(cx + 1, cy + 33, innerW - 2, 28);
      ctx.fillStyle = '#333333';
      ctx.font = '12.5px "Segoe UI", sans-serif';
      ctx.fillText('Operating system', cx + 12, cy + 52);
      ctx.fillText('Architecture', cx + 350, cy + 52);
      ctx.fillText('Date modified', cx + 470, cy + 52);

      WINDOWS_EDITIONS.forEach((ed, idx) => {
        const ry = cy + 62 + idx * 30;
        const selected = ed.name === selectedEdition;
        if (selected) {
          ctx.fillStyle = '#0078d7';
          ctx.fillRect(cx + 1, ry, innerW - 2, 28);
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = '#111111';
        }
        ctx.fillText(ed.name, cx + 12, ry + 19);
        ctx.fillText(ed.architecture, cx + 350, ry + 19);
        ctx.fillText(ed.dateModified, cx + 470, ry + 19);
      });

      this.drawAeroButton(ctx, dx + dw - 112, dy + dh - 38, 86, 26, 'Next', 0, false);
      return;
    }

    if (snap.state === 'LICENSE') {
      const accepted = setupUiSnap?.licenseAccepted ?? snap.installer.licenseAccepted;
      ctx.fillStyle = '#003399';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Applicable notices and license terms', cx, cy + 10);
      ctx.strokeStyle = '#828790';
      ctx.strokeRect(cx, cy + 32, innerW, 300);
      ctx.fillStyle = '#222222';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.fillText('MICROSOFT SOFTWARE LICENSE TERMS', cx + 14, cy + 60);
      ctx.fillText(`WINDOWS OPERATING SYSTEM (${snap.installer.edition})`, cx + 14, cy + 82);
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText(
        '1. Overview. This agreement applies to the Windows software you are installing.',
        cx + 14,
        cy + 114
      );
      ctx.fillText(
        '2. Installation and Use Rights. Simulated deployment practice environment.',
        cx + 14,
        cy + 138
      );

      // Footer checkbox
      const cbX = dx + 26;
      const cbY = dy + dh - 31;
      ctx.fillStyle = accepted ? '#0078d7' : '#ffffff';
      ctx.fillRect(cbX, cbY, 14, 14);
      ctx.strokeStyle = accepted ? '#0078d7' : '#555555';
      ctx.lineWidth = 1;
      ctx.strokeRect(cbX, cbY, 14, 14);
      if (accepted) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cbX + 3, cbY + 7);
        ctx.lineTo(cbX + 6, cbY + 10.5);
        ctx.lineTo(cbX + 11, cbY + 3.5);
        ctx.stroke();
      }
      ctx.font = '13px "Segoe UI", sans-serif';
      drawMnemonicText(ctx, 'I accept the license terms', 2, cbX + 22, cbY + 12, '#111111');

      this.drawAeroButton(ctx, dx + dw - 112, dy + dh - 38, 86, 26, 'Next', 0, !accepted);
      return;
    }

    if (snap.state === 'INSTALLATION_TYPE') {
      ctx.fillStyle = '#003399';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Which type of installation do you want?', cx, cy + 10);

      ctx.strokeStyle = '#b8b8b8';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, cy + 34, innerW, 118);
      ctx.fillStyle = '#f4f9ff';
      ctx.fillRect(cx, cy + 168, innerW, 118);
      ctx.strokeStyle = '#0078d7';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, cy + 168, innerW, 118);

      ctx.font = '600 14px "Segoe UI", sans-serif';
      drawMnemonicText(
        ctx,
        'Upgrade: Install Windows and keep files, settings, and applications',
        0,
        cx + 16,
        cy + 66,
        '#003399'
      );
      ctx.fillStyle = '#333333';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText(
        'Only available when a supported version of Windows is already running on the computer.',
        cx + 16,
        cy + 94
      );

      ctx.font = '600 14px "Segoe UI", sans-serif';
      drawMnemonicText(
        ctx,
        'Custom: Install Windows only (advanced)',
        0,
        cx + 16,
        cy + 200,
        '#003399'
      );
      ctx.fillStyle = '#333333';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText(
        'Use this option to perform a clean installation and manage drives/partitions.',
        cx + 16,
        cy + 228
      );
      return;
    }

    if (isPartitionScreen) {
      ctx.fillStyle = '#1e3975';
      ctx.font = '19px "Segoe UI", sans-serif';
      ctx.fillText('Where do you want to install Windows?', cx, cy + 6);

      const rows = buildDiskTableRows(snap.disks, snap.hardware, snap.bios);
      const selectedRow = rows.find((r) => r.rowId === snap.installer.selectedRowId) ?? rows[0] ?? null;
      const selectedDisk = selectedRow
        ? snap.disks.find((d) => d.id === selectedRow.diskId) ?? null
        : null;
      const validation = validateInstallTarget(
        snap.disks,
        selectedRow,
        snap.bios.bootMode,
        snap.hardware,
        snap.bios
      );

      const tableX = cx;
      const tableY = cy + 24;
      const tableW = innerW;
      const tableH = 212;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tableX, tableY, tableW, tableH);
      ctx.strokeStyle = '#828790';
      ctx.lineWidth = 1;
      ctx.strokeRect(tableX, tableY, tableW, tableH);

      // Table Header
      ctx.fillStyle = '#f8f8f8';
      ctx.fillRect(tableX + 1, tableY + 1, tableW - 2, 27);
      ctx.fillStyle = '#e5e5e5';
      ctx.fillRect(tableX + 1, tableY + 28, tableW - 2, 1);

      const colIconW = 36;
      const colNameX = tableX + colIconW;
      const colTotalX = tableX + 324;
      const colFreeX = tableX + 422;
      const colTypeX = tableX + 518;
      [colNameX, colTotalX, colFreeX, colTypeX].forEach((divX) => {
        ctx.fillStyle = '#e5e5e5';
        ctx.fillRect(divX, tableY + 1, 1, 27);
      });

      ctx.fillStyle = '#333333';
      ctx.font = '12.5px "Segoe UI", sans-serif';
      ctx.fillText('Name', colNameX + 10, tableY + 19);
      ctx.textAlign = 'right';
      ctx.fillText('Total size', colFreeX - 10, tableY + 19);
      ctx.fillText('Free space', colTypeX - 10, tableY + 19);
      ctx.textAlign = 'left';
      ctx.fillText('Type', colTypeX + 10, tableY + 19);

      if (rows.length === 0) {
        ctx.fillStyle = '#555555';
        ctx.font = '12.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          "We couldn't find any drives. To get a storage driver, click Load driver.",
          tableX + tableW / 2,
          tableY + 110
        );
        ctx.textAlign = 'left';
      } else {
        rows.slice(0, 5).forEach((row, idx) => {
          const ry = tableY + 29 + idx * 34;
          const isSelected = row.rowId === selectedRow?.rowId;
          if (isSelected) {
            const selGrad = ctx.createLinearGradient(0, ry, 0, ry + 33);
            selGrad.addColorStop(0, '#eaf6ff');
            selGrad.addColorStop(0.5, '#d4ecff');
            selGrad.addColorStop(1, '#bce1ff');
            ctx.fillStyle = selGrad;
            ctx.fillRect(tableX + 1, ry, tableW - 2, 33);
            ctx.fillStyle = '#8dc3eb';
            ctx.fillRect(tableX + 1, ry, tableW - 2, 1);
            ctx.fillRect(tableX + 1, ry + 32, tableW - 2, 1);
          }

          this.drawPartitionHddIcon(ctx, tableX + 8, ry + 11);

          ctx.fillStyle = isSelected ? '#000000' : '#111111';
          ctx.font = '12.5px "Segoe UI", sans-serif';
          drawTruncated(ctx, row.name, colNameX + 10, ry + 21, colTotalX - colNameX - 16);
          ctx.textAlign = 'right';
          ctx.fillText(formatSizeMB(row.totalSizeMB), colFreeX - 10, ry + 21);
          ctx.fillText(formatSizeMB(row.freeSpaceMB), colTypeX - 10, ry + 21);
          ctx.textAlign = 'left';
          drawTruncated(ctx, row.typeLabel, colTypeX + 10, ry + 21, tableX + tableW - colTypeX - 14);
        });
      }

      // 2x4 Action Grid with Icons & Underlined Alt+<key> Mnemonics
      const canDelete = Boolean(
        selectedRow &&
          selectedRow.kind === 'PARTITION' &&
          !selectedRow.diskIsRemovable &&
          !selectedRow.diskWriteProtected
      );
      const canFormat = Boolean(
        selectedRow &&
          selectedRow.kind === 'PARTITION' &&
          selectedRow.partitionRole !== 'MSR (Reserved)' &&
          !selectedRow.diskIsRemovable &&
          !selectedRow.diskWriteProtected
      );
      const canNew = Boolean(
        selectedRow &&
          selectedRow.kind === 'UNALLOCATED' &&
          !selectedRow.diskIsRemovable &&
          !selectedRow.diskWriteProtected &&
          selectedRow.totalSizeMB >= 16
      );
      const adjacentUnalloc =
        selectedDisk &&
        selectedRow &&
        selectedRow.kind === 'PARTITION' &&
        selectedRow.partitionId
          ? getAdjacentUnallocatedRight(selectedDisk, selectedRow.partitionId)
          : null;
      const canExtend = Boolean(
        selectedRow &&
          selectedRow.kind === 'PARTITION' &&
          selectedRow.partitionRole === 'Primary' &&
          !selectedRow.diskIsRemovable &&
          !selectedRow.diskWriteProtected &&
          adjacentUnalloc &&
          adjacentUnalloc.sizeMB >= 1
      );

      const gridY1 = tableY + tableH + 22;
      const gridY2 = gridY1 + 28;
      const colW = Math.floor(innerW / 4);
      const actions: Array<{
        kind: 'REFRESH' | 'DELETE' | 'FORMAT' | 'NEW' | 'LOAD_DRIVER' | 'EXTEND';
        label: string;
        under: number;
        col: number;
        row: number;
        disabled: boolean;
      }> = [
        { kind: 'REFRESH', label: 'Refresh', under: 0, col: 0, row: 0, disabled: false },
        { kind: 'DELETE', label: 'Delete', under: 0, col: 1, row: 0, disabled: !canDelete },
        { kind: 'FORMAT', label: 'Format', under: 0, col: 2, row: 0, disabled: !canFormat },
        { kind: 'NEW', label: 'New', under: 1, col: 3, row: 0, disabled: !canNew },
        { kind: 'LOAD_DRIVER', label: 'Load driver', under: 0, col: 0, row: 1, disabled: false },
        { kind: 'EXTEND', label: 'Extend', under: 1, col: 1, row: 1, disabled: !canExtend },
      ];

      ctx.font = '13px "Segoe UI", sans-serif';
      actions.forEach((act) => {
        const ax = cx + act.col * colW;
        const ay = act.row === 0 ? gridY1 : gridY2;
        this.drawActionIcon(ctx, act.kind, ax, ay - 12, act.disabled);
        drawMnemonicText(
          ctx,
          act.label,
          act.under,
          ax + 24,
          ay,
          act.disabled ? '#7a7a7a' : '#0066cc'
        );
      });

      // Authentic Validation Warning Triangle + Message below grid
      if (!validation.valid) {
        const wy = gridY2 + 24;
        ctx.fillStyle = '#f7cf39';
        ctx.strokeStyle = '#a67c10';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + 9, wy);
        ctx.lineTo(cx + 17, wy + 14);
        ctx.lineTo(cx + 1, wy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#222222';
        ctx.fillRect(cx + 8.3, wy + 4.5, 1.5, 4.8);
        ctx.fillRect(cx + 8.3, wy + 10.5, 1.5, 1.5);

        ctx.fillStyle = '#111111';
        ctx.font = '12.5px "Segoe UI", sans-serif';
        const warnLines = wrapTextLines(
          ctx,
          `${validation.summary} ${validation.details}`,
          innerW - 28,
          2
        );
        warnLines.forEach((ln, idx) => {
          ctx.fillText(ln, cx + 26, wy + 12 + idx * 17);
        });
      }

      // Plain-footer beveled Aero [Next] button
      this.drawAeroButton(
        ctx,
        dx + dw - 114,
        dy + dh - 44,
        88,
        26,
        'Next',
        0,
        !validation.valid
      );
      return;
    }

    if (snap.state === 'INSTALLATION') {
      ctx.fillStyle = '#003399';
      ctx.font = '21px "Segoe UI", sans-serif';
      ctx.fillText('Installing Windows', cx, cy + 12);
      ctx.fillStyle = '#444444';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Your PC will restart several times. This might take a while.', cx, cy + 40);

      snap.installer.stages.forEach((st, idx) => {
        const sy = cy + 88 + idx * 36;
        ctx.fillStyle =
          st.status === 'done' ? '#107c10' : st.status === 'active' ? '#003399' : '#666666';
        ctx.font = `${st.status === 'active' ? 'bold ' : ''}14px "Segoe UI", sans-serif`;
        const prefix = st.status === 'done' ? '✓  ' : st.status === 'active' ? '▸  ' : '   ';
        const suffix = st.status === 'active' ? ` (${st.progress}%)` : '';
        ctx.fillText(`${prefix}${st.label}${suffix}`, cx + 14, sy);
      });

      ctx.fillStyle = '#e6e6e6';
      ctx.fillRect(cx, cy + 302, innerW, 14);
      ctx.fillStyle = '#06b025';
      ctx.fillRect(cx, cy + 302, Math.round((innerW * totalPct) / 100), 14);
      return;
    }

    if (snap.state === 'INSTALL_RESTART') {
      ctx.fillStyle = '#003399';
      ctx.font = '21px "Segoe UI", sans-serif';
      ctx.fillText('Windows needs to restart to continue', cx, cy + 20);
      ctx.fillStyle = '#e6e6e6';
      ctx.fillRect(cx, cy + 72, innerW, 14);
      ctx.fillStyle = '#06b025';
      ctx.fillRect(cx, cy + 72, Math.round(innerW * 0.72), 14);
      this.drawAeroButton(ctx, dx + dw - 128, dy + dh - 38, 102, 26, 'Restart now', -1, false);
    }
  }

  private drawOobe(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    if (snap.state === 'OOBE_FINALIZATION') {
      const grad = ctx.createRadialGradient(640, 320, 40, 640, 360, 760);
      grad.addColorStop(0, '#0067b8');
      grad.addColorStop(1, '#004578');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '300 40px "Segoe UI", sans-serif';
      ctx.fillText("We're getting everything ready for you", VIRTUAL_W / 2, 315);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText("Don't turn off your PC", VIRTUAL_W / 2, 354);
      this.drawSpinnerDots(ctx, VIRTUAL_W / 2, 430, 18, 2.8);
      ctx.textAlign = 'left';
      return;
    }

    // Matching OobeScreens.tsx bg-[#005a9e] step layout
    ctx.fillStyle = '#005a9e';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const stepBadgeMap: Record<string, string> = {
      OOBE_REGION: 'Step 1 of 5 • Region',
      OOBE_KEYBOARD: 'Step 2 of 5 • Keyboard',
      OOBE_NETWORK: 'Step 3 of 5 • Network',
      OOBE_ACCOUNT: 'Step 4 of 5 • Account',
      OOBE_PRIVACY: 'Step 5 of 5 • Privacy',
    };
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('Windows 10 Setup · Out-Of-Box Experience', 46, 44);
    ctx.textAlign = 'right';
    ctx.fillText(stepBadgeMap[snap.state] ?? '', VIRTUAL_W - 46, 44);
    ctx.textAlign = 'left';

    const cx = 310;
    const cw = 660;
    const cy = 152;

    const titles: Record<string, string> = {
      OOBE_REGION: "Let's start with region. Is this right?",
      OOBE_KEYBOARD: 'Is this the right keyboard layout?',
      OOBE_NETWORK: "Let's connect you to a network",
      OOBE_ACCOUNT: 'Sign in with Microsoft or use a local account',
      OOBE_PRIVACY: 'Choose privacy settings for your device',
    };
    ctx.fillStyle = '#ffffff';
    ctx.font = '300 30px "Segoe UI", sans-serif';
    ctx.fillText(titles[snap.state] ?? 'Windows 10 Setup', cx, cy);

    // Interactive List / Card Box (#004578)
    const boxY = cy + 32;
    const boxH = 260;
    ctx.fillStyle = '#004578';
    ctx.fillRect(cx, boxY, cw, boxH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, boxY, cw, boxH);

    let items: string[] = [];
    let selectedItem = '';
    if (snap.state === 'OOBE_REGION') {
      items = ['United States', 'Indonesia', 'United Kingdom', 'Singapore', 'Australia', 'Canada'];
      selectedItem = snap.oobe.region;
    } else if (snap.state === 'OOBE_KEYBOARD') {
      items = ['US', 'United Kingdom', 'US-International', 'Indonesian', 'German', 'Japanese'];
      selectedItem = snap.oobe.keyboardLayout;
    } else if (snap.state === 'OOBE_NETWORK') {
      const eth = `Ethernet (${snap.hardware.networkAdapter})`;
      items = snap.bios.onboardLan
        ? [eth, 'Home-WiFi-5G', 'Lab-Network']
        : ['Home-WiFi-5G', 'Lab-Network'];
      selectedItem = snap.oobe.networkConnected
        ? snap.oobe.networkName.startsWith('Ethernet')
          ? eth
          : snap.oobe.networkName
        : '';
    } else if (snap.state === 'OOBE_ACCOUNT') {
      items = [
        `Offline / Local Account${snap.oobe.username ? ` (${snap.oobe.username})` : ''}`,
        'Microsoft Account',
      ];
      selectedItem = snap.oobe.accountType === 'MICROSOFT' ? items[1] : items[0];
    } else if (snap.state === 'OOBE_PRIVACY') {
      items = [
        `Location: ${snap.oobe.privacy.location ? 'On' : 'Off'}`,
        `Find My Device: ${snap.oobe.privacy.findMyDevice ? 'On' : 'Off'}`,
        `Diagnostic Data: ${snap.oobe.privacy.diagnosticData ? 'On' : 'Off'}`,
        `Tailored Experiences: ${snap.oobe.privacy.tailoredExperiences ? 'On' : 'Off'}`,
        `Advertising ID: ${snap.oobe.privacy.advertisingId ? 'On' : 'Off'}`,
      ];
    }

    items.forEach((item, idx) => {
      const ry = boxY + idx * 42;
      if (ry + 40 > boxY + boxH) return;
      const isSelected = item === selectedItem;
      if (isSelected) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 1, ry + 1, cw - 2, 40);
        ctx.fillStyle = '#005a9e';
        ctx.font = '600 15px "Segoe UI", sans-serif';
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(cx + 1, ry + 41, cw - 2, 1);
        ctx.fillStyle = '#ffffff';
        ctx.font = '15px "Segoe UI", sans-serif';
      }
      ctx.fillText(item, cx + 18, ry + 26);
    });

    // Bottom-right OOBE Primary Button (Yes / Next / Accept)
    const btnLabel =
      snap.state === 'OOBE_REGION' || snap.state === 'OOBE_KEYBOARD'
        ? 'Yes'
        : snap.state === 'OOBE_PRIVACY'
          ? 'Accept'
          : 'Next';
    const btnW = 104;
    const btnH = 38;
    const btnX = cx + cw - btnW;
    const btnY = boxY + boxH + 26;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.fillStyle = '#005a9e';
    ctx.font = '600 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(btnLabel, btnX + btnW / 2, btnY + 24);
    ctx.textAlign = 'left';
  }

  private drawLogin(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    // Matching WindowsLoginScreen.tsx radial dark-blue backdrop & light ray
    const grad = ctx.createRadialGradient(832, 324, 30, 832, 324, 920);
    grad.addColorStop(0, '#1d70b8');
    grad.addColorStop(0.42, '#0b3c73');
    grad.addColorStop(1, '#04172e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const ray = ctx.createLinearGradient(0, 0, VIRTUAL_W, VIRTUAL_H);
    ray.addColorStop(0.35, 'rgba(56, 189, 248, 0)');
    ray.addColorStop(0.52, 'rgba(56, 189, 248, 0.14)');
    ray.addColorStop(0.68, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = ray;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Centered Avatar Circle
    const avY = 264;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(VIRTUAL_W / 2, avY, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // User silhouette
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(VIRTUAL_W / 2, avY - 12, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(VIRTUAL_W / 2, avY + 34, 28, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Display Name
    ctx.fillStyle = '#ffffff';
    ctx.font = '30px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(snap.oobe.username || 'Admin', VIRTUAL_W / 2, 366);
    if (snap.oobe.accountType === 'MICROSOFT' && snap.oobe.microsoftEmail) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(snap.oobe.microsoftEmail, VIRTUAL_W / 2, 390);
    }

    if (snap.oobe.password) {
      const boxW = 300;
      const boxH = 38;
      const boxX = VIRTUAL_W / 2 - boxW / 2;
      const boxY = 408;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(boxX + boxW - 40, boxY, 40, boxH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.font = '15px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Password', boxX + 12, boxY + 24);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('→', boxX + boxW - 20, boxY + 24);
    } else {
      const btnW = 132;
      const btnH = 38;
      const btnX = VIRTUAL_W / 2 - btnW / 2;
      const btnY = 408;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(btnX, btnY, btnW, btnH);
      ctx.fillStyle = '#ffffff';
      ctx.font = '500 15px "Segoe UI", sans-serif';
      ctx.fillText('Sign in', VIRTUAL_W / 2, btnY + 24);
    }
    ctx.textAlign = 'left';
  }

  private drawHeroWallpaper(ctx: CanvasRenderingContext2D): void {
    // Exact coordinates & gradients from Win10HeroWallpaper SVG in Windows10Icons.tsx
    const sky = ctx.createLinearGradient(0, 108, VIRTUAL_W, 612);
    sky.addColorStop(0, '#12b6f8');
    sky.addColorStop(0.38, '#0c8fe6');
    sky.addColorStop(0.72, '#0c5ec9');
    sky.addColorStop(1, '#093c9c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const leftGlow = ctx.createRadialGradient(154, 230, 10, 154, 230, 560);
    leftGlow.addColorStop(0, 'rgba(67, 213, 255, 0.65)');
    leftGlow.addColorStop(0.6, 'rgba(18, 155, 232, 0.18)');
    leftGlow.addColorStop(1, 'rgba(12, 94, 201, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const winGlow = ctx.createRadialGradient(972, 331, 20, 972, 331, 340);
    winGlow.addColorStop(0, 'rgba(92, 214, 255, 0.55)');
    winGlow.addColorStop(0.55, 'rgba(27, 131, 232, 0.22)');
    winGlow.addColorStop(1, 'rgba(10, 70, 178, 0)');
    ctx.fillStyle = winGlow;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Upper sweeping Hero light beam
    const beamTop = ctx.createLinearGradient(1032, 238, 0, 0);
    beamTop.addColorStop(0, 'rgba(94, 215, 255, 0.45)');
    beamTop.addColorStop(0.65, 'rgba(38, 184, 245, 0.16)');
    beamTop.addColorStop(1, 'rgba(18, 182, 248, 0)');
    ctx.fillStyle = beamTop;
    ctx.beginPath();
    ctx.moveTo(1032, 238);
    ctx.lineTo(110, 0);
    ctx.lineTo(0, 0);
    ctx.lineTo(0, 165);
    ctx.lineTo(790, 342);
    ctx.closePath();
    ctx.fill();

    // Lower sweeping Hero light beam
    const beamBot = ctx.createLinearGradient(1032, 482, 0, 720);
    beamBot.addColorStop(0, 'rgba(78, 203, 255, 0.32)');
    beamBot.addColorStop(0.7, 'rgba(25, 152, 234, 0.10)');
    beamBot.addColorStop(1, 'rgba(12, 143, 230, 0)');
    ctx.fillStyle = beamBot;
    ctx.beginPath();
    ctx.moveTo(1032, 482);
    ctx.lineTo(790, 378);
    ctx.lineTo(0, 565);
    ctx.lineTo(0, 720);
    ctx.lineTo(175, 720);
    ctx.closePath();
    ctx.fill();

    // Perspective 4-pane glass Hero Window
    const paneGrad = ctx.createLinearGradient(795, 238, 1030, 481);
    paneGrad.addColorStop(0, 'rgba(156, 233, 255, 0.52)');
    paneGrad.addColorStop(1, 'rgba(53, 169, 242, 0.24)');

    const drawPane = (pts: Array<[number, number]>, strokeColor: string) => {
      ctx.fillStyle = paneGrad;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    drawPane(
      [
        [795, 274],
        [897, 258],
        [897, 355],
        [795, 356],
      ],
      'rgba(149, 235, 255, 0.72)'
    );
    drawPane(
      [
        [904, 257],
        [1030, 238],
        [1030, 354],
        [904, 355],
      ],
      'rgba(184, 243, 255, 0.82)'
    );
    drawPane(
      [
        [795, 363],
        [897, 364],
        [897, 461],
        [795, 445],
      ],
      'rgba(149, 235, 255, 0.68)'
    );
    drawPane(
      [
        [904, 364],
        [1030, 365],
        [1030, 481],
        [904, 462],
      ],
      'rgba(184, 243, 255, 0.78)'
    );
  }

  private drawEdgeSwirlIcon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    withShortcutArrow: boolean
  ): void {
    ctx.save();
    ctx.fillStyle = '#0f78d4';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Upper bright green-teal crest wave
    const topWave = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy);
    topWave.addColorStop(0, '#6ce68d');
    topWave.addColorStop(0.55, '#26c4b8');
    topWave.addColorStop(1, '#0e7ad8');
    ctx.fillStyle = topWave;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.05, Math.PI * 2.08);
    ctx.lineTo(cx + r * 0.2, cy);
    ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 1.1, true);
    ctx.closePath();
    ctx.fill();

    // Inner dark blue core
    ctx.fillStyle = '#083a82';
    ctx.beginPath();
    ctx.arc(cx - r * 0.1, cy + r * 0.1, r * 0.42, 0, Math.PI * 2);
    ctx.fill();

    if (withShortcutArrow) {
      const bx = cx - r;
      const by = cy + r - 12;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, 12, 12);
      ctx.strokeStyle = '#777777';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, 12, 12);
      ctx.strokeStyle = '#0066cc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 2.5, by + 9.5);
      ctx.lineTo(bx + 9, by + 3.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDesktopWindow(
    ctx: CanvasRenderingContext2D,
    win: WindowInstance,
    active: boolean,
    snap: SimulationStoreState
  ): void {
    const tbH = 40;
    const x = win.maximized ? 0 : Math.min(VIRTUAL_W - 140, Math.max(0, win.x));
    const y = win.maximized ? 0 : Math.min(VIRTUAL_H - tbH - 60, Math.max(0, win.y));
    const w = win.maximized ? VIRTUAL_W : Math.min(VIRTUAL_W - 12 - x, win.width);
    const h = win.maximized ? VIRTUAL_H - tbH : Math.min(VIRTUAL_H - tbH - 12 - y, win.height);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    ctx.strokeStyle = active ? '#0078d7' : '#7a7a7a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);

    // Title bar
    const titleH = 32;
    ctx.fillStyle = active ? '#ffffff' : '#f3f3f3';
    ctx.fillRect(x + 1, y + 1, w - 2, titleH - 1);
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(x + 1, y + titleH, w - 2, 1);

    ctx.fillStyle = active ? '#000000' : '#666666';
    ctx.font = '12px "Segoe UI", sans-serif';
    drawTruncated(ctx, win.title, x + 12, y + 20, Math.max(60, w - 135));

    // Window buttons (-, □, ×)
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + w - 104, y + 16);
    ctx.lineTo(x + w - 94, y + 16);
    ctx.stroke();
    ctx.strokeRect(x + w - 64, y + 11, 10, 10);
    ctx.beginPath();
    ctx.moveTo(x + w - 25, y + 11);
    ctx.lineTo(x + w - 15, y + 21);
    ctx.moveTo(x + w - 15, y + 11);
    ctx.lineTo(x + w - 25, y + 21);
    ctx.stroke();

    // App Interior Preview
    const bx = x + 1;
    const by = y + titleH + 1;
    const bw = w - 2;
    const bh = h - titleH - 2;

    if (win.id === 'edge') {
      // Browser tab bar + address bar + simulated Instagram @ersyadramadhan page
      ctx.fillStyle = '#dee4ea';
      ctx.fillRect(bx, by, bw, 32);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 8, by + 5, 200, 27);
      ctx.fillStyle = '#1f2937';
      ctx.font = '11.5px "Segoe UI", sans-serif';
      ctx.fillText('ersyadramadhan • Instagram', bx + 20, by + 23);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx, by + 32, bw, 38);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bx, by + 69, bw, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 92, by + 39, Math.max(120, bw - 140), 24);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(bx + 92, by + 39, Math.max(120, bw - 140), 24);
      ctx.fillStyle = '#334155';
      ctx.font = '11.5px "Segoe UI", sans-serif';
      ctx.fillText('https://www.instagram.com/ersyadramadhan/', bx + 104, by + 55);

      // Instagram profile layout preview inside browser body
      const contentY = by + 70;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, contentY, bw, Math.max(0, bh - 70));
      ctx.fillStyle = '#0f172a';
      ctx.font = 'italic bold 16px Georgia, serif';
      ctx.fillText('Instagram', bx + 28, contentY + 28);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bx, contentY + 42, bw, 1);

      const avCx = bx + 95;
      const avCy = contentY + 96;
      const igRing = ctx.createLinearGradient(avCx - 30, avCy + 30, avCx + 30, avCy - 30);
      igRing.addColorStop(0, '#facc15');
      igRing.addColorStop(0.5, '#ec4899');
      igRing.addColorStop(1, '#7c3aed');
      ctx.strokeStyle = igRing;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(avCx, avCy, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(avCx, avCy, 27, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.font = '600 17px "Segoe UI", sans-serif';
      ctx.fillText('ersyadramadhan', bx + 150, contentY + 86);
      ctx.fillStyle = '#0095f6';
      ctx.fillRect(bx + 298, contentY + 70, 74, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 11.5px "Segoe UI", sans-serif';
      ctx.fillText('Follow', bx + 317, contentY + 86);
      ctx.fillStyle = '#334155';
      ctx.font = '12.5px "Segoe UI", sans-serif';
      ctx.fillText('Ersyad Ramadhan · View on Instagram', bx + 150, contentY + 112);

      // 3-column post grid preview
      const gridY = contentY + 150;
      const tileW = Math.floor(Math.min(140, (bw - 96) / 3));
      const tileH = Math.max(40, Math.min(96, bh - (gridY - by) - 24));
      if (tileH > 24) {
        const swatches = ['#38bdf8', '#818cf8', '#f472b6'];
        swatches.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(bx + 36 + i * (tileW + 12), gridY, tileW, tileH);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#cbd5e1';
          ctx.strokeRect(bx + 36 + i * (tileW + 12), gridY, tileW, tileH);
        });
      }
    } else if (win.id === 'explorer') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx, by, 145, bh);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bx + 145, by, 1, bh);
      ctx.fillStyle = '#334155';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText('This PC', bx + 16, by + 28);
      ctx.fillText('Local Disk (C:)', bx + 170, by + 44);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(bx + 170, by + 56, 220, 14);
      ctx.fillStyle = '#0078d7';
      ctx.fillRect(bx + 170, by + 56, 52, 14);
    } else if (win.id === 'diskmgmt') {
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(bx, by, bw, 30);
      ctx.fillStyle = '#111827';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText('Disk Management: MidasForce SSD 256 GB (238.4 GB)', bx + 14, by + 20);
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(bx + 20, by + 60, bw - 40, 68);
      ctx.strokeStyle = '#2563eb';
      ctx.strokeRect(bx + 20, by + 60, bw - 40, 68);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText('Healthy (Boot, Page File, Primary Partition) · NTFS', bx + 34, by + 98);
    } else if (win.id === 'taskmgr') {
      ctx.fillStyle = '#111827';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.fillText('Performance: CPU / Memory / MidasForce SSD', bx + 18, by + 32);
      ctx.strokeStyle = '#0284c7';
      ctx.fillStyle = 'rgba(2, 132, 199, 0.12)';
      ctx.fillRect(bx + 18, by + 54, bw - 36, 95);
      ctx.strokeRect(bx + 18, by + 54, bw - 36, 95);
      ctx.fillStyle = '#0369a1';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText(
        `RAM: ${snap.hardware.ramGb}.0 GB DDR3-${snap.hardware.ramSpeedMhz}`,
        bx + 30,
        by + 84
      );
    } else {
      ctx.fillStyle = '#003399';
      ctx.font = '600 14px "Segoe UI", sans-serif';
      ctx.fillText(win.title, bx + 20, by + 36);
      ctx.fillStyle = '#4b5563';
      ctx.font = '12.5px "Segoe UI", sans-serif';
      ctx.fillText(`Microsoft ${snap.installer.edition}`, bx + 20, by + 64);
      ctx.fillText(`Host: DESKTOP-${snap.oobe.username || 'PC'}`, bx + 20, by + 88);
    }
  }

  private drawDesktop(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    desktopSnap?: DesktopScreenSnapshot
  ): void {
    // 1. Bright Light-Blue Windows 10 (1903-22H2) Hero Wallpaper
    this.drawHeroWallpaper(ctx);

    // 2. Authentic 2 fresh Windows 10 Desktop Icons (Recycle Bin & Microsoft Edge)
    // Recycle Bin glass bin
    const rx = 28;
    const ry = 20;
    ctx.fillStyle = 'rgba(133, 193, 238, 0.9)';
    ctx.strokeStyle = '#4f88ba';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx + 8, ry + 10);
    ctx.lineTo(rx + 36, ry + 10);
    ctx.lineTo(rx + 33, ry + 39);
    ctx.lineTo(rx + 11, ry + 39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d7ecfb';
    ctx.beginPath();
    ctx.ellipse(rx + 22, ry + 10, 14, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Recycle Bin', rx + 22, ry + 56);

    // Microsoft Edge swirl icon + shortcut arrow badge
    this.drawEdgeSwirlIcon(ctx, rx + 22, ry + 106, 19, true);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Microsoft Edge', rx + 22, ry + 140);
    ctx.textAlign = 'left';

    // 3. Render Open Desktop Windows in z-order (Edge Instagram, Explorer, Disk Mgmt, etc.)
    const openWindows = (desktopSnap?.windows ?? [])
      .filter((w) => !w.minimized)
      .sort((a, b) => a.zIndex - b.zIndex);
    const activeWindowId = desktopSnap?.activeWindowId ?? null;
    for (const win of openWindows) {
      this.drawDesktopWindow(ctx, win, win.id === activeWindowId, snap);
    }

    // 4. Optional Start Menu Overlay when open
    const tbH = 40;
    const tbY = VIRTUAL_H - tbH;
    if (desktopSnap?.startMenuOpen) {
      const smW = 520;
      const smH = 420;
      const smY = tbY - smH;
      ctx.fillStyle = 'rgba(31, 31, 31, 0.96)';
      ctx.fillRect(0, smY, smW, smH);
      ctx.strokeStyle = '#3a3a3a';
      ctx.strokeRect(0, smY, smW, smH);
      ctx.fillStyle = '#161616';
      ctx.fillRect(0, smY, 48, smH);
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText(snap.oobe.username || 'Admin', 64, smY + 26);
      ['Microsoft Edge', 'File Explorer', 'Microsoft Store', 'Mail', 'Disk Management', 'Task Manager', 'Settings'].forEach(
        (appName, idx) => {
          ctx.fillStyle = '#e5e7eb';
          ctx.fillText(appName, 64, smY + 58 + idx * 28);
        }
      );
      ctx.fillStyle = '#0078d7';
      ctx.fillRect(256, smY + 34, 114, 78);
      ctx.fillStyle = '#005a9e';
      ctx.fillRect(380, smY + 34, 114, 78);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(256, smY + 122, 114, 78);
      ctx.fillStyle = '#107c10';
      ctx.fillRect(380, smY + 122, 114, 78);
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText('Microsoft Edge', 266, smY + 98);
      ctx.fillText('File Explorer', 390, smY + 98);
      ctx.fillText('Disk Mgmt', 266, smY + 186);
      ctx.fillText('Task Manager', 390, smY + 186);
    }

    // 5. Night Light Warm Tint
    if (desktopSnap?.nightLight) {
      ctx.fillStyle = 'rgba(255, 147, 41, 0.15)';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    }

    // 6. Authentic Windows 10 Taskbar (40px height)
    ctx.fillStyle = 'rgba(13, 17, 23, 0.96)';
    ctx.fillRect(0, tbY, VIRTUAL_W, tbH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, tbY, VIRTUAL_W, 1);

    // Start Button
    if (desktopSnap?.startMenuOpen) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(0, tbY, 44, tbH);
    }
    this.drawWindowsLogo(ctx, 22, tbY + 20, 16, '#ffffff');

    // White Search Box ("Type here to search")
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(44, tbY + 1, 224, tbH - 1);
    ctx.strokeStyle = '#444444';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(62, tbY + 19, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(65.5, tbY + 22.5);
    ctx.lineTo(69.5, tbY + 26.5);
    ctx.stroke();
    ctx.fillStyle = '#555555';
    ctx.font = '12.5px "Segoe UI", sans-serif';
    ctx.fillText('Type here to search', 78, tbY + 25);

    // Cortana Ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(286, tbY + 20, 6.5, 0, Math.PI * 2);
    ctx.stroke();

    // Task View Icon
    ctx.lineWidth = 1.3;
    ctx.strokeRect(314, tbY + 12, 9, 9);
    ctx.strokeRect(325, tbY + 12, 4.5, 9);

    // Pinned Taskbar Icons (Edge, Explorer, Store, Mail) + Open Indicator Bars
    const pinned: Array<{ id: DesktopAppId; x: number }> = [
      { id: 'edge', x: 356 },
      { id: 'explorer', x: 400 },
      { id: 'store', x: 444 },
      { id: 'mail', x: 488 },
    ];
    pinned.forEach(({ id, x: cx }) => {
      const wOpen = (desktopSnap?.windows ?? []).some((w) => w.id === id);
      const isFocused = activeWindowId === id;
      if (isFocused) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(cx - 22, tbY, 44, tbH);
      }
      if (id === 'edge') {
        this.drawEdgeSwirlIcon(ctx, cx, tbY + 20, 10, false);
      } else if (id === 'explorer') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 10, tbY + 12, 20, 15);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(cx - 7, tbY + 23, 14, 3);
      } else if (id === 'store') {
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(cx - 8, tbY + 13, 16, 14);
        ctx.fillStyle = '#f25022';
        ctx.fillRect(cx - 4, tbY + 16, 3.5, 3.5);
        ctx.fillStyle = '#7fba00';
        ctx.fillRect(cx + 0.5, tbY + 16, 3.5, 3.5);
        ctx.fillStyle = '#00a4ef';
        ctx.fillRect(cx - 4, tbY + 20.5, 3.5, 3.5);
        ctx.fillStyle = '#ffb900';
        ctx.fillRect(cx + 0.5, tbY + 20.5, 3.5, 3.5);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 9, tbY + 13, 18, 13);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 9, tbY + 13);
        ctx.lineTo(cx, tbY + 21);
        ctx.lineTo(cx + 9, tbY + 13);
        ctx.stroke();
      }
      if (wOpen) {
        ctx.fillStyle = isFocused ? '#76b9ed' : 'rgba(255,255,255,0.6)';
        ctx.fillRect(cx - 18, tbY + tbH - 2.5, 36, 2.5);
      }
    });

    // Extra open non-pinned apps in taskbar
    const extraApps = (desktopSnap?.windows ?? []).filter(
      (w) => !['edge', 'explorer', 'store', 'mail'].includes(w.id)
    );
    extraApps.slice(0, 3).forEach((w, idx) => {
      const ax = 516 + idx * 104;
      const isFocused = activeWindowId === w.id;
      if (isFocused) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(ax, tbY, 98, tbH);
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '11px "Segoe UI", sans-serif';
      drawTruncated(ctx, w.title, ax + 8, tbY + 24, 82);
      ctx.fillStyle = isFocused ? '#76b9ed' : 'rgba(255,255,255,0.6)';
      ctx.fillRect(ax + 4, tbY + tbH - 2.5, 90, 2.5);
    });

    // Right System Tray: Weather + Chevron + Ethernet + Volume + 12-hour Clock/Date + Action Center + Show Desktop
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(VIRTUAL_W - 284, tbY + 20, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11.5px "Segoe UI", sans-serif';
    ctx.fillText('30°C Sunny', VIRTUAL_W - 270, tbY + 24);

    // Chevron ^
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(VIRTUAL_W - 196, tbY + 22);
    ctx.lineTo(VIRTUAL_W - 192, tbY + 17);
    ctx.lineTo(VIRTUAL_W - 188, tbY + 22);
    ctx.stroke();

    // Ethernet status icon
    const netUp = snap.oobe.networkConnected && snap.bios.onboardLan;
    ctx.strokeStyle = netUp ? '#ffffff' : '#f87171';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(VIRTUAL_W - 172, tbY + 13, 11, 8);
    ctx.beginPath();
    ctx.moveTo(VIRTUAL_W - 166.5, tbY + 21);
    ctx.lineTo(VIRTUAL_W - 166.5, tbY + 25);
    ctx.stroke();

    // Speaker icon
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(VIRTUAL_W - 144, tbY + 16, 4, 8);
    ctx.beginPath();
    ctx.moveTo(VIRTUAL_W - 140, tbY + 16);
    ctx.lineTo(VIRTUAL_W - 135, tbY + 12);
    ctx.lineTo(VIRTUAL_W - 135, tbY + 28);
    ctx.lineTo(VIRTUAL_W - 140, tbY + 24);
    ctx.closePath();
    ctx.fill();

    // 12-hour Clock & M/D/YYYY Date
    const clockRaw = desktopSnap?.clockDisplay ?? snap.bios.systemTime.slice(0, 5);
    const formattedClock = format12HourClock(clockRaw);
    const formattedDate = formatShortUsDate(snap.bios.systemDate);
    ctx.fillStyle = '#ffffff';
    ctx.font = '11.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(formattedClock, VIRTUAL_W - 82, tbY + 17);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10.5px "Segoe UI", sans-serif';
    ctx.fillText(formattedDate, VIRTUAL_W - 82, tbY + 32);
    ctx.textAlign = 'left';

    // Action Center speech bubble
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(VIRTUAL_W - 34, tbY + 13, 13, 10);

    // Show Desktop sliver
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(VIRTUAL_W - 6, tbY, 1, tbH);
  }

  private drawError(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const code = snap.errorRecovery?.code ?? 'NO_BOOTABLE_DEVICE';
    const isBootMgr =
      code === 'BOOTMGR_CORRUPT' ||
      code === 'UEFI_MBR_MISMATCH' ||
      code === 'LEGACY_GPT_MISMATCH';

    if (isBootMgr) {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, VIRTUAL_W, 30);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 18px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Windows Boot Manager', VIRTUAL_W / 2, 22);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#c8c8c8';
      ctx.font = '18px Consolas, monospace';
      ctx.fillText(
        'Windows failed to start. A recent hardware or software change might be the cause.',
        42,
        82
      );
      ctx.fillText(
        `File: ${code === 'UEFI_MBR_MISMATCH' ? '\\EFI\\Microsoft\\Boot\\BCD' : '\\Boot\\BCD'}`,
        42,
        142
      );
      ctx.fillText(
        `Status: ${code === 'BOOTMGR_CORRUPT' ? '0xc000000f' : '0xc000000e'}`,
        42,
        172
      );

      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, VIRTUAL_H - 30, VIRTUAL_W, 30);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 17px Consolas, monospace';
      ctx.fillText('ENTER=Continue', 36, VIRTUAL_H - 9);
      ctx.textAlign = 'right';
      ctx.fillText('ESC=Exit', VIRTUAL_W - 36, VIRTUAL_H - 9);
      ctx.textAlign = 'left';
      return;
    }

    ctx.fillStyle = '#d4d4d4';
    ctx.font = '19px Consolas, monospace';
    let y = 56;

    if (code === 'PXE_E61') {
      ctx.fillText('Intel UNDI, PXE-2.1 (build 083)', 40, y);
      ctx.fillText('Realtek PCIe GBE Family Controller Series v2.59', 40, y + 28);
      ctx.fillText('PXE-E61: Media test failure, check cable.', 40, y + 72);
      ctx.fillText('PXE-M0F: Exiting Realtek PXE ROM.', 40, y + 100);
      y += 148;
    }

    ctx.fillText('Reboot and Select proper Boot device', 40, y);
    ctx.fillText('or Insert Boot Media in selected Boot device and press a key_', 40, y + 28);
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      entry.texture.dispose();
    }
    this.entries.clear();
  }
}
