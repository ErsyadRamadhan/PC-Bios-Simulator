import * as THREE from 'three';
import { buildDiskTableRows, formatSizeMB } from '../engine/diskEngine';
import {
  WINDOWS_EDITIONS,
  buildBootMenuEntries,
  getCpuSpec,
  isDiskPhysicallyConnected,
} from '../engine/hardware';
import {
  clearBiosScreenSnapshot,
  getBiosScreenSnapshot,
  type BiosScreenSnapshot,
  type BiosViewTab,
} from '../store/biosScreenSync';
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

function buildFallbackBiosSnapshot(snap: SimulationStoreState): BiosScreenSnapshot {
  const cpu = getCpuSpec(snap.hardware.cpuId);
  const ssd = snap.disks.find((d) => d.key === 'disk-0');
  const usb = snap.disks.find((d) => d.isRemovable);
  const ssdConnected = isDiskPhysicallyConnected(ssd, snap.hardware, snap.bios);
  const usbConnected = isDiskPhysicallyConnected(usb, snap.hardware, snap.bios);

  return {
    activeTab: 'Main',
    submenu: null,
    sectionTitle: 'System Overview',
    selectedIndex: 0,
    rows: [
      { label: 'System Time', value: `[${snap.bios.systemTime}]` },
      { label: 'System Date', value: `[${snap.bios.systemDate}]` },
      { label: 'BIOS Vendor', value: snap.hardware.biosVendor, readonly: true },
      { label: 'BIOS Version', value: snap.hardware.biosVersion, readonly: true },
      { label: 'BIOS ID', value: snap.hardware.biosId, readonly: true },
      { label: 'Processor Type', value: cpu.name, readonly: true },
      { label: 'Processor Speed', value: `${cpu.clockGhz.toFixed(2)} GHz`, readonly: true },
      {
        label: 'Installed Memory',
        value: `${snap.hardware.ramGb * 1024} MB (DDR3-${snap.hardware.ramSpeedMhz})`,
        readonly: true,
      },
      {
        label: '► Primary SATA Device',
        value: ssdConnected && ssd ? `[${ssd.model}]` : '[Not Detected]',
      },
      {
        label: 'USB Device Information',
        value: usbConnected && usb ? `${usb.model} (16 GB)` : 'None Detected',
        readonly: true,
      },
    ],
    helpTitle: 'System Time',
    helpText: 'Use [Enter] to edit system time (HH:MM:SS).',
    shortcutActionLine: 'Enter  Select',
    statusMsg: '',
    rev: 0,
  };
}

export class MonitorTextureManager {
  private entries = new Map<WorkstationId, ScreenEntry>();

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

    const biosSnap = snap.state === 'BIOS_SETUP' ? getBiosScreenSnapshot(pcId) : undefined;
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
      snap.hardware.connections.monitorConnected ? 1 : 0,
      snap.hardware.connections.ssdSataDataConnected ? 1 : 0,
      snap.hardware.connections.ssdSataPowerConnected ? 1 : 0,
      snap.hardware.connections.keyboardConnected ? 1 : 0,
      snap.hardware.cpuId,
      snap.hardware.ramGb,
      snap.bios.bootMode,
      snap.bios.bootOrder.join(','),
      snap.bios.sataControllerEnabled ? snap.bios.sataMode : 'OFF',
      snap.bios.systemTime.slice(0, 5),
      snap.bios.systemDate,
      disksSig,
      snap.installer.setupSubStep,
      snap.installer.edition,
      stagesSig,
      snap.oobe.region,
      snap.oobe.keyboardLayout,
      snap.oobe.username,
      snap.errorRecovery?.code ?? '',
      biosSnap?.rev ?? 0,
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

