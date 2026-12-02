import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { LabHud } from '../components/lab/LabHud';
import { VoiceControlWidget } from '../components/lab/VoiceControlWidget';
import { BETUAH_L2_FLOOR_Y } from '../lab3d/betuahLayout';
import { PLAYER_EYE_HEIGHT } from '../lab3d/labLayout';
import { resetAllWorkstationsFactory, useLabStore } from '../store';
import { multiplayerService } from './multiplayerService';
import { useMultiplayerStore } from './useMultiplayerStore';
import { useVoiceStore } from './useVoiceStore';
import { voiceChatService } from './voiceChatService';
import {
  classifyVoiceZone,
  computeListenerForwardVector,
  computeSpatialVoiceParams,
} from './voiceSpatial';

class FakeMediaStreamTrack {
  public kind = 'audio';
  public enabled = true;
  public stopped = false;
  public stop = vi.fn(() => {
    this.stopped = true;
  });
}

class FakeMediaStream {
  private readonly tracks: FakeMediaStreamTrack[];
  constructor(tracks: FakeMediaStreamTrack[] = [new FakeMediaStreamTrack()]) {
    this.tracks = tracks;
  }
  getAudioTracks() {
    return this.tracks;
  }
  getTracks() {
    return this.tracks;
  }
}

class FakeTransceiver {
  public direction: RTCRtpTransceiverDirection;
  public mid: string | null = '0';
  public receiver = { track: { kind: 'audio' } };
  public sender = {
    track: null as unknown,
    replaceTrack: vi.fn(async (track: unknown) => {
      this.sender.track = track;
    }),
  };

  constructor(direction: RTCRtpTransceiverDirection) {
    this.direction = direction;
  }
}

class FakeRTCPeerConnection {
  public static instances: FakeRTCPeerConnection[] = [];

  public signalingState: RTCSignalingState = 'stable';
  public connectionState: RTCPeerConnectionState = 'new';
  public remoteDescription: RTCSessionDescriptionInit | null = null;
  public localDescription: RTCSessionDescriptionInit | null = null;
  public onicecandidate: ((e: { candidate: RTCIceCandidate | null }) => void) | null = null;
  public ontrack: ((e: { streams: MediaStream[]; track?: MediaStreamTrack }) => void) | null = null;
  public onconnectionstatechange: (() => void) | null = null;

  public transceivers: FakeTransceiver[] = [];
  public addedTracks: unknown[] = [];
  public addedIceCandidates: RTCIceCandidateInit[] = [];
  public closed = false;

  constructor(_config?: RTCConfiguration) {
    FakeRTCPeerConnection.instances.push(this);
  }

  addTransceiver(_kind: string, init?: { direction?: RTCRtpTransceiverDirection }) {
    const tr = new FakeTransceiver(init?.direction ?? 'sendrecv');
    this.transceivers.push(tr);
    return tr;
  }

  getTransceivers() {
    return this.transceivers;
  }

  addTrack(track: unknown) {
    this.addedTracks.push(track);
    return { track };
  }

  createOffer = vi.fn(async (): Promise<RTCSessionDescriptionInit> => ({
    type: 'offer',
    sdp: 'v=0-fake-offer',
  }));

  createAnswer = vi.fn(async (): Promise<RTCSessionDescriptionInit> => ({
    type: 'answer',
    sdp: 'v=0-fake-answer',
  }));

  setLocalDescription = vi.fn(async (desc: RTCSessionDescriptionInit) => {
    if (desc.type === 'rollback') {
      this.localDescription = null;
      this.signalingState = 'stable';
      return;
    }
    this.localDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-local-offer' : 'stable';
  });

  setRemoteDescription = vi.fn(async (desc: RTCSessionDescriptionInit) => {
    this.remoteDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-remote-offer' : 'stable';
  });

  addIceCandidate = vi.fn(async (candidate: RTCIceCandidateInit) => {
    this.addedIceCandidates.push(candidate);
  });

  close = vi.fn(() => {
    this.closed = true;
    this.connectionState = 'closed';
  });
}

