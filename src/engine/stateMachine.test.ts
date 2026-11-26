import { describe, expect, it } from 'vitest';
import { canTransition, resolveHydratedState, validateTransition } from './stateMachine';

describe('Simulation State Machine', () => {
  it('rejects arbitrary jumps across lifecycle stages', () => {
    expect(canTransition('OFF', 'WINDOWS_DESKTOP')).toBe(false);
    expect(canTransition('BIOS_POST', 'DISK_SELECTION')).toBe(false);
    expect(canTransition('ACTIVATION', 'INSTALLATION')).toBe(false);
    expect(canTransition('OOBE_REGION', 'WINDOWS_DESKTOP')).toBe(false);

    const res = validateTransition('OFF', 'INSTALLATION');
    expect(res.ok).toBe(false);
  });

  it('permits the full valid Windows 10 installation and post-OOBE restart lifecycle transitions', () => {
    const chain = [
      'OFF',
      'POWERING_ON',
      'BIOS_POST',
      'DEVICE_DETECTION',
      'USB_BOOT',
      'WINDOWS_SETUP',
      'ACTIVATION',
      'EDITION_SELECTION',
      'LICENSE',
      'INSTALLATION_TYPE',
      'DISK_SELECTION',
      'PARTITION_MANAGEMENT',
      'INSTALLATION',
      'INSTALL_RESTART',
      'POST_INSTALL_BOOT',
      'WINDOWS_FIRST_BOOT',
      'OOBE_REGION',
      'OOBE_KEYBOARD',
      'OOBE_NETWORK',
      'OOBE_ACCOUNT',
      'OOBE_PRIVACY',
      'OOBE_FINALIZATION',
      'WINDOWS_LOGIN',
      'WINDOWS_DESKTOP',
      'POST_INSTALL_BOOT',
      'WINDOWS_STARTUP',
      'WINDOWS_LOGIN',
      'WINDOWS_DESKTOP',
      'SHUTDOWN',
      'OFF',
    ] as const;

    for (let i = 0; i < chain.length - 1; i += 1) {
      expect(canTransition(chain[i], chain[i + 1])).toBe(true);
    }
  });

  it('resolves safe hydrated state after browser refresh', () => {
    expect(resolveHydratedState('SHUTDOWN', true, true)).toBe('OFF');
    expect(resolveHydratedState('POWERING_ON', false, false)).toBe('BIOS_POST');
    expect(resolveHydratedState('WINDOWS_STARTUP', true, true)).toBe('BIOS_POST');
    expect(resolveHydratedState('BIOS_SETUP', false, false)).toBe('BIOS_SETUP');
    expect(resolveHydratedState('WINDOWS_DESKTOP', true, true)).toBe('WINDOWS_DESKTOP');
    expect(resolveHydratedState('WINDOWS_DESKTOP', false, false)).toBe('OFF');
  });
});