    if (snap.state === 'OFF') {
      this.drawOff(ctx);
    } else if (!snap.hardware.connections.monitorConnected) {
      this.drawNoSignal(ctx, pcId, snap.state);
    } else if (
      snap.state === 'POWERING_ON' ||
      snap.state === 'BIOS_POST' ||
      snap.state === 'DEVICE_DETECTION' ||
      snap.state === 'POST_INSTALL_BOOT'
    ) {
      this.drawPost(ctx, snap);
    } else if (snap.state === 'BIOS_SETUP') {
      this.drawBiosSetup(ctx, snap, biosSnap ?? buildFallbackBiosSnapshot(snap));
    } else if (snap.state === 'BOOT_MENU') {
      this.drawBootMenu(ctx, snap);
    } else if (
      snap.state === 'USB_BOOT' ||
      snap.state === 'WINDOWS_FIRST_BOOT' ||
      snap.state === 'WINDOWS_STARTUP'
    ) {
      this.drawWindowsBootLogo(ctx, snap.state);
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
      this.drawWindowsSetup(ctx, snap, totalPct);
    } else if (
      snap.state === 'OOBE_REGION' ||
      snap.state === 'OOBE_KEYBOARD' ||
      snap.state === 'OOBE_NETWORK' ||
      snap.state === 'OOBE_ACCOUNT' ||
      snap.state === 'OOBE_PRIVACY' ||
      snap.state === 'OOBE_FINALIZATION' ||
      snap.state === 'SHUTDOWN'
    ) {
      this.drawOobe(ctx, snap);
    } else if (snap.state === 'WINDOWS_LOGIN' || snap.state === 'WINDOWS_DESKTOP') {
      this.drawDesktop(ctx, snap, snap.state === 'WINDOWS_LOGIN');
    } else {
      this.drawError(ctx, snap);
    }

