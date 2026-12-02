import { useLabStore } from '../store/useLabStore';
import { multiplayerService } from './multiplayerService';
import type {
  PlayerPosition,
  VoiceAnswerPayload,
  VoiceIcePayload,
  VoiceInputMode,
  VoiceOfferPayload,
  VoiceStateBroadcastPayload,
} from './types';
import { useMultiplayerStore } from './useMultiplayerStore';
import { useVoiceStore, type VoiceInputDevice } from './useVoiceStore';
import {
  computeListenerForwardVector,
  computeSpatialVoiceParams,
  type SpatialListenerPose,
  type SpatialRoomContext,
} from './voiceSpatial';

const MAX_PENDING_ICE_PER_PEER = 64;
const VAD_INTERVAL_MS = 100;
const LOCAL_SPEAK_THRESHOLD = 0.032;
const REMOTE_SPEAK_THRESHOLD = 0.035;
const SPEAK_HANGOVER_MS = 260;

interface PeerAudioPipeline {
  stream: MediaStream;
  audioEl: HTMLAudioElement | null;
  sourceNode: MediaStreamAudioSourceNode | null;
  analyserNode: AnalyserNode | null;
  analyserBuf: Float32Array<ArrayBuffer> | null;
  lowpassNode: BiquadFilterNode | null;
  pannerNode: PannerNode | null;
  stereoPannerNode: StereoPannerNode | null;
  gainNode: GainNode | null;
  remoteSpokeAt: number;
  lastSpatialGain: number;
}

interface PeerConnectionEntry {
  peerId: string;
  pc: RTCPeerConnection;
  makingOffer: boolean;
  audio: PeerAudioPipeline | null;
}

function getIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const turnUrl = env?.VITE_TURN_URL?.trim();
  if (turnUrl) {
    const turnEntry: RTCIceServer = { urls: turnUrl };
    if (env?.VITE_TURN_USERNAME?.trim()) {
      turnEntry.username = env.VITE_TURN_USERNAME.trim();
    }
    if (env?.VITE_TURN_CREDENTIAL?.trim()) {
      turnEntry.credential = env.VITE_TURN_CREDENTIAL.trim();
    }
    servers.push(turnEntry);
  }
  return servers;
}

function createAudioContextSafe(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

function setAudioParamSmooth(
  param: AudioParam | undefined,
  value: number,
  now: number,
  timeConstant: number
): void {
  if (!param) return;
  if (typeof param.setTargetAtTime === 'function') {
    param.setTargetAtTime(value, now, timeConstant);
  } else {
    param.value = value;
  }
}

function computeRms(analyser: AnalyserNode, buf: Float32Array<ArrayBuffer>): number {
  if (typeof analyser.getFloatTimeDomainData === 'function') {
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i += 1) {
      sum += buf[i] * buf[i];
    }
    return Math.sqrt(sum / buf.length);
  }
  return 0;
}

class VoiceChatService {
  private audioCtx: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;

  private localStream: MediaStream | null = null;
  private localAudioTrack: MediaStreamTrack | null = null;
  private localSourceNode: MediaStreamAudioSourceNode | null = null;
  private localAnalyserNode: AnalyserNode | null = null;
  private localAnalyserBuf: Float32Array<ArrayBuffer> | null = null;
  private localSpokeAt = 0;
  private lastBroadcastedSpeaking = false;

  private readonly peers = new Map<string, PeerConnectionEntry>();
  private readonly pendingIceByPeer = new Map<string, RTCIceCandidateInit[]>();
  private readonly signaledSpeakingByPeer = new Map<string, boolean>();
  private readonly retryCountByPeer = new Map<string, number>();
  private readonly retryTimerByPeer = new Map<string, ReturnType<typeof setTimeout>>();

  private vadTimer: ReturnType<typeof setInterval> | null = null;
  private pttRequested = false;
  private micRequestInFlight: Promise<boolean> | null = null;
  private lastAppliedInputMode: VoiceInputMode = 'OPEN_MIC';
  private lastAppliedDeviceId = '';

  private getLocalPlayerId(): string {
    return useMultiplayerStore.getState().playerId;
  }

