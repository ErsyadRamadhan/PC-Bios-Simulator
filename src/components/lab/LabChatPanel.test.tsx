import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { RemoteAvatarManager } from '../../lab3d/RemoteAvatarManager';
import { multiplayerService } from '../../multiplayer/multiplayerService';
import {
  MAX_CHAT_MESSAGE_LENGTH,
  sanitizeChatMessage,
  sanitizeChatText,
  useMultiplayerStore,
} from '../../multiplayer/useMultiplayerStore';
import {
  getWorkstationStore,
  resetAllWorkstationsFactory,
  useLabStore,
  useSimulationStore,
} from '../../store';

describe('Multiplayer Lab Chat System', () => {
  beforeEach(() => {
    resetAllWorkstationsFactory();
    useLabStore.getState().resetLabSession();
    useMultiplayerStore.getState().resetSessionState();
    multiplayerService.resetChatRateLimitForTests();
  });

  it('sanitizes chat text, enforces max length, and blocks CSS/color injection on remote payloads', () => {
    expect(sanitizeChatText('   \u0000Halo\t\n   UNIKOM!  ')).toBe('Halo UNIKOM!');
    expect(sanitizeChatText('   \u0007  ')).toBe('');
    expect(sanitizeChatText('a'.repeat(400)).length).toBe(MAX_CHAT_MESSAGE_LENGTH);

    const safe = sanitizeChatMessage({
      id: 'remote-xss-1',
      sender_id: 'peer-1',
      username: 'Budi\u0000\nAlert',
      avatar_color: 'red; background-image:url(javascript:alert(1))',
      text: '<img src=x onerror=alert(1)>',
      seated_pc_id: 'PC-99' as unknown as 'PC-01',
      location: 'LAB',
      kind: 'chat',
      sent_at: 1700000000000,
    });

    expect(safe).not.toBeNull();
    expect(safe?.username).toBe('Budi Alert');
    expect(safe?.avatar_color).toBe('#0046A8');
    expect(safe?.seated_pc_id).toBeNull();
    expect(safe?.text).toBe('<img src=x onerror=alert(1)>');
  });

  it('deduplicates messages, merges newcomer history chronologically, and rate-limits spam bursts', () => {
    useMultiplayerStore.getState().setUsername('Ersyad');
    const baseNow = 1700000000000;

    // 5 messages inside 4s burst succeed; 6th is rate-limited
    for (let i = 0; i < 5; i += 1) {
      const res = multiplayerService.sendChatMessage(`Pesan ke-${i + 1}`, {
        location: 'LAB',
        nowMs: baseNow + i * 200,
      });
      expect(res.ok).toBe(true);
    }
    const blocked = multiplayerService.sendChatMessage('Spam ke-6', {
      location: 'LAB',
      nowMs: baseNow + 1200,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe('RATE_LIMITED');
    expect(blocked.retryAfterMs).toBeGreaterThan(0);

    // After window passes, sending succeeds again
    const allowed = multiplayerService.sendChatMessage('Sudah lewat cooldown', {
      location: 'LAB',
      nowMs: baseNow + 4500,
    });
    expect(allowed.ok).toBe(true);

    // Merge history with older + duplicate message IDs
    const existingId = useMultiplayerStore.getState().chatMessages[0].id;
    useMultiplayerStore.getState().mergeChatHistory([
      {
        id: 'hist-older-1',
        sender_id: 'peer-old',
        username: 'Raka',
        avatar_color: '#22c55e',
        text: 'Pesan lama sebelum gabung',
        kind: 'chat',
        sent_at: baseNow - 5000,
      },
      {
        id: existingId,
        sender_id: 'dup',
        username: 'Dup',
        avatar_color: '#22c55e',
        text: 'Duplicate should be ignored',
        kind: 'chat',
        sent_at: baseNow,
      },
    ]);

    const all = useMultiplayerStore.getState().chatMessages;
    expect(all[0].id).toBe('hist-older-1');
    expect(all.filter((m) => m.id === existingId)).toHaveLength(1);
    expect(useMultiplayerStore.getState().unreadChatCount).toBe(0);
  });

  it('opens chat via T hotkey, sends safe text & quick starters, tracks unread/preview, and closes on ESC without pausing', async () => {
    const user = userEvent.setup();
    useMultiplayerStore.getState().setUsername('Nadia');
    useLabStore.getState().startRoaming();

    render(<App />);

    // Remote message arrives while chat is closed -> increments unread badge & renders live preview
    act(() => {
      multiplayerService.applyRemoteChatMessage({
        id: 'peer-msg-1',
        sender_id: 'peer-999',
        username: 'Bagas',
        avatar_color: '#22c55e',
        text: 'Ada yang di PC-04?',
        location: 'LAB',
        seated_pc_id: 'PC-04',
        kind: 'chat',
        sent_at: Date.now(),
      });
    });

    expect(screen.getByTestId('chat-unread-badge')).toHaveTextContent('1');
    expect(screen.getByTestId('chat-live-preview')).toHaveTextContent('Ada yang di PC-04?');

    // Press T to open chat -> focuses input & clears unread badge
    await user.keyboard('t');
    const panel = screen.getByTestId('lab-chat-panel');
    expect(panel).toBeInTheDocument();
    expect(screen.queryByTestId('chat-unread-badge')).not.toBeInTheDocument();
    expect(screen.getByTestId('chat-message-input')).toHaveFocus();

    // Send message with HTML-like payload -> rendered safely as plain text (zero injected elements)
    await user.type(screen.getByTestId('chat-message-input'), '<b>Halo</b> semua{Enter}');
    const list = screen.getByTestId('chat-message-list');
    expect(list).toHaveTextContent('<b>Halo</b> semua');
    expect(list.querySelector('b')).toBeNull();
    expect(screen.getByTestId('chat-message-input')).toHaveValue('');

    // Press Escape -> closes chat panel without entering PAUSED mode
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('lab-chat-panel')).not.toBeInTheDocument();
    expect(useLabStore.getState().interactionMode).toBe('ROAMING');
    expect(screen.queryByTestId('lab-pause-menu')).not.toBeInTheDocument();
  });

  it('supports empty-state quick starter chips and isolates keyboard input from BIOS Setup while chatting at a workstation', async () => {
    const user = userEvent.setup();
    useMultiplayerStore.getState().setUsername('Dika');
    useLabStore.getState().focusWorkstation('PC-02');
    useLabStore.getState().finishTransitionToWorkstation();

    render(<App />);

    await user.click(screen.getByTestId('power-on-btn'));
    act(() => {
      useSimulationStore.getState().transitionTo('BIOS_POST');
      useSimulationStore.getState().transitionTo('BIOS_SETUP');
    });

    expect(await screen.findByTestId('bios-setup-screen')).toBeInTheDocument();

    // Open chat from WorkstationOperatorBar
    await user.click(screen.getByTestId('workstation-chat-btn'));
    expect(screen.getByTestId('lab-chat-panel')).toBeInTheDocument();
    expect(screen.getByTestId('chat-empty-state')).toBeInTheDocument();

    // Click quick starter chip -> sends message tagged with PC-02
    await user.click(screen.getByTestId('chat-quick-starter-0'));
    expect(screen.getByTestId('chat-message-list')).toHaveTextContent('Halo semua!');
    expect(screen.getByTestId('chat-message-list')).toHaveTextContent('PC-02');

    // Type keys including ArrowDown, F10, and Enter inside chat -> must NOT open BIOS F10 save modal
    const input = screen.getByTestId('chat-message-input');
    await user.type(input, 'Lagi setting SATA{F10}{ArrowDown}{Enter}');
    expect(screen.getByTestId('chat-message-list')).toHaveTextContent('Lagi setting SATA');
    expect(screen.queryByText(/Save configuration changes and exit/i)).not.toBeInTheDocument();
    expect(getWorkstationStore('PC-02').getState().state).toBe('BIOS_SETUP');
  });

  it('hides mobile touch controls while chat is open and restores them on close', async () => {
    const user = userEvent.setup();
    useLabStore.getState().updateSettings({ touchControlsMode: 'ON' });
    useLabStore.getState().startRoaming();

    render(<App />);

    expect(screen.getByTestId('mobile-touch-controls')).toBeInTheDocument();
    await user.click(screen.getByTestId('toggle-chat-btn'));
    expect(screen.getByTestId('lab-chat-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('mobile-touch-controls')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('chat-close-btn'));
    expect(screen.queryByTestId('lab-chat-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('mobile-touch-controls')).toBeInTheDocument();
  });

  it('shows and expires 3D overhead speech bubbles on remote avatars cleanly', () => {
    const scene = new THREE.Scene();
    const manager = new RemoteAvatarManager(scene, { autoLoadAssets: false });
    const peerId = '88888888-8888-4888-8888-888888888888';

    manager.syncState('self-id', [], {
      [peerId]: {
        eventId: 'ev-1',
        player_id: peerId,
        username: 'Rina',
        avatar_color: '#38bdf8',
        position: { x: 1, y: 1.66, z: 2 },
        rotation: { yaw: 0, pitch: 0 },
        animation_state: 'idle',
        seated_pc_id: null,
        sent_at: Date.now(),
      },
    });

    manager.showChatBubble(peerId, 'Halo dari PC-01!', 5000);
    manager.update(0.016);

    const group = scene.getObjectByName('remote-player-avatars');
    const avatarRoot = group?.getObjectByName(`remote-avatar-${peerId}`);
    const sprites = avatarRoot?.children.filter((c) => c instanceof THREE.Sprite) ?? [];
    expect(sprites.length).toBe(2); // nametag + speech bubble
    expect(sprites[1].visible).toBe(true);

    // Expire immediately
    manager.showChatBubble(peerId, 'Expired', -10);
    manager.update(0.016);
    expect(sprites[1].visible).toBe(false);

    manager.dispose();
  });
});
