import type { SimulationState } from './types';

/**
 * Strict finite state machine transition table.
 * Every state transition is validated here; arbitrary jumps are rejected.
 */
export const ALLOWED_TRANSITIONS: Record<SimulationState, readonly SimulationState[]> = {
  OFF: ['POWERING_ON'],
  POWERING_ON: ['BIOS_POST', 'OFF'],
  BIOS_POST: [
    'DEVICE_DETECTION',
    'BIOS_SETUP',
    'BOOT_MENU',
    'USB_BOOT',
    'POST_INSTALL_BOOT',
    'WINDOWS_FIRST_BOOT',
    'WINDOWS_STARTUP',
    'WINDOWS_LOGIN',
    'ERROR_RECOVERY',
    'OFF',
  ],
  DEVICE_DETECTION: [
    'BIOS_SETUP',
    'BOOT_MENU',
    'USB_BOOT',
    'POST_INSTALL_BOOT',
    'WINDOWS_FIRST_BOOT',
    'WINDOWS_STARTUP',
    'WINDOWS_LOGIN',
    'ERROR_RECOVERY',
    'OFF',
  ],
  BIOS_SETUP: ['POWERING_ON', 'BIOS_POST', 'OFF'],
  BOOT_MENU: [
    'BIOS_SETUP',
    'USB_BOOT',
    'POST_INSTALL_BOOT',
    'WINDOWS_FIRST_BOOT',
    'WINDOWS_STARTUP',
    'WINDOWS_LOGIN',
    'ERROR_RECOVERY',
    'OFF',
  ],
  USB_BOOT: ['WINDOWS_SETUP', 'BIOS_SETUP', 'BOOT_MENU', 'ERROR_RECOVERY', 'POWERING_ON', 'OFF'],
  WINDOWS_SETUP: ['ACTIVATION', 'BIOS_SETUP', 'POWERING_ON', 'OFF'],
  ACTIVATION: ['EDITION_SELECTION', 'LICENSE', 'WINDOWS_SETUP', 'OFF'],
  EDITION_SELECTION: ['LICENSE', 'ACTIVATION', 'OFF'],
  LICENSE: ['INSTALLATION_TYPE', 'EDITION_SELECTION', 'ACTIVATION', 'OFF'],
  INSTALLATION_TYPE: ['DISK_SELECTION', 'LICENSE', 'OFF'],
  DISK_SELECTION: ['PARTITION_MANAGEMENT', 'INSTALLATION', 'INSTALLATION_TYPE', 'OFF'],
  PARTITION_MANAGEMENT: ['DISK_SELECTION', 'INSTALLATION', 'INSTALLATION_TYPE', 'OFF'],
  INSTALLATION: ['INSTALL_RESTART', 'ERROR_RECOVERY', 'OFF'],
  INSTALL_RESTART: ['POST_INSTALL_BOOT', 'POWERING_ON', 'OFF'],
  POST_INSTALL_BOOT: [
    'BIOS_SETUP',
    'BOOT_MENU',
    'USB_BOOT',
    'WINDOWS_FIRST_BOOT',
    'WINDOWS_STARTUP',
    'WINDOWS_LOGIN',
    'ERROR_RECOVERY',
    'OFF',
  ],
  WINDOWS_FIRST_BOOT: ['OOBE_REGION', 'WINDOWS_LOGIN', 'ERROR_RECOVERY', 'OFF'],
  WINDOWS_STARTUP: ['WINDOWS_LOGIN', 'ERROR_RECOVERY', 'OFF'],
  OOBE_REGION: ['OOBE_KEYBOARD', 'OFF'],
  OOBE_KEYBOARD: ['OOBE_NETWORK', 'OOBE_REGION', 'OFF'],
  OOBE_NETWORK: ['OOBE_ACCOUNT', 'OOBE_KEYBOARD', 'OFF'],
  OOBE_ACCOUNT: ['OOBE_PRIVACY', 'OOBE_NETWORK', 'OFF'],
  OOBE_PRIVACY: ['OOBE_FINALIZATION', 'OOBE_ACCOUNT', 'OFF'],
  OOBE_FINALIZATION: ['WINDOWS_LOGIN', 'OFF'],
  WINDOWS_LOGIN: ['WINDOWS_DESKTOP', 'SHUTDOWN', 'POST_INSTALL_BOOT', 'POWERING_ON', 'OFF'],
  WINDOWS_DESKTOP: ['WINDOWS_LOGIN', 'SHUTDOWN', 'POST_INSTALL_BOOT', 'POWERING_ON', 'OFF'],
  SHUTDOWN: ['OFF'],
  ERROR_RECOVERY: [
    'POWERING_ON',
    'BIOS_POST',
    'BIOS_SETUP',
    'BOOT_MENU',
    'USB_BOOT',
    'POST_INSTALL_BOOT',
    'WINDOWS_FIRST_BOOT',
    'WINDOWS_STARTUP',
    'OFF',
  ],
};

export function canTransition(from: SimulationState, to: SimulationState): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function validateTransition(
  from: SimulationState,
  to: SimulationState
): { ok: true; next: SimulationState } | { ok: false; reason: string } {
  if (canTransition(from, to)) {
    return { ok: true, next: to };
  }
  return {
    ok: false,
    reason: `Invalid state transition from "${from}" to "${to}".`,
  };
}

/**
 * Ensures browser refresh restores a clean, non-stuck state.
 */
export function resolveHydratedState(
  persisted: SimulationState,
  hasInstalledWindows: boolean,
  oobeCompleted: boolean
): SimulationState {
  if (persisted === 'SHUTDOWN') return 'OFF';
  if (persisted === 'POWERING_ON') return 'BIOS_POST';
  if (persisted === 'DEVICE_DETECTION') return 'BIOS_POST';
  if (persisted === 'WINDOWS_STARTUP') return 'BIOS_POST';
  if (persisted === 'WINDOWS_DESKTOP' && (!hasInstalledWindows || !oobeCompleted)) {
    return 'OFF';
  }
  return persisted;
}