  private isPolitePeer(remoteId: string): boolean {
    return this.getLocalPlayerId() > remoteId;
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.audioCtx) return this.audioCtx;
    const ctx = createAudioContextSafe();
    if (!ctx) return null;
    this.audioCtx = ctx;
    if (typeof ctx.createGain === 'function') {
      const master = ctx.createGain();
      const lab = useLabStore.getState();
      master.gain.value = lab.voiceDeafened ? 0 : lab.voiceVolume;
      master.connect(ctx.destination);
      this.masterGainNode = master;
    }
    return ctx;
  }

  public unlockAudioContext(): void {
    let hasPausedRemoteAudio = false;
    for (const entry of this.peers.values()) {
      if (entry.audio?.audioEl?.paused) {
        hasPausedRemoteAudio = true;
        break;
      }
    }

    if (this.audioCtx?.state === 'running' && !hasPausedRemoteAudio) {
      return;
    }

    const ctx = this.ensureAudioContext();
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {});
    }

    if (hasPausedRemoteAudio) {
      for (const entry of this.peers.values()) {
        const el = entry.audio?.audioEl;
        if (el && el.paused && typeof el.play === 'function') {
          void el.play().catch(() => {});
        }
      }
    }
  }

  public joinAsListener(): void {
    const voice = useVoiceStore.getState();
    const lab = useLabStore.getState();
    this.lastAppliedInputMode = lab.voiceInputMode;
    this.lastAppliedDeviceId = lab.voiceMicDeviceId;

    if (!voice.joined) {
      voice.setLocalState({
        joined: true,
        role: this.localAudioTrack ? 'SPEAKER' : 'LISTENER',
        micEnabled: Boolean(this.localAudioTrack),
        micMuted: true,
        pttActive: false,
        localSpeaking: false,
        localLevel: 0,
        errorMessage: null,
      });
    }

    this.applyMasterGain();
    this.startVadLoop();
    this.broadcastLocalVoiceState();

    // Initiate connections to peers already joined if we are the deterministic initiator
    const peerStates = useVoiceStore.getState().peerStates;
    for (const [peerId, peer] of Object.entries(peerStates)) {
      if (peer.joined && peerId !== this.getLocalPlayerId()) {
        this.maybeInitiateConnection(peerId);
      }
    }
  }

  public async enableMic(deviceIdOverride?: string): Promise<boolean> {
    if (this.micRequestInFlight) {
      return this.micRequestInFlight;
    }

    const promise = this.enableMicInternal(deviceIdOverride);
    this.micRequestInFlight = promise;
    try {
      return await promise;
    } finally {
      if (this.micRequestInFlight === promise) {
        this.micRequestInFlight = null;
      }
    }
  }

  private async enableMicInternal(deviceIdOverride?: string): Promise<boolean> {
    this.unlockAudioContext();

    if (!useVoiceStore.getState().joined) {
      this.joinAsListener();
    }

    const isSecure = typeof window === 'undefined' ? true : window.isSecureContext !== false;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      useVoiceStore.getState().setLocalState({
        role: 'LISTENER',
        micEnabled: false,
        micMuted: true,
        pttActive: false,
        permissionState: isSecure ? 'no-device' : 'insecure',
        errorMessage: isSecure
          ? 'Browser ini tidak mendukung akses mikrofon. Mode Dengar tetap aktif.'
          : 'Mikrofon memerlukan koneksi aman (HTTPS / localhost). Mode Dengar tetap aktif.',
      });
      return false;
    }

    useVoiceStore.getState().setLocalState({
      permissionState: 'prompting',
      errorMessage: null,
    });

    const lab = useLabStore.getState();
    let targetDeviceId =
      deviceIdOverride !== undefined ? deviceIdOverride : lab.voiceMicDeviceId;

    const baseAudioConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: targetDeviceId
            ? { ...baseAudioConstraints, deviceId: { exact: targetDeviceId } }
            : baseAudioConstraints,
        });
      } catch (firstErr) {
        const firstErrName =
          firstErr && typeof firstErr === 'object' && 'name' in firstErr
            ? String((firstErr as { name?: unknown }).name ?? '')
            : '';
        if (
          targetDeviceId &&
          (firstErrName === 'OverconstrainedError' ||
            firstErrName === 'NotFoundError' ||
            firstErrName === 'DevicesNotFoundError')
        ) {
          // Saved device was unplugged: clear stale preference and retry with default microphone
          targetDeviceId = '';
          this.lastAppliedDeviceId = '';
          useLabStore.getState().updateSettings({ voiceMicDeviceId: '' });
          stream = await navigator.mediaDevices.getUserMedia({ audio: baseAudioConstraints });
        } else {
          throw firstErr;
        }
      }
      const tracks = stream.getAudioTracks();
      const track = tracks[0] ?? null;
      if (!track) {
        this.stopStream(stream);
        useVoiceStore.getState().setLocalState({
          role: 'LISTENER',
          micEnabled: false,
          micMuted: true,
          pttActive: false,
          permissionState: 'no-device',
          errorMessage: 'Mikrofon tidak ditemukan di perangkat ini. Mode Dengar tetap aktif.',
        });
        return false;
      }

      // Stop any previous local mic stream
      this.teardownLocalMicNodes();
      if (this.localStream) {
        this.stopStream(this.localStream);
      }

      this.localStream = stream;
      this.localAudioTrack = track;
      this.lastAppliedDeviceId = targetDeviceId;

      const currentMode = useLabStore.getState().voiceInputMode;
      const shouldTransmit = currentMode === 'OPEN_MIC' ? true : this.pttRequested;
      track.enabled = shouldTransmit;

      useVoiceStore.getState().setLocalState({
        joined: true,
        role: 'SPEAKER',
        micEnabled: true,
        micMuted: !shouldTransmit,
        pttActive: currentMode === 'PUSH_TO_TALK' && shouldTransmit,
        permissionState: 'granted',
        errorMessage: null,
      });

      this.setupLocalMicAnalyser(stream);
      this.startVadLoop();
      await this.upgradePeersWithLocalTrack(track, stream);
      this.broadcastLocalVoiceState();
      void this.refreshInputDevices();
      return true;
    } catch (err) {
      const errName =
        err && typeof err === 'object' && 'name' in err
          ? String((err as { name?: unknown }).name ?? '')
          : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        useVoiceStore.getState().setLocalState({
          role: 'LISTENER',
          micEnabled: false,
          micMuted: true,
          pttActive: false,
          permissionState: 'denied',
          errorMessage:
            'Izin mikrofon ditolak. Anda tetap bisa mendengar praktikan lain (Mode Dengar).',
        });
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        useVoiceStore.getState().setLocalState({
          role: 'LISTENER',
          micEnabled: false,
          micMuted: true,
          pttActive: false,
          permissionState: 'no-device',
          errorMessage: 'Mikrofon tidak ditemukan di perangkat ini. Mode Dengar tetap aktif.',
        });
      } else {
        useVoiceStore.getState().setLocalState({
          role: 'LISTENER',
          micEnabled: false,
          micMuted: true,
          pttActive: false,
          permissionState: 'denied',
          errorMessage: 'Gagal mengaktifkan mikrofon. Mode Dengar tetap aktif.',
        });
      }
      return false;
    }
  }

  public async toggleMic(): Promise<void> {
    this.unlockAudioContext();
    if (useLabStore.getState().voiceDeafened) {
      useLabStore.getState().updateSettings({ voiceDeafened: false });
      this.applyMasterGain();
    }
    const voice = useVoiceStore.getState();
    if (!voice.joined) {
      this.joinAsListener();
    }

    if (!useVoiceStore.getState().micEnabled || !this.localAudioTrack) {
      await this.enableMic();
      return;
    }

    const mode = useLabStore.getState().voiceInputMode;
    if (mode === 'OPEN_MIC') {
      const nextMuted = !useVoiceStore.getState().micMuted;
      this.localAudioTrack.enabled = !nextMuted;
      if (nextMuted) {
        this.lastBroadcastedSpeaking = false;
      }
      useVoiceStore.getState().setLocalState({
        micMuted: nextMuted,
        localSpeaking: nextMuted ? false : useVoiceStore.getState().localSpeaking,
        localLevel: nextMuted ? 0 : useVoiceStore.getState().localLevel,
      });
      this.broadcastLocalVoiceState();
    }
  }

  public async setPushToTalkActive(active: boolean): Promise<void> {
    this.pttRequested = active;
    if (active) {
      this.unlockAudioContext();
      if (useLabStore.getState().voiceDeafened) {
        useLabStore.getState().updateSettings({ voiceDeafened: false });
        this.applyMasterGain();
      }
      if (!useVoiceStore.getState().joined) {
        this.joinAsListener();
      }
      if (!useVoiceStore.getState().micEnabled || !this.localAudioTrack) {
        await this.enableMic();
        return;
      }
    }

    if (!this.localAudioTrack) {
      useVoiceStore.getState().setLocalState({
        pttActive: false,
        micMuted: true,
        localSpeaking: false,
        localLevel: 0,
      });
      return;
    }

    this.localAudioTrack.enabled = active;
    if (!active) {
      this.lastBroadcastedSpeaking = false;
    }
    useVoiceStore.getState().setLocalState({
      pttActive: active,
      micMuted: !active,
      localSpeaking: active ? useVoiceStore.getState().localSpeaking : false,
      localLevel: active ? useVoiceStore.getState().localLevel : 0,
    });
    this.broadcastLocalVoiceState();
  }

  public applySettingsFromLabStore(): void {
    const lab = useLabStore.getState();
    const voice = useVoiceStore.getState();

    this.applyMasterGain();

    // Enabling Deafen must immediately silence outgoing microphone transmission (prevent hot-mic)
    if (lab.voiceDeafened) {
      const wasTransmitting =
        Boolean(this.localAudioTrack?.enabled) || !voice.micMuted || voice.pttActive;
      if (wasTransmitting) {
        this.pttRequested = false;
        if (this.localAudioTrack) {
          this.localAudioTrack.enabled = false;
        }
        this.lastBroadcastedSpeaking = false;
        voice.setLocalState({
          micMuted: true,
          pttActive: false,
          localSpeaking: false,
          localLevel: 0,
        });
        this.broadcastLocalVoiceState();
      }
    }

    if (lab.voiceInputMode !== this.lastAppliedInputMode) {
      const prevMode = this.lastAppliedInputMode;
      this.lastAppliedInputMode = lab.voiceInputMode;

      if (voice.micEnabled && this.localAudioTrack) {
        if (lab.voiceInputMode === 'PUSH_TO_TALK') {
          this.pttRequested = false;
          this.localAudioTrack.enabled = false;
          this.lastBroadcastedSpeaking = false;
          voice.setLocalState({
            pttActive: false,
            micMuted: true,
            localSpeaking: false,
            localLevel: 0,
          });
          this.broadcastLocalVoiceState();
        } else if (prevMode === 'PUSH_TO_TALK' && lab.voiceInputMode === 'OPEN_MIC') {
          // Keep muted when switching back from PTT so mic never accidentally hot-mics
          this.pttRequested = false;
          this.localAudioTrack.enabled = false;
          this.lastBroadcastedSpeaking = false;
          voice.setLocalState({
            pttActive: false,
            micMuted: true,
            localSpeaking: false,
            localLevel: 0,
          });
          this.broadcastLocalVoiceState();
        }
      }
    }

    if (lab.voiceMicDeviceId !== this.lastAppliedDeviceId) {
      this.lastAppliedDeviceId = lab.voiceMicDeviceId;
      if (voice.micEnabled) {
        void this.enableMic(lab.voiceMicDeviceId);
      }
    }
  }

  public setPeerLocalMute(peerId: string, muted: boolean): void {
    useVoiceStore.getState().setPeerLocalMute(peerId, muted);
    const entry = this.peers.get(peerId);
    if (entry?.audio?.gainNode && this.audioCtx) {
      const lab = useLabStore.getState();
      const peerStore = useVoiceStore.getState().peerStates[peerId];
      const nextGain =
        lab.voiceDeafened || muted
          ? 0
          : entry.audio.lastSpatialGain * (peerStore?.localVolume ?? 1);
      setAudioParamSmooth(entry.audio.gainNode.gain, nextGain, this.audioCtx.currentTime, 0.03);
    }
  }

  public setPeerLocalVolume(peerId: string, volume: number): void {
    useVoiceStore.getState().setPeerLocalVolume(peerId, volume);
    const entry = this.peers.get(peerId);
    if (entry?.audio?.gainNode && this.audioCtx) {
      const lab = useLabStore.getState();
      const peerStore = useVoiceStore.getState().peerStates[peerId];
      const nextGain =
        lab.voiceDeafened || peerStore?.localMuted
          ? 0
          : entry.audio.lastSpatialGain * (peerStore?.localVolume ?? 1);
      setAudioParamSmooth(entry.audio.gainNode.gain, nextGain, this.audioCtx.currentTime, 0.03);
    }
  }

  public selectMicDevice(deviceId: string): void {
    useLabStore.getState().updateSettings({ voiceMicDeviceId: deviceId });
    this.lastAppliedDeviceId = deviceId;
    if (useVoiceStore.getState().micEnabled) {
      void this.enableMic(deviceId);
    }
  }

  public async refreshInputDevices(): Promise<VoiceInputDevice[]> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const inputs: VoiceInputDevice[] = [];
      let idx = 1;
      for (const dev of all) {
        if (dev.kind !== 'audioinput') continue;
        if (!dev.deviceId) continue;
        inputs.push({
          deviceId: dev.deviceId,
          label: dev.label?.trim() || `Mikrofon ${idx}`,
        });
        idx += 1;
      }
      useVoiceStore.getState().setInputDevices(inputs);
      return inputs;
    } catch {
      return [];
    }
  }

  public rebroadcastVoiceState(): void {
    if (!useVoiceStore.getState().joined) return;
    this.broadcastLocalVoiceState();
  }

  public handleNetworkReconnected(): void {
    const voice = useVoiceStore.getState();
    if (!voice.joined) return;

    this.retryCountByPeer.clear();
    for (const timer of this.retryTimerByPeer.values()) {
      clearTimeout(timer);
    }
    this.retryTimerByPeer.clear();

    this.broadcastLocalVoiceState();
    const myId = this.getLocalPlayerId();
    for (const [peerId, peer] of Object.entries(voice.peerStates)) {
      if (peer.joined && peerId !== myId && !this.peers.has(peerId)) {
        this.maybeInitiateConnection(peerId);
      }
    }
  }

  public handleRemoteVoiceState(payload: VoiceStateBroadcastPayload): void {
    const myId = this.getLocalPlayerId();
    if (!payload?.player_id || payload.player_id === myId) return;

    if (!payload.joined) {
      this.handlePeerLeft(payload.player_id);
      return;
    }

    const signaledSpeaking = Boolean(payload.speaking && !payload.muted);
    this.signaledSpeakingByPeer.set(payload.player_id, signaledSpeaking);

    useVoiceStore.getState().upsertPeerState(payload.player_id, {
      joined: true,
      micEnabled: Boolean(payload.mic_enabled),
      muted: Boolean(payload.muted),
      speaking: signaledSpeaking,
    });

    if (useVoiceStore.getState().joined) {
      this.maybeInitiateConnection(payload.player_id);
    }
  }

  public async handleRemoteOffer(senderId: string, payload: VoiceOfferPayload): Promise<void> {
    if (!senderId || senderId === this.getLocalPlayerId()) return;
    if (!useVoiceStore.getState().joined) return;

    const entry = this.getOrCreatePeerConnection(senderId, { isOfferer: false });
    if (!entry) return;

    const pc = entry.pc;
    const offerCollision = entry.makingOffer || pc.signalingState !== 'stable';
    const polite = this.isPolitePeer(senderId);

    if (offerCollision && !polite) {
      return;
    }

    try {
      if (offerCollision && polite) {
        try {
          await pc.setLocalDescription({ type: 'rollback' });
        } catch {
          // Ignore rollback failure in partial/mock RTCPeerConnection implementations
        }
      }

      const remoteDesc =
        typeof RTCSessionDescription === 'function'
          ? new RTCSessionDescription(payload.sdp)
          : payload.sdp;
      await pc.setRemoteDescription(remoteDesc);
      await this.flushPendingIce(senderId, pc);

      if (this.localAudioTrack && this.localStream) {
        await this.attachLocalTrackToPeer(pc, this.localAudioTrack, this.localStream);
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      multiplayerService.sendVoiceAnswer(senderId, {
        type: answer.type,
        sdp: answer.sdp,
      });
    } catch {
      // Ignore transient signaling errors
    }
  }

  public async handleRemoteAnswer(senderId: string, payload: VoiceAnswerPayload): Promise<void> {
    if (!senderId || senderId === this.getLocalPlayerId()) return;
    const entry = this.peers.get(senderId);
    if (!entry) return;
    const pc = entry.pc;
    if (pc.signalingState !== 'have-local-offer') return;

    try {
      const remoteDesc =
        typeof RTCSessionDescription === 'function'
          ? new RTCSessionDescription(payload.sdp)
          : payload.sdp;
      await pc.setRemoteDescription(remoteDesc);
      await this.flushPendingIce(senderId, pc);
    } catch {
      // Ignore stale answer errors
    }
  }

  public async handleRemoteIce(senderId: string, payload: VoiceIcePayload): Promise<void> {
    if (!senderId || senderId === this.getLocalPlayerId() || !payload?.candidate) return;
    const entry = this.peers.get(senderId);
    if (!entry || !entry.pc.remoteDescription) {
      const queue = this.pendingIceByPeer.get(senderId) ?? [];
      if (queue.length < MAX_PENDING_ICE_PER_PEER) {
        queue.push(payload.candidate);
        this.pendingIceByPeer.set(senderId, queue);
      }
      return;
    }

    try {
      const ice =
        typeof RTCIceCandidate === 'function'
          ? new RTCIceCandidate(payload.candidate)
          : payload.candidate;
      await entry.pc.addIceCandidate(ice);
    } catch {
      // Ignore invalid or late ICE candidate
    }
  }

  public handlePeerLeft(peerId: string): void {
    if (!peerId) return;
    this.pendingIceByPeer.delete(peerId);
    this.signaledSpeakingByPeer.delete(peerId);
    this.retryCountByPeer.delete(peerId);
    const retryTimer = this.retryTimerByPeer.get(peerId);
    if (retryTimer) {
      clearTimeout(retryTimer);
      this.retryTimerByPeer.delete(peerId);
    }
    const entry = this.peers.get(peerId);
    if (entry) {
      this.disposePeerEntry(entry);
      this.peers.delete(peerId);
    }
    useVoiceStore.getState().removePeer(peerId);
  }

  public leaveVoice(): void {
    const wasJoined = useVoiceStore.getState().joined;
    this.pttRequested = false;
    this.lastBroadcastedSpeaking = false;

    if (this.vadTimer) {
      clearInterval(this.vadTimer);
      this.vadTimer = null;
    }

    for (const timer of this.retryTimerByPeer.values()) {
      clearTimeout(timer);
    }
    this.retryTimerByPeer.clear();
    this.retryCountByPeer.clear();
    this.signaledSpeakingByPeer.clear();

    for (const entry of this.peers.values()) {
      this.disposePeerEntry(entry);
    }
    this.peers.clear();
    this.pendingIceByPeer.clear();

    this.teardownLocalMicNodes();
    if (this.localStream) {
      this.stopStream(this.localStream);
      this.localStream = null;
    }
    this.localAudioTrack = null;

    if (wasJoined) {
      multiplayerService.broadcastVoiceState({
        joined: false,
        mic_enabled: false,
        muted: true,
        speaking: false,
      });
    }

    useVoiceStore.getState().resetVoiceRuntime();
  }

  public updateSpatialAudio(
    listenerPose: SpatialListenerPose,
    remotePositions: Record<string, PlayerPosition>,
    roomContext: SpatialRoomContext
  ): void {
    const voice = useVoiceStore.getState();
    if (!voice.joined) return;

    const lab = useLabStore.getState();
    const ctx = this.audioCtx;
    const now = ctx?.currentTime ?? 0;

    if (ctx?.listener) {
      const fwd = computeListenerForwardVector(listenerPose.yaw, listenerPose.pitch);
      const listener = ctx.listener as AudioListener & {
        setPosition?: (x: number, y: number, z: number) => void;
        setOrientation?: (
          fx: number,
          fy: number,
          fz: number,
          ux: number,
          uy: number,
          uz: number
        ) => void;
      };
      if (listener.positionX && listener.forwardX) {
        setAudioParamSmooth(listener.positionX, listenerPose.x, now, 0.03);
        setAudioParamSmooth(listener.positionY, listenerPose.y, now, 0.03);
        setAudioParamSmooth(listener.positionZ, listenerPose.z, now, 0.03);
        setAudioParamSmooth(listener.forwardX, fwd.x, now, 0.03);
        setAudioParamSmooth(listener.forwardY, fwd.y, now, 0.03);
        setAudioParamSmooth(listener.forwardZ, fwd.z, now, 0.03);
        setAudioParamSmooth(listener.upX, 0, now, 0.03);
        setAudioParamSmooth(listener.upY, 1, now, 0.03);
        setAudioParamSmooth(listener.upZ, 0, now, 0.03);
      } else if (
        typeof listener.setPosition === 'function' &&
        typeof listener.setOrientation === 'function'
      ) {
        listener.setPosition(listenerPose.x, listenerPose.y, listenerPose.z);
        listener.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
      }
    }

    const peerStates = voice.peerStates;
    for (const [peerId, entry] of this.peers.entries()) {
      const speakerPos = remotePositions[peerId];
      if (!speakerPos) continue;

      const effectiveRoomContext: SpatialRoomContext = {
        ...roomContext,
        glassDoorOpen: roomContext.glassDoorOpen ?? lab.glassDoorOpen,
      };
      const params = computeSpatialVoiceParams(listenerPose, speakerPos, effectiveRoomContext);
      const peerStore = peerStates[peerId];
      const localMuted = peerStore?.localMuted ?? false;
      const localVolume = peerStore?.localVolume ?? 1;
      const finalGain = lab.voiceDeafened || localMuted ? 0 : params.gain * localVolume;

      if (entry.audio) {
        entry.audio.lastSpatialGain = params.gain;
        if (entry.audio.gainNode) {
          setAudioParamSmooth(entry.audio.gainNode.gain, finalGain, now, 0.04);
        }
        if (entry.audio.lowpassNode) {
          setAudioParamSmooth(entry.audio.lowpassNode.frequency, params.lowpassHz, now, 0.05);
        }

        if (entry.audio.pannerNode) {
          const panner = entry.audio.pannerNode as PannerNode & {
            setPosition?: (x: number, y: number, z: number) => void;
          };
          const px = roomContext.spatialMode === 'GLOBAL' ? listenerPose.x : speakerPos.x;
          const py = roomContext.spatialMode === 'GLOBAL' ? listenerPose.y : speakerPos.y;
          const pz = roomContext.spatialMode === 'GLOBAL' ? listenerPose.z : speakerPos.z;
          if (panner.positionX) {
            setAudioParamSmooth(panner.positionX, px, now, 0.03);
            setAudioParamSmooth(panner.positionY, py, now, 0.03);
            setAudioParamSmooth(panner.positionZ, pz, now, 0.03);
          } else if (typeof panner.setPosition === 'function') {
            panner.setPosition(px, py, pz);
          }
        } else if (entry.audio.stereoPannerNode) {
          setAudioParamSmooth(
            entry.audio.stereoPannerNode.pan,
            roomContext.spatialMode === 'GLOBAL' ? 0 : params.pan,
            now,
            0.03
          );
        }
      }

      const roundedDist = Number(params.distance.toFixed(1));
      if (
        peerStore &&
        (peerStore.audible !== params.audible ||
          peerStore.occluded !== params.occluded ||
          peerStore.distance !== roundedDist)
      ) {
        useVoiceStore.getState().patchPeerState(peerId, {
          audible: params.audible,
          occluded: params.occluded,
          distance: roundedDist,
        });
      }
    }
  }

  private applyMasterGain(): void {
    if (!this.masterGainNode || !this.audioCtx) return;
    const lab = useLabStore.getState();
    const target = lab.voiceDeafened ? 0 : lab.voiceVolume;
    setAudioParamSmooth(this.masterGainNode.gain, target, this.audioCtx.currentTime, 0.03);
  }

  private broadcastLocalVoiceState(): void {
    const voice = useVoiceStore.getState();
    multiplayerService.broadcastVoiceState({
      joined: voice.joined,
      mic_enabled: voice.micEnabled,
      muted: voice.micMuted,
      speaking: voice.localSpeaking && !voice.micMuted,
    });
  }

  private maybeInitiateConnection(peerId: string): void {
    if (this.peers.has(peerId)) return;
    if (this.getLocalPlayerId() < peerId) {
      const entry = this.getOrCreatePeerConnection(peerId, { isOfferer: true });
      if (entry) {
        void this.sendOfferToPeer(peerId);
      }
    }
  }

  private getOrCreatePeerConnection(
    peerId: string,
    options: { isOfferer: boolean } = { isOfferer: false }
  ): PeerConnectionEntry | null {
    const existing = this.peers.get(peerId);
    if (existing) return existing;

    if (typeof RTCPeerConnection !== 'function') {
      return null;
    }

    const pc = new RTCPeerConnection({ iceServers: getIceServers() });
    const entry: PeerConnectionEntry = {
      peerId,
      pc,
      makingOffer: false,
      audio: null,
    };

    // Only pre-create local track / recvonly transceiver when initiating an offer.
    // Answerers attach tracks AFTER setRemoteDescription so Unified Plan never creates orphan m-lines.
    if (options.isOfferer) {
      if (this.localAudioTrack && this.localStream) {
        if (typeof pc.addTrack === 'function') {
          pc.addTrack(this.localAudioTrack, this.localStream);
        }
      } else if (typeof pc.addTransceiver === 'function') {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const init =
          typeof event.candidate.toJSON === 'function'
            ? event.candidate.toJSON()
            : {
                candidate: event.candidate.candidate,
                sdpMid: event.candidate.sdpMid,
                sdpMLineIndex: event.candidate.sdpMLineIndex,
              };
        multiplayerService.sendVoiceIce(peerId, init);
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams?.[0] ?? (event.track ? new MediaStream([event.track]) : null);
      if (stream) {
        this.attachRemoteStream(entry, stream);
      }
    };

    pc.onconnectionstatechange = () => {
      useVoiceStore.getState().upsertPeerState(peerId, {
        connectionState: pc.connectionState,
      });
      if (pc.connectionState === 'connected') {
        this.retryCountByPeer.delete(peerId);
        return;
      }
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        const current = this.peers.get(peerId);
        if (current === entry) {
          this.disposePeerEntry(entry);
          this.peers.delete(peerId);
          if (pc.connectionState === 'failed') {
            this.schedulePeerReconnect(peerId);
          }
        }
      }
    };

    this.peers.set(peerId, entry);
    useVoiceStore.getState().upsertPeerState(peerId, {
      joined: true,
      connectionState: pc.connectionState ?? 'new',
    });

    return entry;
  }

  private schedulePeerReconnect(peerId: string): void {
    const voice = useVoiceStore.getState();
    if (!voice.joined || !voice.peerStates[peerId]?.joined) return;
    const attempts = this.retryCountByPeer.get(peerId) ?? 0;
    if (attempts >= 2 || this.retryTimerByPeer.has(peerId)) return;

    this.retryCountByPeer.set(peerId, attempts + 1);
    const timer = setTimeout(() => {
      this.retryTimerByPeer.delete(peerId);
      const latest = useVoiceStore.getState();
      if (!latest.joined || !latest.peerStates[peerId]?.joined || this.peers.has(peerId)) {
        return;
      }
      if (this.getLocalPlayerId() < peerId) {
        this.maybeInitiateConnection(peerId);
      } else {
        this.broadcastLocalVoiceState();
      }
    }, 2000);
    this.retryTimerByPeer.set(peerId, timer);
  }

  private async attachLocalTrackToPeer(
    pc: RTCPeerConnection,
    track: MediaStreamTrack,
    stream: MediaStream
  ): Promise<void> {
    if (typeof pc.getTransceivers === 'function') {
      const transceivers = pc.getTransceivers();
      const negotiated = transceivers.find(
        (t) =>
          t.mid !== null &&
          (t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio')
      );
      const audioTransceiver =
        negotiated ??
        transceivers.find(
          (t) => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio'
        ) ??
        (transceivers.length === 1 ? transceivers[0] : undefined);

      if (audioTransceiver) {
        audioTransceiver.direction = 'sendrecv';
        if (audioTransceiver.sender && typeof audioTransceiver.sender.replaceTrack === 'function') {
          if (audioTransceiver.sender.track !== track) {
            await audioTransceiver.sender.replaceTrack(track);
          }
          const senderWithStreams = audioTransceiver.sender as RTCRtpSender & {
            setStreams?: (...streams: MediaStream[]) => void;
          };
          if (typeof senderWithStreams.setStreams === 'function') {
            senderWithStreams.setStreams(stream);
          }
          return;
        }
      }
    }

    if (typeof pc.addTrack === 'function') {
      const alreadyAdded =
        typeof pc.getSenders === 'function' &&
        pc.getSenders().some((sender) => sender.track === track);
      if (!alreadyAdded) {
        pc.addTrack(track, stream);
      }
    }
  }

  private async sendOfferToPeer(peerId: string): Promise<void> {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    const pc = entry.pc;
    try {
      entry.makingOffer = true;
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      multiplayerService.sendVoiceOffer(peerId, {
        type: offer.type,
        sdp: offer.sdp,
      });
    } catch {
      // Ignore offer creation failure during teardown
    } finally {
      entry.makingOffer = false;
    }
  }

  private async upgradePeersWithLocalTrack(
    track: MediaStreamTrack,
    stream: MediaStream
  ): Promise<void> {
    for (const [peerId, entry] of this.peers.entries()) {
      await this.attachLocalTrackToPeer(entry.pc, track, stream);
      await this.sendOfferToPeer(peerId);
    }
  }

  private async flushPendingIce(peerId: string, pc: RTCPeerConnection): Promise<void> {
    const queued = this.pendingIceByPeer.get(peerId);
    if (!queued || queued.length === 0) return;
    this.pendingIceByPeer.delete(peerId);
    for (const candidate of queued) {
      try {
        const ice =
          typeof RTCIceCandidate === 'function' ? new RTCIceCandidate(candidate) : candidate;
        await pc.addIceCandidate(ice);
      } catch {
        // Ignore stale candidate
      }
    }
  }

  private attachRemoteStream(entry: PeerConnectionEntry, stream: MediaStream): void {
    const incomingTrack = stream.getAudioTracks?.()[0] ?? null;
    const existingTrack = entry.audio?.stream.getAudioTracks?.()[0] ?? null;
    if (
      entry.audio &&
      (entry.audio.stream === stream ||
        (incomingTrack !== null && existingTrack !== null && incomingTrack === existingTrack))
    ) {
      return;
    }
    this.disposePeerAudio(entry);

    // Chrome WebRTC + Web Audio quirk: muted hidden <audio> kickstarts Chromium's decoder
    let audioEl: HTMLAudioElement | null = null;
    if (typeof document !== 'undefined') {
      try {
        const el = document.createElement('audio');
        el.muted = true;
        el.autoplay = true;
        (el as HTMLAudioElement & { playsInline: boolean }).playsInline = true;
        el.srcObject = stream;
        if (typeof el.play === 'function') {
          void el.play().catch(() => {});
        }
        audioEl = el;
      } catch {
        audioEl = null;
      }
    }

    const ctx = this.ensureAudioContext();
    let sourceNode: MediaStreamAudioSourceNode | null = null;
    let analyserNode: AnalyserNode | null = null;
    let analyserBuf: Float32Array<ArrayBuffer> | null = null;
    let lowpassNode: BiquadFilterNode | null = null;
    let pannerNode: PannerNode | null = null;
    let stereoPannerNode: StereoPannerNode | null = null;
    let gainNode: GainNode | null = null;

    if (ctx && typeof ctx.createMediaStreamSource === 'function') {
      try {
        sourceNode = ctx.createMediaStreamSource(stream);
        if (typeof ctx.createAnalyser === 'function') {
          analyserNode = ctx.createAnalyser();
          analyserNode.fftSize = 256;
          analyserBuf = new Float32Array(new ArrayBuffer(analyserNode.fftSize * 4));
          sourceNode.connect(analyserNode);
        }

        if (typeof ctx.createBiquadFilter === 'function') {
          lowpassNode = ctx.createBiquadFilter();
          lowpassNode.type = 'lowpass';
          lowpassNode.frequency.value = 20000;
          lowpassNode.Q.value = 0.7;
        }

        if (typeof ctx.createPanner === 'function') {
          pannerNode = ctx.createPanner();
          pannerNode.panningModel = 'HRTF';
          pannerNode.distanceModel = 'linear';
          pannerNode.refDistance = 1;
          pannerNode.maxDistance = 1000;
          pannerNode.rolloffFactor = 0;
        } else if (typeof ctx.createStereoPanner === 'function') {
          stereoPannerNode = ctx.createStereoPanner();
          stereoPannerNode.pan.value = 0;
        }

        if (typeof ctx.createGain === 'function') {
          gainNode = ctx.createGain();
          gainNode.gain.value = 0;
        }

        let current: AudioNode = sourceNode;
        if (lowpassNode) {
          current.connect(lowpassNode);
          current = lowpassNode;
        }
        if (pannerNode) {
          current.connect(pannerNode);
          current = pannerNode;
        } else if (stereoPannerNode) {
          current.connect(stereoPannerNode);
          current = stereoPannerNode;
        }
        if (gainNode) {
          current.connect(gainNode);
          current = gainNode;
        }
        current.connect(this.masterGainNode ?? ctx.destination);
      } catch {
        // Fallback safely in partial audio environments
      }
    }

    entry.audio = {
      stream,
      audioEl,
      sourceNode,
      analyserNode,
      analyserBuf,
      lowpassNode,
      pannerNode,
      stereoPannerNode,
      gainNode,
      remoteSpokeAt: 0,
      lastSpatialGain: 0,
    };
  }

  private setupLocalMicAnalyser(stream: MediaStream): void {
    this.teardownLocalMicNodes();
    const ctx = this.ensureAudioContext();
    if (!ctx || typeof ctx.createMediaStreamSource !== 'function' || typeof ctx.createAnalyser !== 'function') {
      return;
    }
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      // Do NOT connect local mic to destination to avoid self-echo
      this.localSourceNode = source;
      this.localAnalyserNode = analyser;
      this.localAnalyserBuf = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    } catch {
      this.teardownLocalMicNodes();
    }
  }

  private teardownLocalMicNodes(): void {
    try {
      this.localSourceNode?.disconnect();
      this.localAnalyserNode?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    this.localSourceNode = null;
    this.localAnalyserNode = null;
    this.localAnalyserBuf = null;
  }

  private startVadLoop(): void {
    if (this.vadTimer) return;
    this.vadTimer = setInterval(() => {
      const voice = useVoiceStore.getState();
      if (!voice.joined) return;
      const now = Date.now();

      // Local VAD
      if (
        voice.micEnabled &&
        !voice.micMuted &&
        this.localAudioTrack?.enabled &&
        this.localAnalyserNode &&
        this.localAnalyserBuf
      ) {
        const rms = computeRms(this.localAnalyserNode, this.localAnalyserBuf);
        const level = Math.min(1, rms * 6.5);
        if (rms >= LOCAL_SPEAK_THRESHOLD) {
          this.localSpokeAt = now;
        }
        const speaking = now - this.localSpokeAt <= SPEAK_HANGOVER_MS;
        if (voice.localSpeaking !== speaking || Math.abs(voice.localLevel - level) > 0.06) {
          voice.setLocalState({ localSpeaking: speaking, localLevel: level });
        }
        if (speaking !== this.lastBroadcastedSpeaking) {
          this.lastBroadcastedSpeaking = speaking;
          this.broadcastLocalVoiceState();
        }
      } else if (voice.localSpeaking || voice.localLevel > 0) {
        voice.setLocalState({ localSpeaking: false, localLevel: 0 });
        if (this.lastBroadcastedSpeaking) {
          this.lastBroadcastedSpeaking = false;
          this.broadcastLocalVoiceState();
        }
      }

      // Remote peer VAD combined with signaled remote speaking so quiet/suspended analyser never flickers
      for (const [peerId, entry] of this.peers.entries()) {
        const audio = entry.audio;
        if (!audio?.analyserNode || !audio.analyserBuf) continue;
        const rms = computeRms(audio.analyserNode, audio.analyserBuf);
        const level = Math.min(1, rms * 6.5);
        if (rms >= REMOTE_SPEAK_THRESHOLD) {
          audio.remoteSpokeAt = now;
        }
        const analyserSpeaking = now - audio.remoteSpokeAt <= SPEAK_HANGOVER_MS;
        const signaledSpeaking = this.signaledSpeakingByPeer.get(peerId) ?? false;
        const peerStore = useVoiceStore.getState().peerStates[peerId];
        const peerMuted = peerStore?.muted ?? false;
        const speaking = !peerMuted && (signaledSpeaking || analyserSpeaking);
        if (
          peerStore &&
          (peerStore.speaking !== speaking || Math.abs(peerStore.level - level) > 0.08)
        ) {
          useVoiceStore.getState().patchPeerState(peerId, { speaking, level });
        }
      }
    }, VAD_INTERVAL_MS);
  }

  private disposePeerAudio(entry: PeerConnectionEntry): void {
    const audio = entry.audio;
    if (!audio) return;
    try {
      audio.sourceNode?.disconnect();
      audio.analyserNode?.disconnect();
      audio.lowpassNode?.disconnect();
      audio.pannerNode?.disconnect();
      audio.stereoPannerNode?.disconnect();
      audio.gainNode?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    if (audio.audioEl) {
      try {
        audio.audioEl.pause();
        audio.audioEl.srcObject = null;
      } catch {
        // Ignore cleanup errors
      }
    }
    entry.audio = null;
  }

  private disposePeerEntry(entry: PeerConnectionEntry): void {
    this.disposePeerAudio(entry);
    try {
      entry.pc.onicecandidate = null;
      entry.pc.ontrack = null;
      entry.pc.onconnectionstatechange = null;
      entry.pc.close();
    } catch {
      // Ignore close errors
    }
  }

  private stopStream(stream: MediaStream): void {
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore stop errors
      }
    }
  }

  public getPeerCountForTests(): number {
    return this.peers.size;
  }

  public getPendingIceCountForTests(peerId: string): number {
    return this.pendingIceByPeer.get(peerId)?.length ?? 0;
  }
}

export const voiceChatService = new VoiceChatService();