describe('3D Spatial Voice Acoustics (voiceSpatial.ts)', () => {
  it('classifies all Lab UNIKOM and Warmindo Betuah zones accurately', () => {
    expect(classifyVoiceZone({ x: 0, y: PLAYER_EYE_HEIGHT, z: 2 })).toBe('LAB');
    expect(classifyVoiceZone({ x: 38.5, y: PLAYER_EYE_HEIGHT, z: 2.0 })).toBe('BETUAH_L1');
    expect(
      classifyVoiceZone({ x: 40.0, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.0 })
    ).toBe('BETUAH_L2');
    expect(
      classifyVoiceZone({ x: 47.5, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -7.2 })
    ).toBe('BETUAH_WC');
    expect(
      classifyVoiceZone({ x: 46.8, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -10.5 })
    ).toBe('BETUAH_L2_DISHWASH');
    expect(
      classifyVoiceZone({ x: 36.1, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -6.8 })
    ).toBe('BETUAH_L2_CURTAIN');
    expect(classifyVoiceZone({ x: 42.4, y: PLAYER_EYE_HEIGHT + 1.8, z: -5.3 })).toBe(
      'BETUAH_STAIRS'
    );
    expect(classifyVoiceZone({ x: 39.5, y: PLAYER_EYE_HEIGHT, z: -12.0 })).toBe('BETUAH_CLUB');
    expect(
      classifyVoiceZone({ x: 45.8, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.6 })
    ).toBe('BETUAH_CLUB_STAIRS');
    expect(classifyVoiceZone({ x: 60.0, y: PLAYER_EYE_HEIGHT, z: 12.0 })).toBe('BETUAH_EXTERIOR');
  });

  it('completely isolates Lab UNIKOM from Warmindo Betuah in PROXIMITY mode', () => {
    const res = computeSpatialVoiceParams(
      { x: 0, y: PLAYER_EYE_HEIGHT, z: 2, yaw: 0, pitch: 0 },
      { x: 38.5, y: PLAYER_EYE_HEIGHT, z: 2 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(res.gain).toBe(0);
    expect(res.audible).toBe(false);
    expect(res.listenerZone).toBe('LAB');
    expect(res.speakerZone).toBe('BETUAH_L1');
  });

  it('isolates Underground Night Club from L2/L1 and respects Club door state on Club stairs', () => {
    const clubVsL2 = computeSpatialVoiceParams(
      { x: 40.0, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.0, yaw: 0, pitch: 0 },
      { x: 40.0, y: PLAYER_EYE_HEIGHT, z: -12.0 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: true }
    );
    expect(clubVsL2.gain).toBe(0);
    expect(clubVsL2.audible).toBe(false);

    const closedDoor = computeSpatialVoiceParams(
      { x: 44.5, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.6, yaw: 0, pitch: 0 },
      { x: 45.8, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.6 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(closedDoor.gain).toBe(0);

    const openDoor = computeSpatialVoiceParams(
      { x: 44.5, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.6, yaw: 0, pitch: 0 },
      { x: 45.8, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -12.6 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: true }
    );
    expect(openDoor.gain).toBeGreaterThan(0.4);
    expect(openDoor.audible).toBe(true);
  });

  it('applies stairwell bleed vs deep floor occlusion between Betuah L1 and L2', () => {
    const nearStairs = computeSpatialVoiceParams(
      { x: 42.5, y: PLAYER_EYE_HEIGHT, z: -3.8, yaw: 0, pitch: 0 },
      { x: 41.2, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -7.2 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    const deepFloors = computeSpatialVoiceParams(
      { x: 36.5, y: PLAYER_EYE_HEIGHT, z: 4.5, yaw: 0, pitch: 0 },
      { x: 36.5, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -16.0 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(nearStairs.gain).toBeGreaterThan(deepFloors.gain);
    expect(nearStairs.lowpassHz).toBeGreaterThan(deepFloors.lowpassHz);
    expect(deepFloors.gain).toBe(0);
  });

  it('muffles Betuah L2 WC when door is closed and clears audio when door opens', () => {
    const closed = computeSpatialVoiceParams(
      { x: 44.5, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -7.5, yaw: 0, pitch: 0 },
      { x: 47.4, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -7.5 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    const open = computeSpatialVoiceParams(
      { x: 44.5, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -7.5, yaw: 0, pitch: 0 },
      { x: 47.4, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -7.5 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: true, betuahClubDoorOpen: false }
    );
    expect(closed.occluded).toBe(true);
    expect(closed.lowpassHz).toBeLessThanOrEqual(1000);
    expect(open.gain).toBeGreaterThan(closed.gain * 2.5);
    expect(open.lowpassHz).toBeGreaterThan(5000);
  });

  it('computes smooth distance rolloff, yaw-aware stereo pan, and GLOBAL override', () => {
    const closeRight = computeSpatialVoiceParams(
      { x: 0, y: PLAYER_EYE_HEIGHT, z: 0, yaw: 0, pitch: 0 },
      { x: 1.8, y: PLAYER_EYE_HEIGHT, z: 0 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(closeRight.gain).toBeCloseTo(1, 3);
    expect(closeRight.pan).toBeCloseTo(1, 3);

    const midLeft = computeSpatialVoiceParams(
      { x: 0, y: PLAYER_EYE_HEIGHT, z: 0, yaw: 0, pitch: 0 },
      { x: -6.0, y: PLAYER_EYE_HEIGHT, z: 0 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(midLeft.gain).toBeGreaterThan(0.15);
    expect(midLeft.gain).toBeLessThan(0.65);
    expect(midLeft.pan).toBeCloseTo(-1, 3);

    // Turned 90 deg left (yaw = +PI/2): looking along -X, so -Z is to the right (+1)
    const turned = computeSpatialVoiceParams(
      { x: 0, y: PLAYER_EYE_HEIGHT, z: 0, yaw: Math.PI / 2, pitch: 0 },
      { x: 0, y: PLAYER_EYE_HEIGHT, z: -3.0 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(turned.pan).toBeCloseTo(1, 3);

    const fwd = computeListenerForwardVector(0, 0);
    expect(fwd.x).toBeCloseTo(0, 5);
    expect(fwd.z).toBeCloseTo(-1, 5);

    const farLab = computeSpatialVoiceParams(
      { x: -5, y: PLAYER_EYE_HEIGHT, z: -7, yaw: 0, pitch: 0 },
      { x: 5, y: PLAYER_EYE_HEIGHT, z: 7 },
      { spatialMode: 'PROXIMITY', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(farLab.gain).toBe(0);
    expect(farLab.audible).toBe(false);

    const globalAcrossWorld = computeSpatialVoiceParams(
      { x: 0, y: PLAYER_EYE_HEIGHT, z: 0, yaw: 0, pitch: 0 },
      { x: 40, y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, z: -14 },
      { spatialMode: 'GLOBAL', betuahWcDoorOpen: false, betuahClubDoorOpen: false }
    );
    expect(globalAcrossWorld.gain).toBe(1);
    expect(globalAcrossWorld.pan).toBe(0);
    expect(globalAcrossWorld.lowpassHz).toBe(20000);
    expect(globalAcrossWorld.audible).toBe(true);
  });
});

describe('VoiceChatService WebRTC & Listener-Only Lifecycle', () => {
  const originalRtc = globalThis.RTCPeerConnection;
  const originalMediaDevices = navigator.mediaDevices;
  let getUserMediaMock: ReturnType<typeof vi.fn>;
  let enumerateDevicesMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    FakeRTCPeerConnection.instances = [];
    voiceChatService.leaveVoice();
    useVoiceStore.getState().resetVoiceRuntime();
    useLabStore.getState().resetLabSession();
    useLabStore.getState().updateSettings({
      voiceInputMode: 'OPEN_MIC',
      voiceSpatialMode: 'PROXIMITY',
      voiceVolume: 0.9,
      voiceDeafened: false,
      voiceMicDeviceId: '',
    });
    useMultiplayerStore.setState({ playerId: 'aaa-local-player', connectionState: 'connected' });

    getUserMediaMock = vi.fn(async () => new FakeMediaStream());
    enumerateDevicesMock = vi.fn(async () => [
      { kind: 'audioinput', deviceId: 'mic-1', label: 'USB Headset Mic' },
    ]);

    Object.defineProperty(globalThis, 'RTCPeerConnection', {
      configurable: true,
      writable: true,
      value: FakeRTCPeerConnection,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: {
        getUserMedia: getUserMediaMock,
        enumerateDevices: enumerateDevicesMock,
      },
    });
  });

  afterEach(() => {
    voiceChatService.leaveVoice();
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'RTCPeerConnection', {
      configurable: true,
      writable: true,
      value: originalRtc,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: originalMediaDevices,
    });
  });

  it('joins in Listener-Only mode by default without calling getUserMedia', () => {
    const broadcastSpy = vi.spyOn(multiplayerService, 'broadcastVoiceState');
    voiceChatService.joinAsListener();

    const state = useVoiceStore.getState();
    expect(state.joined).toBe(true);
    expect(state.role).toBe('LISTENER');
    expect(state.micEnabled).toBe(false);
    expect(state.micMuted).toBe(true);
    expect(getUserMediaMock).not.toHaveBeenCalled();
    expect(broadcastSpy).toHaveBeenCalledWith(
      expect.objectContaining({ joined: true, mic_enabled: false, muted: true })
    );
  });

  it('upgrades to SPEAKER on toggleMic in OPEN_MIC mode and toggles track enabled cleanly', async () => {
    const track = new FakeMediaStreamTrack();
    getUserMediaMock.mockResolvedValueOnce(new FakeMediaStream([track]));

    voiceChatService.joinAsListener();
    await voiceChatService.toggleMic();

    expect(getUserMediaMock).toHaveBeenCalledTimes(1);
    expect(useVoiceStore.getState().role).toBe('SPEAKER');
    expect(useVoiceStore.getState().micEnabled).toBe(true);
    expect(useVoiceStore.getState().micMuted).toBe(false);
    expect(track.enabled).toBe(true);

    // Second toggle mutes without calling getUserMedia again
    await voiceChatService.toggleMic();
    expect(getUserMediaMock).toHaveBeenCalledTimes(1);
    expect(useVoiceStore.getState().micMuted).toBe(true);
    expect(track.enabled).toBe(false);
  });

  it('handles Push-to-Talk hold/release and avoids hot-mic if released before getUserMedia resolves', async () => {
    useLabStore.getState().updateSettings({ voiceInputMode: 'PUSH_TO_TALK' });
    voiceChatService.applySettingsFromLabStore();

    const track = new FakeMediaStreamTrack();
    let resolveMic!: (stream: FakeMediaStream) => void;
    getUserMediaMock.mockReturnValueOnce(
      new Promise<FakeMediaStream>((resolve) => {
        resolveMic = resolve;
      })
    );

    voiceChatService.joinAsListener();
    const pttPromise = voiceChatService.setPushToTalkActive(true);
    // User releases V before browser permission dialog resolves
    await voiceChatService.setPushToTalkActive(false);
    resolveMic(new FakeMediaStream([track]));
    await pttPromise;

    expect(useVoiceStore.getState().micEnabled).toBe(true);
    expect(useVoiceStore.getState().pttActive).toBe(false);
    expect(useVoiceStore.getState().micMuted).toBe(true);
    expect(track.enabled).toBe(false);

    // Now press & hold V transmits, release stops
    await voiceChatService.setPushToTalkActive(true);
    expect(useVoiceStore.getState().pttActive).toBe(true);
    expect(track.enabled).toBe(true);

    await voiceChatService.setPushToTalkActive(false);
    expect(useVoiceStore.getState().pttActive).toBe(false);
    expect(track.enabled).toBe(false);
  });

  it('falls back gracefully to LISTENER mode when microphone permission is denied', async () => {
    const denied = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' });
    getUserMediaMock.mockRejectedValueOnce(denied);

    voiceChatService.joinAsListener();
    const ok = await voiceChatService.enableMic();

    expect(ok).toBe(false);
    const state = useVoiceStore.getState();
    expect(state.joined).toBe(true);
    expect(state.role).toBe('LISTENER');
    expect(state.micEnabled).toBe(false);
    expect(state.permissionState).toBe('denied');
    expect(state.errorMessage).toContain('Izin mikrofon ditolak');
  });

  it('uses deterministic initiator, queues ICE before remoteDescription, upgrades recvonly->sendrecv, and cleans up on peer leave', async () => {
    const offerSpy = vi.spyOn(multiplayerService, 'sendVoiceOffer');
    const answerSpy = vi.spyOn(multiplayerService, 'sendVoiceAnswer');

    voiceChatService.joinAsListener();

    // Queue ICE before peer connection or remote description exists
    await voiceChatService.handleRemoteIce('zzz-remote-peer', {
      target_id: 'aaa-local-player',
      candidate: { candidate: 'candidate:1 1 udp 1 127.0.0.1 9999 typ host', sdpMid: '0' },
    });
    expect(voiceChatService.getPendingIceCountForTests('zzz-remote-peer')).toBe(1);

    // Local ('aaa-local-player') < Remote ('zzz-remote-peer') -> local initiates offer with recvonly transceiver
    voiceChatService.handleRemoteVoiceState({
      player_id: 'zzz-remote-peer',
      joined: true,
      mic_enabled: true,
      muted: false,
      speaking: false,
    });

    await waitFor(() => {
      expect(offerSpy).toHaveBeenCalledTimes(1);
    });
    expect(FakeRTCPeerConnection.instances).toHaveLength(1);
    const pc = FakeRTCPeerConnection.instances[0];
    expect(pc.transceivers[0]?.direction).toBe('recvonly');

    // Remote answer flushes queued ICE
    await voiceChatService.handleRemoteAnswer('zzz-remote-peer', {
      target_id: 'aaa-local-player',
      sdp: { type: 'answer', sdp: 'v=0-remote-answer' },
    });
    expect(pc.addedIceCandidates).toHaveLength(1);
    expect(voiceChatService.getPendingIceCountForTests('zzz-remote-peer')).toBe(0);

    // Enabling mic upgrades existing recvonly transceiver -> sendrecv and renegotiates
    await voiceChatService.enableMic();
    expect(pc.transceivers[0]?.direction).toBe('sendrecv');
    expect(pc.transceivers[0]?.sender.replaceTrack).toHaveBeenCalledTimes(1);
    expect(offerSpy).toHaveBeenCalledTimes(2);

    // Per-peer local mute
    voiceChatService.setPeerLocalMute('zzz-remote-peer', true);
    expect(useVoiceStore.getState().peerStates['zzz-remote-peer']?.localMuted).toBe(true);

    // Incoming offer from another peer ('000-earlier-peer') is answered cleanly
    await voiceChatService.handleRemoteOffer('000-earlier-peer', {
      target_id: 'aaa-local-player',
      sdp: { type: 'offer', sdp: 'v=0-peer-offer' },
    });
    expect(answerSpy).toHaveBeenCalledWith(
      '000-earlier-peer',
      expect.objectContaining({ type: 'answer' })
    );

    // Peer leave closes PC and removes store entry
    voiceChatService.handlePeerLeft('zzz-remote-peer');
    expect(pc.closed).toBe(true);
    expect(useVoiceStore.getState().peerStates['zzz-remote-peer']).toBeUndefined();
  });
});

describe('Voice UI Controls, Pause Settings & KeyV Hotkey Integration', () => {
  beforeEach(() => {
    resetAllWorkstationsFactory();
    voiceChatService.leaveVoice();
    useVoiceStore.getState().resetVoiceRuntime();
    useLabStore.getState().resetLabSession();
    useLabStore.getState().updateSettings({
      voiceInputMode: 'OPEN_MIC',
      voiceSpatialMode: 'PROXIMITY',
      voiceVolume: 0.9,
      voiceDeafened: false,
      voiceMicDeviceId: '',
    });
    useMultiplayerStore.getState().resetSessionState();
  });

  afterEach(() => {
    voiceChatService.leaveVoice();
    vi.restoreAllMocks();
  });

  it('switches OPEN_MIC <-> PUSH_TO_TALK and PROXIMITY <-> GLOBAL from VoiceControlWidget popover', () => {
    voiceChatService.joinAsListener();
    render(React.createElement(VoiceControlWidget));

    expect(screen.getByTestId('voice-mic-btn')).toHaveTextContent('Dengar');
    fireEvent.click(screen.getByTestId('voice-settings-toggle-btn'));
    expect(screen.getByTestId('voice-settings-popover')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Push-to-Talk (V)' }));
    expect(useLabStore.getState().voiceInputMode).toBe('PUSH_TO_TALK');

    fireEvent.click(screen.getByRole('radio', { name: 'Global' }));
    expect(useLabStore.getState().voiceSpatialMode).toBe('GLOBAL');

    fireEvent.click(screen.getByTestId('voice-deafen-btn'));
    expect(useLabStore.getState().voiceDeafened).toBe(true);
  });

  it('supports per-user mute in Praktikan Online dropdown and voice settings inside Pause Menu', () => {
    useLabStore.setState({ interactionMode: 'ROAMING' });
    useMultiplayerStore.setState({
      playerId: 'local-1',
      username: 'Budi',
      connectionState: 'connected',
      players: [
        {
          player_id: 'local-1',
          username: 'Budi',
          avatar_color: '#0046A8',
          pos_x: 0,
          pos_y: PLAYER_EYE_HEIGHT,
          pos_z: 2,
          rot_yaw: 0,
          rot_pitch: 0,
          animation_state: 'idle',
          seated_pc_id: null,
          connection_status: 'online',
          joined_at: '',
          last_seen: '',
        },
        {
          player_id: 'remote-2',
          username: 'Siti',
          avatar_color: '#22c55e',
          pos_x: 1,
          pos_y: PLAYER_EYE_HEIGHT,
          pos_z: 2,
          rot_yaw: 0,
          rot_pitch: 0,
          animation_state: 'idle',
          seated_pc_id: null,
          connection_status: 'online',
          joined_at: '',
          last_seen: '',
        },
      ],
    });
    useVoiceStore.getState().upsertPeerState('remote-2', {
      joined: true,
      micEnabled: true,
      muted: false,
      speaking: true,
    });

    const { rerender } = render(
      React.createElement(LabHud, { onRequestPointerLock: vi.fn() })
    );

    fireEvent.click(screen.getByTestId('online-players-badge'));
    const muteBtn = screen.getByTestId('online-player-mute-remote-2');
    fireEvent.click(muteBtn);
    expect(useVoiceStore.getState().peerStates['remote-2']?.localMuted).toBe(true);

    // Pause menu voice settings
    act(() => {
      useLabStore.getState().pauseLab();
    });
    rerender(React.createElement(LabHud, { onRequestPointerLock: vi.fn() }));
    expect(screen.getByTestId('pause-voice-input-mode')).toBeInTheDocument();
    expect(screen.getByTestId('pause-voice-spatial-mode')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Push-to-Talk (V)' }));
    expect(useLabStore.getState().voiceInputMode).toBe('PUSH_TO_TALK');
  });

  it('triggers Open Mic toggle and Push-to-Talk hold/release on KeyV, and ignores KeyV inside input fields', () => {
    const toggleSpy = vi.spyOn(voiceChatService, 'toggleMic').mockResolvedValue();
    const pttSpy = vi.spyOn(voiceChatService, 'setPushToTalkActive').mockResolvedValue();

    useLabStore.setState({ interactionMode: 'ROAMING' });
    render(React.createElement(App));

    // OPEN_MIC: KeyV calls toggleMic
    fireEvent.keyDown(window, { code: 'KeyV', key: 'v' });
    expect(toggleSpy).toHaveBeenCalledTimes(1);

    // PUSH_TO_TALK: KeyV down activates, KeyV up deactivates
    act(() => {
      useLabStore.getState().updateSettings({ voiceInputMode: 'PUSH_TO_TALK' });
    });
    fireEvent.keyDown(window, { code: 'KeyV', key: 'v' });
    expect(pttSpy).toHaveBeenCalledWith(true);

    fireEvent.keyUp(window, { code: 'KeyV', key: 'v' });
    expect(pttSpy).toHaveBeenCalledWith(false);

    // Typing inside an input field must NOT trigger KeyV voice hotkey
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    pttSpy.mockClear();
    fireEvent.keyDown(input, { code: 'KeyV', key: 'v' });
    expect(pttSpy).not.toHaveBeenCalled();
    input.remove();
  });
});