    tex.needsUpdate = true;
  }

  private drawOff(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#040507';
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
    ctx.fillText(`No Video Signal — ${pcId} Monitor Cable Disconnected`, VIRTUAL_W / 2, 354);
    ctx.fillStyle = '#9aa3b2';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText(
      `The PC is powered on (${state}), but the display cable to the monitor is unplugged.`,
      VIRTUAL_W / 2,
      388
    );
    ctx.textAlign = 'left';
  }

  private drawPost(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    const cpu = getCpuSpec(snap.hardware.cpuId);
    const ssd = snap.disks.find((d) => d.key === 'disk-0');
    const usb = snap.disks.find((d) => d.isRemovable);
    const ssdConnected = isDiskPhysicallyConnected(ssd, snap.hardware, snap.bios);
    const usbConnected = isDiskPhysicallyConnected(usb, snap.hardware, snap.bios);
    const threads = snap.bios.hyperThreading ? cpu.threads : cpu.cores;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Top AMI header
    ctx.fillStyle = '#aa0000';
    ctx.fillRect(36, 30, 52, 26);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 30, 52, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Consolas, monospace';
    ctx.fillText('AMI', 48, 49);

    ctx.font = 'bold 18px Consolas, monospace';
    ctx.fillText(`AMIBIOS (C) 2007 ${snap.hardware.biosVendor}`, 102, 49);

    ctx.fillStyle = '#a3a3a3';
    ctx.font = '17px Consolas, monospace';
    ctx.fillText(
      `${snap.hardware.motherboard} ACPI BIOS Revision ${snap.hardware.biosVersion}`,
      36,
      78
    );
    ctx.fillStyle = '#808080';
    ctx.font = '15px Consolas, monospace';
    ctx.fillText(`BIOS ID: ${snap.hardware.biosId}`, 36, 102);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#facc15';
    ctx.font = '15px Consolas, monospace';
    ctx.fillText('American Megatrends', VIRTUAL_W - 36, 48);
    ctx.fillStyle = '#a3a3a3';
    ctx.fillText(`CMOS / POST ${snap.hardware.biosVersion}`, VIRTUAL_W - 36, 70);
    ctx.textAlign = 'left';

    // CPU & RAM
    ctx.font = '17px Consolas, monospace';
    ctx.fillStyle = '#c8c8c8';
    ctx.fillText(
      `CPU : ${cpu.name} @ ${cpu.clockGhz.toFixed(2)}GHz (${cpu.cores}C/${threads}T)`,
      36,
      152
    );
    ctx.fillText(`Speed : ${cpu.clockGhz.toFixed(2)} GHz • GPU : ${snap.hardware.gpu}`, 36, 180);
    ctx.fillText(
      `Memory Testing : ${snap.hardware.ramGb * 1024}MB OK  (DDR3-${snap.hardware.ramSpeedMhz} Dual-Channel Mode)`,
      36,
      208
    );

    // Storage & USB
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      `SATA Controller [${snap.bios.sataControllerEnabled ? snap.bios.sataMode : 'Disabled'}] ...`,
      36,
      262
    );
    ctx.fillStyle = ssdConnected ? '#ffffff' : '#ff5555';
    ctx.fillText(
      `  Primary SATA Device : ${ssdConnected && ssd ? `${ssd.model} (SATA III)` : 'Not Detected'}`,
      36,
      290
    );
    ctx.fillStyle = '#c8c8c8';
    ctx.fillText(
      `  CD-ROM / DVD Drive  : ${snap.hardware.opticalAttached && snap.bios.sataControllerEnabled ? snap.hardware.opticalDrive : 'Not Detected'}`,
      36,
      318
    );

    ctx.fillText(
      `Initializing USB Controllers .. ${snap.bios.usbControllerEnabled ? 'Done.' : 'Disabled.'}`,
      36,
      368
    );
    ctx.fillStyle = usbConnected ? '#ffff55' : '#737373';
    ctx.fillText(
      `  USB Mass Storage : ${usbConnected && usb ? 'SanDisk USB (16 GB)' : 'None'}`,
      36,
      396
    );
    ctx.fillStyle = snap.hardware.connections.keyboardConnected ? '#ffffff' : '#ff5555';
    ctx.fillText(
      `  Keyboard : ${snap.hardware.connections.keyboardConnected ? 'Detected' : 'Keyboard Error or No Keyboard Present'}`,
      36,
      424
    );

    ctx.fillStyle = '#55ffff';
    ctx.fillText(
      `Boot Mode : ${snap.bios.bootMode} • 1st Boot Device : ${snap.bios.bootOrder[0]}`,
      36,
      478
    );

    // Bottom prompt
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(36, 654);
    ctx.lineTo(VIRTUAL_W - 36, 654);
    ctx.stroke();

    ctx.fillStyle = '#d4d4d4';
    ctx.font = '16px Consolas, monospace';
    ctx.fillText('Press DEL to run Setup, F8 or F11 for BBS POPUP Boot Menu', 36, 686);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText(snap.hardware.biosId, VIRTUAL_W - 36, 686);
    ctx.textAlign = 'left';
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
      if (isActive) {
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(tabX, tabBarY + 2, boxW, tabBarH - 2);
        ctx.fillStyle = '#0000aa';
      } else {
        ctx.fillStyle = '#c0c0c0';
      }
      ctx.fillText(tab, tabX + 20, tabBarY + 24);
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

    const rowStartY = panelY + 54;
    const rowHeight = 36;
    const visibleRows = view.rows.slice(0, 14);
    for (let i = 0; i < visibleRows.length; i += 1) {
      const row = visibleRows[i];
      const ry = rowStartY + i * (rowHeight + 4);
      if (ry + rowHeight > panelY + panelH - 8) break;

      const isSelected = i === view.selectedIndex;
      if (isSelected) {
        ctx.fillStyle = '#000080';
        ctx.fillRect(leftX, ry, leftW, rowHeight);
      }

      ctx.font = `${isSelected ? 'bold ' : ''}18px Consolas, monospace`;
      ctx.fillStyle = isSelected ? '#ffffff' : row.readonly ? '#333333' : '#0000aa';

      const valWidth = row.value ? ctx.measureText(row.value).width + 24 : 0;
      drawTruncated(ctx, row.label, leftX + 12, ry + 24, Math.max(120, leftW - valWidth - 16));

      if (row.value) {
        ctx.textAlign = 'right';
        ctx.font = `${isSelected || !row.readonly ? 'bold ' : ''}18px Consolas, monospace`;
        ctx.fillStyle = isSelected ? '#ffff55' : '#000000';
        ctx.fillText(row.value, leftX + leftW - 12, ry + 24);
        ctx.textAlign = 'left';
      }
    }

    // 5. Right Column: Item Help (top) + AMI Shortcut Legend (bottom)
    const rightX = splitX + 18;
    const rightW = panelX + panelW - rightX - 16;

    ctx.fillStyle = '#000080';
    ctx.font = 'bold 17px Consolas, monospace';
    drawTruncated(ctx, view.helpTitle, rightX, panelY + 30, rightW);
    ctx.fillStyle = '#808080';
    ctx.fillRect(rightX, panelY + 40, rightW, 1);

    ctx.fillStyle = '#000080';
    ctx.font = '16px Consolas, monospace';
    const helpLines = wrapTextLines(ctx, view.helpText, rightW, 8);
    helpLines.forEach((line, idx) => {
      ctx.fillText(line, rightX, panelY + 66 + idx * 24);
    });

    const shortcuts = [
      '←→     Select Screen',
      '↑↓     Select Item',
      view.shortcutActionLine,
      'F1     General Help',
      'F9     Load Defaults',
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

  private drawBootMenu(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    const entries = buildBootMenuEntries(snap.disks, snap.hardware, snap.bios);
    const boxW = 580;
    const boxH = Math.max(250, 148 + (entries.length + 1) * 38);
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
      const selected = idx === 0;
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

    ctx.fillStyle = '#ffff55';
    ctx.font = '17px Consolas, monospace';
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
    const gap = Math.max(2, Math.round(size * 0.08));
    const pane = Math.round((size - gap) / 2);
    const x0 = Math.round(cx - size / 2);
    const y0 = Math.round(cy - size / 2);
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, pane, pane);
    ctx.fillRect(x0 + pane + gap, y0, pane, pane);
    ctx.fillRect(x0, y0 + pane + gap, pane, pane);
    ctx.fillRect(x0 + pane + gap, y0 + pane + gap, pane, pane);
  }

  private drawWindowsBootLogo(ctx: CanvasRenderingContext2D, state: string): void {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    this.drawWindowsLogo(ctx, VIRTUAL_W / 2, 275, 112);

    // Static dot ring representing spinner
    const ringCy = 460;
    const ringR = 20;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + i * 0.55;
      ctx.beginPath();
      ctx.arc(
        VIRTUAL_W / 2 + Math.cos(angle) * ringR,
        ringCy + Math.sin(angle) * ringR,
        3,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      state === 'WINDOWS_FIRST_BOOT'
        ? 'Getting devices ready...'
        : state === 'USB_BOOT'
          ? 'Loading Windows Setup files...'
          : 'Starting Windows',
      VIRTUAL_W / 2,
      530
    );
    ctx.textAlign = 'left';
  }

  private drawWindowsSetup(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    totalPct: number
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

    // Authentic radial blue Setup backdrop
    const grad = ctx.createRadialGradient(640, 250, 40, 640, 360, 760);
    grad.addColorStop(0, '#233b86');
    grad.addColorStop(0.52, '#16245e');
    grad.addColorStop(1, '#0e1640');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Centered 680x510 white Windows Setup dialog
    const dw = 680;
    const dh = 510;
    const dx = Math.round((VIRTUAL_W - dw) / 2);
    const dy = Math.round((VIRTUAL_H - dh) / 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = '#005a9e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dx, dy, dw, dh);

    // Dialog title bar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx, dy, dw, 34);
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(dx, dy + 34, dw, 1);
    this.drawWindowsLogo(ctx, dx + 22, dy + 17, 14, '#0078d7');
    ctx.fillStyle = '#111111';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText('Windows Setup', dx + 38, dy + 22);

    // Footer strip
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(dx + 1, dy + dh - 50, dw - 2, 49);
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(dx + 1, dy + dh - 50, dw - 2, 1);

    const cx = dx + 34;
    const cy = dy + 72;

    if (snap.state === 'WINDOWS_SETUP') {
      if (snap.installer.setupSubStep === 'STARTING') {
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

      if (snap.installer.setupSubStep === 'INSTALL_NOW') {
        this.drawWindowsLogo(ctx, VIRTUAL_W / 2 - 80, dy + 175, 42, '#0078d7');
        ctx.fillStyle = '#0078d7';
        ctx.font = '300 34px "Segoe UI", sans-serif';
        ctx.fillText('Windows 10', VIRTUAL_W / 2 - 44, dy + 188);
        ctx.fillStyle = '#e1e1e1';
        ctx.strokeStyle = '#0078d7';
        ctx.lineWidth = 2;
        ctx.fillRect(VIRTUAL_W / 2 - 75, dy + 245, 150, 38);
        ctx.strokeRect(VIRTUAL_W / 2 - 75, dy + 245, 150, 38);
        ctx.fillStyle = '#000000';
        ctx.font = '14px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Install now', VIRTUAL_W / 2, dy + 269);
        ctx.textAlign = 'left';
        return;
      }

      this.drawWindowsLogo(ctx, cx + 18, cy + 4, 28, '#0078d7');
      ctx.fillStyle = '#0078d7';
      ctx.font = '300 28px "Segoe UI", sans-serif';
      ctx.fillText('Windows 10', cx + 44, cy + 14);
      const fields = [
        ['Language to install:', snap.installer.language],
        ['Time and currency format:', snap.installer.timeCurrency],
        ['Keyboard or input method:', snap.installer.keyboardMethod],
      ];
      ctx.font = '14px "Segoe UI", sans-serif';
      fields.forEach(([lbl, val], i) => {
        const fy = cy + 68 + i * 54;
        ctx.fillStyle = '#333333';
        ctx.fillText(lbl, cx, fy);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#adadad';
        ctx.lineWidth = 1;
        ctx.fillRect(cx + 215, fy - 18, 360, 28);
        ctx.strokeRect(cx + 215, fy - 18, 360, 28);
        ctx.fillStyle = '#000000';
        ctx.fillText(val, cx + 225, fy + 1);
      });
    } else if (snap.state === 'ACTIVATION') {
      ctx.fillStyle = '#003399';
      ctx.font = '22px "Segoe UI", sans-serif';
      ctx.fillText('Activate Windows', cx, cy + 12);
      ctx.fillStyle = '#333333';
      ctx.font = '13.5px "Segoe UI", sans-serif';
      ctx.fillText('If this is the first time installing Windows on this PC, enter a valid product key.', cx, cy + 46);
      ctx.strokeStyle = '#7a7a7a';
      ctx.strokeRect(cx, cy + 72, 420, 32);
      ctx.fillStyle = '#666666';
      ctx.fillText(snap.installer.productKey || 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', cx + 10, cy + 93);
      ctx.fillStyle = '#0066cc';
      ctx.fillText("I don't have a product key", cx, dy + dh - 20);
    } else if (snap.state === 'EDITION_SELECTION') {
      ctx.fillStyle = '#003399';
      ctx.font = '21px "Segoe UI", sans-serif';
      ctx.fillText('Select the operating system you want to install', cx, cy + 10);
      ctx.strokeStyle = '#cccccc';
      ctx.strokeRect(cx, cy + 32, dw - 68, 280);
      ctx.fillStyle = '#f3f3f3';
      ctx.fillRect(cx + 1, cy + 33, dw - 70, 28);
      ctx.fillStyle = '#333333';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Operating system', cx + 12, cy + 52);
      ctx.fillText('Architecture', cx + 360, cy + 52);
      WINDOWS_EDITIONS.forEach((ed, idx) => {
        const ry = cy + 62 + idx * 32;
        const selected = ed.name === snap.installer.edition;
        if (selected) {
          ctx.fillStyle = '#0078d7';
          ctx.fillRect(cx + 1, ry, dw - 70, 30);
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = '#111111';
        }
        ctx.fillText(ed.name, cx + 12, ry + 20);
        ctx.fillText(ed.architecture, cx + 360, ry + 20);
      });
    } else if (snap.state === 'LICENSE') {
      ctx.fillStyle = '#003399';
      ctx.font = '21px "Segoe UI", sans-serif';
      ctx.fillText('Applicable notices and license terms', cx, cy + 10);
      ctx.strokeStyle = '#bcbcbc';
      ctx.strokeRect(cx, cy + 32, dw - 68, 290);
      ctx.fillStyle = '#222222';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('MICROSOFT SOFTWARE LICENSE TERMS', cx + 14, cy + 60);
      ctx.fillText('WINDOWS OPERATING SYSTEM', cx + 14, cy + 82);
    } else if (snap.state === 'INSTALLATION_TYPE') {
      ctx.fillStyle = '#003399';
      ctx.font = '21px "Segoe UI", sans-serif';
      ctx.fillText('Which type of installation do you want?', cx, cy + 10);
      ctx.strokeStyle = '#bcbcbc';
      ctx.strokeRect(cx, cy + 36, dw - 68, 120);
      ctx.strokeStyle = '#0078d7';
      ctx.strokeRect(cx, cy + 174, dw - 68, 120);
      ctx.fillStyle = '#003399';
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText('Upgrade: Install Windows and keep files, settings, and applications', cx + 18, cy + 72);
      ctx.fillText('Custom: Install Windows only (advanced)', cx + 18, cy + 210);
    } else if (snap.state === 'DISK_SELECTION' || snap.state === 'PARTITION_MANAGEMENT') {
      ctx.fillStyle = '#003399';
      ctx.font = '21px "Segoe UI", sans-serif';
      ctx.fillText('Where do you want to install Windows?', cx, cy + 10);

      const rows = buildDiskTableRows(snap.disks, snap.hardware, snap.bios);
      ctx.strokeStyle = '#bcbcbc';
      ctx.strokeRect(cx, cy + 30, dw - 68, 250);
      ctx.fillStyle = '#f3f3f3';
      ctx.fillRect(cx + 1, cy + 31, dw - 70, 28);
      ctx.fillStyle = '#333333';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Name', cx + 12, cy + 50);
      ctx.fillText('Total size', cx + 310, cy + 50);
      ctx.fillText('Free space', cx + 415, cy + 50);
      ctx.fillText('Type', cx + 520, cy + 50);

      rows.slice(0, 6).forEach((row, idx) => {
        const ry = cy + 60 + idx * 32;
        const selected = idx === rows.length - 1;
        if (selected) {
          ctx.fillStyle = '#cce8ff';
          ctx.fillRect(cx + 1, ry, dw - 70, 30);
        }
        ctx.fillStyle = '#111111';
        drawTruncated(ctx, row.name, cx + 12, ry + 20, 288);
        ctx.fillText(formatSizeMB(row.totalSizeMB), cx + 310, ry + 20);
        ctx.fillText(formatSizeMB(row.freeSpaceMB), cx + 415, ry + 20);
        ctx.fillText(row.typeLabel, cx + 520, ry + 20);
      });

      ctx.fillStyle = '#003399';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Refresh    Delete    Format    New    Extend', cx + 6, cy + 308);
    } else if (snap.state === 'INSTALLATION') {
      ctx.fillStyle = '#003399';
      ctx.font = '22px "Segoe UI", sans-serif';
      ctx.fillText('Installing Windows', cx, cy + 12);
      ctx.fillStyle = '#444444';
      ctx.font = '13.5px "Segoe UI", sans-serif';
      ctx.fillText('Your PC will restart several times. This might take a while.', cx, cy + 40);

      snap.installer.stages.forEach((st, idx) => {
        const sy = cy + 88 + idx * 36;
        ctx.fillStyle = st.status === 'done' ? '#107c10' : st.status === 'active' ? '#003399' : '#666666';
        ctx.font = `${st.status === 'active' ? 'bold ' : ''}14.5px "Segoe UI", sans-serif`;
        const prefix = st.status === 'done' ? '✓  ' : st.status === 'active' ? '▸  ' : '   ';
        const suffix = st.status === 'active' ? ` (${st.progress}%)` : '';
        ctx.fillText(`${prefix}${st.label}${suffix}`, cx + 14, sy);
      });

      ctx.fillStyle = '#e6e6e6';
      ctx.fillRect(cx, cy + 305, dw - 68, 16);
      ctx.fillStyle = '#06b025';
      ctx.fillRect(cx, cy + 305, Math.round(((dw - 68) * totalPct) / 100), 16);
    } else if (snap.state === 'INSTALL_RESTART') {
      ctx.fillStyle = '#003399';
      ctx.font = '22px "Segoe UI", sans-serif';
      ctx.fillText('Windows needs to restart to continue', cx, cy + 20);
      ctx.fillStyle = '#e6e6e6';
      ctx.fillRect(cx, cy + 72, dw - 68, 16);
      ctx.fillStyle = '#06b025';
      ctx.fillRect(cx, cy + 72, Math.round((dw - 68) * 0.72), 16);
    }

    // Bottom right Next button
    ctx.fillStyle = '#e1e1e1';
    ctx.strokeStyle = '#0078d7';
    ctx.lineWidth = 2;
    ctx.fillRect(dx + dw - 118, dy + dh - 38, 88, 26);
    ctx.strokeRect(dx + dw - 118, dy + dh - 38, 88, 26);
    ctx.fillStyle = '#000000';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(snap.state === 'INSTALL_RESTART' ? 'Restart now' : 'Next', dx + dw - 74, dy + dh - 21);
    ctx.textAlign = 'left';
  }

  private drawOobe(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    const grad = ctx.createRadialGradient(640, 320, 40, 640, 360, 760);
    grad.addColorStop(0, '#0067b8');
    grad.addColorStop(1, '#004578');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';

    const titles: Record<string, { title: string; sub: string }> = {
      OOBE_REGION: { title: "Let's start with region. Is this right?", sub: snap.oobe.region },
      OOBE_KEYBOARD: {
        title: 'Is this the right keyboard layout?',
        sub: snap.oobe.keyboardLayout,
      },
      OOBE_NETWORK: { title: "Let's connect you to a network", sub: 'Ethernet — Connected' },
      OOBE_ACCOUNT: {
        title: "Who's going to use this PC?",
        sub: snap.oobe.username || 'Local account setup',
      },
      OOBE_PRIVACY: {
        title: 'Choose privacy settings for your device',
        sub: 'Location · Find my device · Diagnostic data',
      },
      OOBE_FINALIZATION: {
        title: "We're getting everything ready for you",
        sub: "Don't turn off your PC",
      },
      SHUTDOWN: { title: 'Shutting down', sub: '' },
    };

    const copy = titles[snap.state] ?? { title: 'Windows 10 Setup', sub: '' };
    ctx.font = '300 38px "Segoe UI", sans-serif';
    ctx.fillText(copy.title, VIRTUAL_W / 2, 320);
    if (copy.sub) {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText(copy.sub, VIRTUAL_W / 2, 372);
    }
    ctx.textAlign = 'left';
  }

  private drawDesktop(
    ctx: CanvasRenderingContext2D,
    snap: SimulationStoreState,
    isLogin: boolean
  ): void {
    // Authentic Windows 10 Hero Blue Wallpaper
    const grad = ctx.createLinearGradient(0, 0, VIRTUAL_W, VIRTUAL_H);
    grad.addColorStop(0, '#003a6b');
    grad.addColorStop(0.5, '#0067b8');
    grad.addColorStop(1, '#001c3d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    // Subtle Hero light ray accent
    const ray = ctx.createRadialGradient(840, 320, 20, 840, 320, 420);
    ray.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    ray.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ray;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    if (isLogin) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(VIRTUAL_W / 2, 260, 68, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '300 34px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(snap.oobe.username || 'User', VIRTUAL_W / 2, 375);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(VIRTUAL_W / 2 - 140, 405, 280, 36);
      ctx.fillStyle = '#555555';
      ctx.font = '15px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Password', VIRTUAL_W / 2 - 128, 428);
      return;
    }

    // Desktop shortcut icons with labels
    const icons = [
      'This PC',
      'File Explorer',
      'Recycle Bin',
      'Disk Mgmt',
      'Device Mgr',
      'System Info',
      'Settings',
    ];
    icons.forEach((label, idx) => {
      const ix = 26;
      const iy = 24 + idx * 88;
      ctx.fillStyle = idx === 1 ? '#facc15' : '#e0f2fe';
      ctx.fillRect(ix + 16, iy, 38, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = '12.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, ix + 35, iy + 52);
    });
    ctx.textAlign = 'left';

    // Windows 10 Taskbar
    const tbY = VIRTUAL_H - 42;
    ctx.fillStyle = '#101418';
    ctx.fillRect(0, tbY, VIRTUAL_W, 42);

    this.drawWindowsLogo(ctx, 24, tbY + 21, 16, '#ffffff');

    // Search box
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(52, tbY + 6, 260, 30);
    ctx.fillStyle = '#555555';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText('Type here to search', 66, tbY + 26);

    // System tray clock & date
    ctx.fillStyle = '#ffffff';
    ctx.font = '12.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(snap.bios.systemTime.slice(0, 5), VIRTUAL_W - 18, tbY + 18);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11.5px "Segoe UI", sans-serif';
    ctx.fillText(snap.bios.systemDate, VIRTUAL_W - 18, tbY + 34);
    ctx.textAlign = 'left';
  }

  private drawError(ctx: CanvasRenderingContext2D, snap: SimulationStoreState): void {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    ctx.fillStyle = '#ff5555';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.fillText(
      `BOOT FAILURE [${snap.errorRecovery?.code ?? 'BOOT_ERROR'}] — ${snap.errorRecovery?.title ?? 'Boot Failure'}`,
      48,
      78
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = '18px Consolas, monospace';
    const msg =
      snap.errorRecovery?.message ??
      'Reboot and Select proper Boot device or Insert Boot Media in selected Boot device and press a key_';
    wrapTextLines(ctx, msg, VIRTUAL_W - 96, 5).forEach((line, idx) => {
      ctx.fillText(line, 48, 128 + idx * 28);
    });

    ctx.fillStyle = '#9ca3af';
    ctx.font = '15px Consolas, monospace';
    ctx.fillText('Press DEL for BIOS Setup Utility or F8 / F11 for Boot Menu', 48, VIRTUAL_H - 48);
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      entry.texture.dispose();
    }
    this.entries.clear();
  }
}
