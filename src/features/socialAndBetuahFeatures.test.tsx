import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { buildBetuahVenue } from '../lab3d/BetuahBuilder';
import {
  createBetuahFoodMesh,
  createHeldBetuahFood,
  createHeldBetuahOrderSlip,
} from '../lab3d/BetuahFoodModels';
import { BETUAH_NUMBERED_TABLES, getBetuahTableByNumber } from '../lab3d/betuahLayout';
import { createSharedLabTextures } from '../lab3d/proceduralTextures';
import { createRealisticPortal } from '../lab3d/RealisticPortalMesh';
import { buildLabRoom } from '../lab3d/RoomBuilder';
import {
  getRemoteBetuahSeatOccupant,
  getRemoteLecturerSeatOccupant,
  getRemoteWorkstationSeatOccupant,
  LECTURER_CHAIR_OCCUPANCY_POS,
  shouldYieldSeatToOccupant,
} from '../lab3d/seatOccupancy';
import { sanitizeDirectVideoUrl } from '../lab3d/betuahTvChannels';
import { RemoteAvatarManager } from '../lab3d/RemoteAvatarManager';
import { buildPcMirrorMediaKey, parseProjectorMediaKey } from '../lab3d/youtubeUtils';
import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import { resetAllWorkstationsFactory, useLabStore, WORKSTATION_IDS } from '../store';

describe('Reply Chat, InFocus PC Mirror, 3D Emotes (1-4), and Warmindo Betuah Cashier', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetAllWorkstationsFactory();
    useLabStore.getState().resetLabSession();
    useMultiplayerStore.getState().resetSessionState();
    vi.restoreAllMocks();
  });

  it('supports replying to a chat message with quoted snippet, Escape-to-cancel reply, and XSS-safe rendering', async () => {
    const user = userEvent.setup();
    useMultiplayerStore.getState().setUsername('Nadia');
    useLabStore.getState().startRoaming();

    render(<App />);

    act(() => {
      useMultiplayerStore.getState().addChatMessage({
        id: 'msg-orig-1',
        sender_id: 'peer-1',
        username: 'Raka',
        avatar_color: '#0ea5e9',
        text: '<b>Halo</b> cara ubah boot order gimana?',
        location: 'LAB',
        seated_pc_id: 'PC-03',
        kind: 'chat',
        sent_at: Date.now(),
      });
    });

    await user.click(screen.getByTestId('toggle-chat-btn'));
    expect(screen.getByTestId('lab-chat-panel')).toBeInTheDocument();

    // Click Balas -> reply banner shows original author & plain text snippet
    await user.click(screen.getByTestId('chat-reply-btn-msg-orig-1'));
    const banner = screen.getByTestId('chat-reply-banner');
    expect(banner).toHaveTextContent('Membalas Raka');
    expect(banner).toHaveTextContent('<b>Halo</b> cara ubah boot order gimana?');
    expect(banner.querySelector('b')).toBeNull();

    // Pressing Escape cancels reply WITHOUT closing chat panel
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('chat-reply-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('lab-chat-panel')).toBeInTheDocument();

    // Re-select reply and send answer
    await user.click(screen.getByTestId('chat-reply-btn-msg-orig-1'));
    await user.type(screen.getByTestId('chat-message-input'), 'Buka tab Boot lalu F10!{Enter}');

    expect(screen.queryByTestId('chat-reply-banner')).not.toBeInTheDocument();
    const msgs = useMultiplayerStore.getState().chatMessages;
    const replyMsg = msgs[msgs.length - 1];
    expect(replyMsg.reply_to).toEqual({
      id: 'msg-orig-1',
      username: 'Raka',
      text: '<b>Halo</b> cara ubah boot order gimana?',
    });
    const quoteEl = screen.getByTestId(`chat-reply-quote-${replyMsg.id}`);
    expect(quoteEl).toHaveTextContent('Raka');
    expect(quoteEl).toHaveTextContent('<b>Halo</b> cara ubah boot order gimana?');
    expect(quoteEl.querySelector('b')).toBeNull();
  });

  it('mirrors student workstation PC-01..PC-16 onto the InFocus projector even when lab Internet router is offline', async () => {
    const user = userEvent.setup();
    expect(parseProjectorMediaKey(buildPcMirrorMediaKey('PC-07'))).toEqual({
      provider: 'pc',
      kind: 'mirror',
      id: 'PC-07',
      key: 'pc:PC-07',
    });
    expect(parseProjectorMediaKey('pc:PC-99')).toBeNull();

    useLabStore.getState().startRoaming();
    useLabStore.getState().setLabNetworkOnline(false);
    useLabStore.getState().setProjectorModalOpen(true);

    render(<App />);

    expect(screen.getByTestId('projector-control-modal')).toBeInTheDocument();
    await user.selectOptions(screen.getByTestId('projector-mirror-pc-select'), 'PC-04');
    await user.click(screen.getByTestId('projector-mirror-pc-btn'));

    expect(useLabStore.getState().projectorVideoId).toBe('pc:PC-04');
    expect(useLabStore.getState().projectorModalOpen).toBe(false);

    const mirrorScreen = screen.getByTestId('projector-pc-mirror-screen');
    expect(mirrorScreen).toBeInTheDocument();
    expect(mirrorScreen).toHaveTextContent('MIRROR PC-04');
    expect(mirrorScreen).toHaveTextContent('HDMI 2 · PC LIVE');
  });

  it('triggers 3D avatar emotes via keys 1-4 and HUD picker, isolates Whiteboard keys, and animates remote avatars', async () => {
    const user = userEvent.setup();
    useLabStore.getState().startRoaming();

    render(<App />);

    // Keys 1..4 toggle the 4 emotes in ROAMING
    await user.keyboard('1');
    expect(useLabStore.getState().activeEmote).toBe('RAISE_HAND');
    await user.keyboard('1');
    expect(useLabStore.getState().activeEmote).toBeNull();

    await user.keyboard('3');
    expect(useLabStore.getState().activeEmote).toBe('DANCE');

    // HUD Emote Picker toggles and stops emotes cleanly
    await user.click(screen.getByTestId('toggle-emote-btn'));
    expect(screen.getByTestId('emote-picker-bar')).toBeInTheDocument();
    await user.click(screen.getByTestId('emote-btn-WAVE'));
    expect(useLabStore.getState().activeEmote).toBe('WAVE');
    await user.click(screen.getByTestId('emote-stop-btn'));
    expect(useLabStore.getState().activeEmote).toBeNull();

    // Whiteboard Digit1 must select marker color and NOT trigger RAISE_HAND emote
    act(() => {
      // The whiteboard is only reachable inside the Lab (the player spawns in the kost now)
      useLabStore.getState().setPlayerInLabRoom(true);
      useLabStore.getState().focusWhiteboard();
      useLabStore.getState().finishTransitionToWhiteboard();
    });
    await user.keyboard('1');
    expect(useLabStore.getState().activeEmote).toBeNull();
    expect(useLabStore.getState().whiteboardColor).toBe('#111827');

    // RemoteAvatarManager syncs and animates remote avatar emote poses
    const scene = new THREE.Scene();
    const manager = new RemoteAvatarManager(scene, { autoLoadAssets: false });
    const peerId = '77777777-7777-4777-8777-777777777777';

    manager.syncState('self-id', [], {
      [peerId]: {
        eventId: 'ev-emote-1',
        player_id: peerId,
        username: 'Bima',
        avatar_color: '#f59e0b',
        position: { x: 0, y: 1.66, z: 4 },
        rotation: { yaw: 0, pitch: 0 },
        animation_state: 'idle',
        seated_pc_id: null,
        emote: 'RAISE_HAND',
        sent_at: Date.now(),
      },
    });
    manager.update(0.05);

    const group = scene.getObjectByName('remote-player-avatars');
    const avatarRoot = group?.getObjectByName(`remote-avatar-${peerId}`);
    expect(avatarRoot?.userData.activeEmote).toBe('RAISE_HAND');

    manager.dispose();
  });

  it('orders Indomie/Es Teh at Warmindo Betuah cashier, carries while seated, eats/sips, places, tosses, and builds 3D props & hitboxes', async () => {
    const user = userEvent.setup();

    // 1. Verify Betuah 3D cashier & dining table interactable hitboxes + 3D food meshes
    const scene = new THREE.Scene();
    const betuah = buildBetuahVenue(scene);
    const cashierHits = betuah.interactables.filter((o) => o.userData?.part === 'BETUAH_CASHIER');
    const tableHits = betuah.interactables.filter((o) => o.userData?.part === 'BETUAH_TABLE');
    expect(cashierHits.length).toBe(1);
    expect(tableHits.length).toBeGreaterThanOrEqual(18);
    betuah.dispose();

    const gorengMesh = createBetuahFoodMesh('INDOMIE_GORENG');
    const rebusMesh = createBetuahFoodMesh('INDOMIE_REBUS');
    const esTehMesh = createBetuahFoodMesh('ES_TEH');
    expect(gorengMesh.children.length).toBeGreaterThan(4);
    expect(rebusMesh.children.length).toBeGreaterThan(5);
    expect(esTehMesh.children.length).toBeGreaterThan(3);

    const heldRig = createHeldBetuahFood();
    heldRig.setItem('INDOMIE_GORENG');
    expect(heldRig.group.visible).toBe(true);
    heldRig.setItem(null);
    expect(heldRig.group.visible).toBe(false);
    heldRig.dispose();

    // 2. Order Indomie Goreng via BetuahCashierModal -> appears in HUD while Roaming & Seated
    useLabStore.getState().startRoaming();
    useLabStore.getState().teleportToLocation('BETUAH');
    useLabStore.getState().setBetuahCashierModalOpen(true);

    render(<App />);
    expect(screen.getByTestId('betuah-cashier-modal')).toBeInTheDocument();

    // Escape closes cashier modal without entering PAUSED
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('betuah-cashier-modal')).not.toBeInTheDocument();
    expect(useLabStore.getState().interactionMode).toBe('ROAMING');

    // Re-open cashier and order Indomie Goreng Telur
    act(() => {
      useLabStore.getState().setBetuahCashierModalOpen(true);
    });
    await user.click(screen.getByTestId('order-INDOMIE_GORENG-btn'));
    expect(screen.queryByTestId('betuah-cashier-modal')).not.toBeInTheDocument();
    expect(useLabStore.getState().heldBetuahFood).toBe('INDOMIE_GORENG');
    expect(screen.getByTestId('held-betuah-food-hud')).toHaveTextContent('Indomie Goreng Telur');
    expect(screen.getByTestId('betuah-food-bites-badge')).toHaveTextContent('4/4');

    // Sit at L2 stool while holding Indomie Goreng -> HUD stays visible!
    act(() => {
      useLabStore.getState().sitAtBetuahChair({ x: 43, y: 4.73, z: 0, yaw: 0, floor: 2 });
      useLabStore.getState().finishTransitionToBetuahSeat();
    });
    expect(useLabStore.getState().interactionMode).toBe('BETUAH_SEAT');
    expect(screen.getByTestId('held-betuah-food-hud')).toBeInTheDocument();

    // Eat bites via button until finished
    await user.click(screen.getByTestId('betuah-food-eat-btn'));
    expect(screen.getByTestId('betuah-food-bites-badge')).toHaveTextContent('3/4');

    // Place held bowl -> added to placedBetuahFoods & hand cleared
    await user.click(screen.getByTestId('betuah-food-place-btn'));
    expect(useLabStore.getState().heldBetuahFood).toBeNull();
    expect(useLabStore.getState().placedBetuahFoods.length).toBe(1);
    expect(useLabStore.getState().placedBetuahFoods[0].item).toBe('INDOMIE_GORENG');

    // Order Es Teh Manis Jumbo and toss it
    act(() => {
      useLabStore.getState().orderBetuahFood('ES_TEH');
    });
    expect(screen.getByTestId('held-betuah-food-hud')).toHaveTextContent('Es Teh Manis Jumbo');
    await user.click(screen.getByTestId('betuah-food-toss-btn'));
    expect(useLabStore.getState().heldBetuahFood).toBeNull();
  });

  it('plays YouTube, Kick.com, direct Video URLs, local uploaded videos, and built-in channels on Betuah L2 Smart TV with security validation and multiplayer sync', async () => {
    const user = userEvent.setup();

    // 1. Security validation on direct video URLs
    expect(sanitizeDirectVideoUrl('https://cdn.example.com/demo.mp4')).toBe(
      'https://cdn.example.com/demo.mp4'
    );
    expect(sanitizeDirectVideoUrl('/videos/tv/channel1.mp4')).toBe('/videos/tv/channel1.mp4');
    expect(sanitizeDirectVideoUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeDirectVideoUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeDirectVideoUrl('//evil.example/video.mp4')).toBeNull();

    // 2. Open Smart TV Betuah modal from L2 HUD
    useLabStore.getState().startRoaming();
    useLabStore.getState().teleportToLocation('BETUAH');
    useLabStore.getState().setBetuahFloor(2);
    useLabStore.getState().sitAtBetuahChair({ x: 42.5, y: 4.52, z: -15.35, yaw: -Math.PI / 2, floor: 2 });
    useLabStore.getState().finishTransitionToBetuahSeat();

    render(<App />);

    await user.click(screen.getByTestId('tv-open-modal-btn'));
    expect(screen.getByTestId('betuah-tv-modal')).toBeInTheDocument();

    // 3. Play a YouTube video on Betuah TV -> renders live YouTube iframe
    await user.type(
      screen.getByTestId('tv-youtube-url-input'),
      'https://www.youtube.com/watch?v=jfKfPfyJRdk'
    );
    await user.click(screen.getByTestId('tv-play-youtube-btn'));
    expect(screen.queryByTestId('betuah-tv-modal')).not.toBeInTheDocument();
    expect(useLabStore.getState().betuahTvMode).toBe('YOUTUBE');
    expect(useLabStore.getState().betuahTvMediaId).toBe('jfKfPfyJRdk');
    const ytIframe = screen.getByTestId('betuah-tv-youtube-iframe') as HTMLIFrameElement;
    expect(ytIframe.src).toContain('youtube.com/embed/jfKfPfyJRdk');

    // 4. Reject unsafe video URL, then play valid MP4 URL -> renders <video> element
    await user.click(screen.getByTestId('tv-open-modal-btn'));
    await user.type(screen.getByTestId('tv-video-url-input'), 'javascript:alert(1)');
    await user.click(screen.getByTestId('tv-play-video-url-btn'));
    expect(screen.getByTestId('betuah-tv-error')).toBeInTheDocument();

    await user.clear(screen.getByTestId('tv-video-url-input'));
    await user.type(screen.getByTestId('tv-video-url-input'), 'https://cdn.example.com/betuah.mp4');
    await user.click(screen.getByTestId('tv-play-video-url-btn'));
    expect(useLabStore.getState().betuahTvMode).toBe('VIDEO');
    const videoEl = screen.getByTestId('betuah-tv-video-element') as HTMLVideoElement;
    expect(videoEl.getAttribute('src')).toBe('https://cdn.example.com/betuah.mp4');

    // 5. Switch back to built-in channel CH 02 -> disables CSS3D overlay cleanly
    await user.click(screen.getByTestId('tv-open-modal-btn'));
    await user.click(screen.getByTestId('tv-channel-btn-2'));
    expect(useLabStore.getState().betuahTvMode).toBe('CHANNEL');
    expect(useLabStore.getState().betuahTvChannelIndex).toBe(1);
    expect(screen.queryByTestId('betuah-tv-screen-surface')).not.toBeInTheDocument();

    // 6. Remote room environment sync applies YouTube/Kick and rejects unsafe video URLs
    act(() => {
      useLabStore.getState().applyRemoteRoomEnvironment({
        betuahTvPoweredOn: true,
        betuahTvMode: 'YOUTUBE',
        betuahTvMediaUrl: 'https://kick.com/xqc',
        betuahTvMediaId: 'kick:channel:xqc',
        betuahTvMediaTitle: 'Kick · xqc',
        betuahTvStartedAt: Date.now(),
      });
    });
    expect(useLabStore.getState().betuahTvMode).toBe('YOUTUBE');
    const kickIframe = screen.getByTestId('betuah-tv-youtube-iframe') as HTMLIFrameElement;
    expect(kickIframe.src).toContain('player.kick.com/xqc');

    act(() => {
      useLabStore.getState().applyRemoteRoomEnvironment({
        betuahTvPoweredOn: true,
        betuahTvMode: 'VIDEO',
        betuahTvVideoSrc: 'javascript:evil()',
      });
    });
    // Unsafe remote video URL must be ignored
    expect(useLabStore.getState().betuahTvMode).toBe('YOUTUBE');
  });

  it('strictly isolates Lab InFocus audio and Betuah TV audio across locations (zero cross-venue leak)', () => {
    useLabStore.getState().startRoaming();
    useLabStore.getState().setProjectorPoweredOn(true);
    useLabStore
      .getState()
      .setProjectorVideo('https://www.youtube.com/watch?v=jfKfPfyJRdk', 'jfKfPfyJRdk');
    useLabStore
      .getState()
      .setBetuahTvYoutubeMedia(
        'https://www.youtube.com/watch?v=4xDzrJKXOOY',
        '4xDzrJKXOOY',
        'Acoustic Cafe'
      );

    render(<App />);

    // In LAB: InFocus iframe is mounted, Betuah TV iframe is completely unmounted
    expect(useLabStore.getState().activeLocation).toBe('LAB');
    expect(screen.getByTestId('projector-youtube-iframe')).toBeInTheDocument();
    expect(screen.queryByTestId('betuah-tv-screen-surface')).not.toBeInTheDocument();
    expect(screen.queryByTestId('betuah-tv-youtube-iframe')).not.toBeInTheDocument();

    // Teleport to BETUAH: InFocus iframe unmounts (zero audio leak!), Betuah TV iframe mounts
    act(() => {
      useLabStore.getState().teleportToLocation('BETUAH');
    });
    expect(screen.queryByTestId('projector-youtube-iframe')).not.toBeInTheDocument();
    expect(screen.getByTestId('betuah-tv-youtube-iframe')).toBeInTheDocument();

    // Enter Betuah Night Club: L2 TV unmounts so club DJ audio stays clean
    act(() => {
      useLabStore.getState().setBetuahInClub(true);
    });
    expect(screen.queryByTestId('betuah-tv-youtube-iframe')).not.toBeInTheDocument();

    // Return to LAB: Betuah TV stays unmounted, InFocus remounts cleanly
    act(() => {
      useLabStore.getState().setBetuahInClub(false);
      useLabStore.getState().teleportToLocation('LAB');
    });
    expect(screen.queryByTestId('betuah-tv-youtube-iframe')).not.toBeInTheDocument();
    expect(screen.getByTestId('projector-youtube-iframe')).toBeInTheDocument();
  });

  it('takes cold drinks from Betuah L1 glass fridge, orders Nasi Goreng, and eats placed food directly off a Betuah table while seated', async () => {
    const user = userEvent.setup();

    // 1. Verify BetuahFridgeHitbox + 3D meshes for fridge drinks & Nasi Goreng
    const scene = new THREE.Scene();
    const betuah = buildBetuahVenue(scene);
    const fridgeHit = betuah.interactables.find(
      (obj) => obj.name === 'BetuahFridgeHitbox' && obj.userData?.part === 'BETUAH_FRIDGE'
    );
    expect(fridgeHit).toBeDefined();
    betuah.dispose();

    for (const id of ['NASI_GORENG', 'TEH_PUCUK', 'AIR_MINERAL', 'FLORIDINA', 'KOPI_BOTOL'] as const) {
      const m = createBetuahFoodMesh(id);
      expect(m.children.length).toBeGreaterThanOrEqual(5);
    }

    // 2. Open Kulkas Minuman Dingin modal and grab Teh Pucuk Harum Dingin
    useLabStore.getState().startRoaming();
    useLabStore.getState().teleportToLocation('BETUAH');
    useLabStore.getState().setBetuahFridgeModalOpen(true);

    render(<App />);
    expect(screen.getByTestId('betuah-fridge-modal')).toBeInTheDocument();

    await user.click(screen.getByTestId('fridge-take-TEH_PUCUK-btn'));
    expect(screen.queryByTestId('betuah-fridge-modal')).not.toBeInTheDocument();
    expect(useLabStore.getState().heldBetuahFood).toBe('TEH_PUCUK');
    expect(screen.getByTestId('held-betuah-food-hud')).toHaveTextContent('Teh Pucuk Harum Dingin');
    expect(screen.getByTestId('betuah-food-toast')).toHaveTextContent(/Teh Pucuk/i);

    // Sip until finished -> toast confirms finished & hand cleared
    for (let i = 0; i < 4; i++) {
      await user.click(screen.getByTestId('betuah-food-eat-btn'));
    }
    expect(useLabStore.getState().heldBetuahFood).toBeNull();
    expect(screen.getByTestId('betuah-food-toast')).toHaveTextContent(/habis/i);

    // 3. Order Nasi Goreng Betuah at cashier, place on table, sit right beside it, and eat right off the table!
    act(() => {
      useLabStore.getState().setBetuahCashierModalOpen(true);
    });
    await user.click(screen.getByTestId('order-NASI_GORENG-btn'));
    expect(useLabStore.getState().heldBetuahFood).toBe('NASI_GORENG');

    act(() => {
      useLabStore.getState().placeHeldBetuahFood({ x: 42.0, y: 0.77, z: 2.0, yaw: 0 });
      useLabStore.getState().sitAtBetuahChair({ x: 42.0, y: 1.18, z: 2.6, yaw: 0, floor: 1 });
      useLabStore.getState().finishTransitionToBetuahSeat();
    });

    expect(useLabStore.getState().heldBetuahFood).toBeNull();
    expect(useLabStore.getState().placedBetuahFoods.length).toBe(1);
    const eatSeatBtn = screen.getByTestId('eat-placed-food-seat-btn');
    expect(eatSeatBtn).toHaveTextContent('Makan Nasi Goreng (4/4)');

    for (let i = 0; i < 4; i++) {
      await user.click(screen.getByTestId('eat-placed-food-seat-btn'));
    }
    expect(useLabStore.getState().placedBetuahFoods.length).toBe(0);
    expect(screen.queryByTestId('eat-placed-food-seat-btn')).not.toBeInTheDocument();
    expect(screen.getByTestId('betuah-food-toast')).toHaveTextContent(/habis/i);
  });

  it('picks up blank lined-table paper slip at cashier, fills customer name + table no + menu, hands over to cashier, and delivers food to exact table in < 30s', async () => {
    const user = userEvent.setup();

    // 1. Verify all 20 numbered dining tables (L1: 01..06, L2: 07..20), 3D table number tents, and cashier paper pad hitbox
    expect(BETUAH_NUMBERED_TABLES.length).toBe(20);
    expect(BETUAH_NUMBERED_TABLES.filter((t) => t.floor === 1).length).toBe(6);
    expect(BETUAH_NUMBERED_TABLES.filter((t) => t.floor === 2).length).toBe(14);

    const scene = new THREE.Scene();
    const betuah = buildBetuahVenue(scene);
    const orderPadHit = betuah.interactables.find(
      (obj) => obj.name === 'BetuahOrderPadHitbox' && obj.userData?.part === 'BETUAH_ORDER_PAD'
    );
    expect(orderPadHit).toBeDefined();

    let tableTentCount = 0;
    betuah.group.traverse((obj) => {
      if (obj.name === 'BetuahTableNumberTent') tableTentCount += 1;
    });
    expect(tableTentCount).toBe(20);
    betuah.dispose();

    // Verify first-person handheld 3D lined-table order slip + pen rig
    const heldSlipRig = createHeldBetuahOrderSlip();
    expect(heldSlipRig.group.visible).toBe(false);
    heldSlipRig.setState(true, false);
    expect(heldSlipRig.group.visible).toBe(true);
    heldSlipRig.setState(true, true);
    expect(heldSlipRig.group.children.length).toBeGreaterThanOrEqual(4);
    heldSlipRig.dispose();

    // 2. Open Cashier modal -> click "Ambil Kertas Nota" to grab blank lined-table paper slip
    useMultiplayerStore.getState().setUsername('Nadia');
    useLabStore.getState().startRoaming();
    useLabStore.getState().teleportToLocation('BETUAH');
    useLabStore.getState().setBetuahCashierModalOpen(true);

    render(<App />);
    await user.click(screen.getByTestId('cashier-take-order-slip-btn'));

    expect(screen.queryByTestId('betuah-cashier-modal')).not.toBeInTheDocument();
    expect(screen.getByTestId('betuah-order-slip-modal')).toBeInTheDocument();

    // 3. Write Nama Pemesan, No. Meja (Meja 04), menu items (1x Indomie Goreng + 1x Es Teh Manis) & Catatan
    const nameInput = screen.getByTestId('order-slip-name-input') as HTMLInputElement;
    await user.clear(nameInput);
    await user.type(nameInput, 'Budi Santoso');
    await user.selectOptions(screen.getByTestId('order-slip-table-select'), '4');
    await user.click(screen.getByTestId('order-slip-inc-INDOMIE_GORENG'));
    await user.click(screen.getByTestId('order-slip-inc-ES_TEH'));
    await user.type(screen.getByTestId('order-slip-note-input'), 'Pedas telur setengah matang');

    // Save to physical 3D paper slip in hand (carry to cashier)
    await user.click(screen.getByTestId('order-slip-save-btn'));
    expect(screen.queryByTestId('betuah-order-slip-modal')).not.toBeInTheDocument();
    expect(useLabStore.getState().heldBetuahOrderSlip?.filled).toBe(true);
    expect(useLabStore.getState().heldBetuahOrderSlip?.tableNumber).toBe(4);
    expect(screen.getByTestId('held-order-slip-hud')).toHaveTextContent('Nota Meja 04 (2 item)');
    expect(screen.getByTestId('held-order-slip-hud')).toHaveTextContent('SIAP KASIR');

    // 4. Hand filled paper slip over to Cashier -> delivery countdown starts strictly under 30 seconds!
    act(() => {
      useLabStore.getState().submitBetuahOrderSlipToCashier();
    });
    expect(useLabStore.getState().heldBetuahOrderSlip).toBeNull();
    const pending = useLabStore.getState().pendingBetuahOrders;
    expect(pending.length).toBe(1);
    const order = pending[0];
    expect(order.customerName).toBe('Budi Santoso');
    expect(order.tableNumber).toBe(4);
    const prepDurationMs = order.deliverAt - order.orderedAt;
    expect(prepDurationMs).toBeGreaterThanOrEqual(12000);
    expect(prepDurationMs).toBeLessThan(30000);

    // Live kitchen delivery countdown HUD appears with customer name & table number
    expect(screen.getByTestId('betuah-pending-order-hud')).toHaveTextContent('Meja 04 (L1)');
    expect(screen.getByTestId('betuah-pending-order-hud')).toHaveTextContent('Budi Santoso');

    // 5. Once delivery countdown completes, all ordered dishes arrive right on Meja 04 tabletop!
    act(() => {
      useLabStore.getState().deliverDueBetuahOrders(order.deliverAt + 100);
    });
    expect(useLabStore.getState().pendingBetuahOrders.length).toBe(0);
    expect(screen.queryByTestId('betuah-pending-order-hud')).not.toBeInTheDocument();

    const table4 = getBetuahTableByNumber(4)!;
    const placed = useLabStore.getState().placedBetuahFoods;
    expect(placed.length).toBe(2);
    expect(placed.map((p) => p.item).sort()).toEqual(['ES_TEH', 'INDOMIE_GORENG']);
    for (const p of placed) {
      expect(Math.abs(p.x - table4.x)).toBeLessThan(table4.width / 2);
      expect(Math.abs(p.z - table4.z)).toBeLessThan(table4.depth / 2);
      expect(p.y).toBeCloseTo(table4.y, 2);
    }
    expect(screen.getByTestId('betuah-food-toast')).toHaveTextContent(/Budi Santoso/);
    expect(screen.getByTestId('betuah-food-toast')).toHaveTextContent(/Meja 04/);
  });

  it('builds volumetric GLSL realistic 3D portals for Lab, Betuah entrance & UNIKOM lobby and displays warp transition overlay on teleport', () => {
    // 1. Direct volumetric GLSL portal verification (BETUAH_DOORWAY & UNIKOM_LOBBY)
    const labPortal = createRealisticPortal({
      variant: 'BETUAH_DOORWAY',
      width: 1.2,
      height: 2.16,
      facingZ: -1,
      includeFloorCaustics: true,
    });
    labPortal.update(0, 0);
    expect(labPortal.group.visible).toBe(false);
    expect(labPortal.pointLight?.intensity).toBe(0);

    labPortal.update(1.4, 1);
    expect(labPortal.group.visible).toBe(true);
    expect(labPortal.pointLight?.intensity).toBeGreaterThan(1.5);
    const vortexMesh = labPortal.group.getObjectByName('LabBetuahDoorPortal_VortexShader') as THREE.Mesh;
    expect(vortexMesh).toBeDefined();
    expect(vortexMesh.material).toBeInstanceOf(THREE.ShaderMaterial);
    expect(labPortal.group.getObjectByName('LabBetuahDoorPortal_PlasmaHalo')).toBeDefined();
    expect(labPortal.group.getObjectByName('LabBetuahDoorPortal_FloorCaustics')).toBeDefined();
    expect(labPortal.group.getObjectByName('LabBetuahDoorPortal_EnergyRing')).toBeDefined();
    labPortal.dispose();

    // 2. Verify UNIKOM Lobby portal & Betuah floor threshold shimmer in buildBetuahVenue()
    const scene = new THREE.Scene();
    const betuah = buildBetuahVenue(scene);
    expect(betuah.group.getObjectByName('UnikomLobbyPortalVisual')).toBeDefined();
    expect(betuah.group.getObjectByName('BetuahEntrancePortalShimmer')).toBeDefined();
    betuah.update({ wcDoorOpen: false }, 0.016);
    betuah.dispose();

    // 3. Verify cinematic portal-warp-overlay triggers on teleport
    useLabStore.getState().startRoaming();
    render(<App />);
    expect(screen.queryByTestId('portal-warp-overlay')).not.toBeInTheDocument();

    act(() => {
      useLabStore.getState().teleportToLocation('BETUAH');
    });
    expect(screen.getByTestId('portal-warp-overlay')).toHaveTextContent(/Warmindo Betuah/i);

    act(() => {
      useLabStore.getState().teleportToLocation('LAB');
    });
    expect(screen.getByTestId('portal-warp-overlay')).toHaveTextContent(/Lab Hardware Komputer/i);
  });

  it('supports tinkering with the 42U Server Rack like Cisco IOS (CLI modes, VLANs, 24-port faceplate, ping, and live Gi0/1 WAN uplink sync)', async () => {
    const user = userEvent.setup();

    // 1. Verify 3D Cisco console port & hitbox inside 42U Server Rack activate when rack door opens
    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);
    expect(room.group.getObjectByName('ServerCiscoConsolePort')).toBeDefined();
    const ciscoHit = room.roomInteractables.find(
      (obj) => obj.name === 'ServerCiscoConsoleHitbox' && obj.userData?.part === 'SERVER_CISCO_CONSOLE'
    );
    expect(ciscoHit).toBeDefined();
    expect(ciscoHit!.userData.active).toBe(false);

    room.updateRoomState(
      {
        mainPowerOn: true,
        ceilingLightsOn: true,
        acPoweredOn: true,
        acTemperature: 22,
        acSwingOn: true,
        glassDoorOpen: false,
        glassDoorLocked: false,
        serverRackDoorOpen: true,
        labNetworkOnline: true,
        ciscoPortUpMap: { 'Fa0/1': false, 'Gi0/1': true },
        cabinetDoorOpen: false,
        cabinetItemsTaken: {
          SPARE_USB: false,
          SCREWDRIVER: false,
          MARKER: false,
          LAN_CABLE: false,
        },
      },
      0.5,
      1000
    );
    expect(ciscoHit!.userData.active).toBe(true);
    room.dispose();
    textures.dispose();

    // 2. Open Cisco IOS Console modal and run real Cisco IOS CLI workflow
    useLabStore.getState().startRoaming();
    useLabStore.getState().setServerCiscoModalOpen(true);

    render(<App />);
    expect(screen.getByTestId('server-cisco-modal')).toBeInTheDocument();
    expect(screen.getByTestId('cisco-cli-prompt')).toHaveTextContent('UNIKOM-SW1>');

    const runCmd = async (cmd: string) => {
      const input = screen.getByTestId('cisco-cli-input');
      await user.clear(input);
      await user.type(input, `${cmd}{Enter}`);
    };

    await runCmd('enable');
    expect(screen.getByTestId('cisco-cli-prompt')).toHaveTextContent('UNIKOM-SW1#');

    await runCmd('conf t');
    expect(screen.getByTestId('cisco-cli-prompt')).toHaveTextContent('UNIKOM-SW1(config)#');

    await runCmd('hostname LAB-CISCO');
    expect(screen.getByTestId('cisco-cli-prompt')).toHaveTextContent('LAB-CISCO(config)#');

    await runCmd('vlan 40');
    await runCmd('name PRAKTIKUM-JARKOM');
    await runCmd('exit');

    await runCmd('int fa0/1');
    await runCmd('switchport access vlan 40');
    await runCmd('shutdown');
    await runCmd('int gi0/1');
    await runCmd('shutdown');

    // Shutting down Gi0/1 immediately disconnects real labNetworkOnline!
    expect(useLabStore.getState().labNetworkOnline).toBe(false);
    expect(screen.getByTestId('cisco-wan-badge')).toHaveTextContent('WAN Gi0/1 SHUTDOWN');

    await runCmd('end');
    await runCmd('ping 8.8.8.8');
    expect(screen.getByTestId('cisco-cli-output')).toHaveTextContent('0 percent (0/5)');

    await runCmd('sh vlan br');
    expect(screen.getByTestId('cisco-cli-output')).toHaveTextContent('PRAKTIKUM-JARKOM');

    // 3. Switch to visual 24-Port Cisco Faceplate tab -> re-enable Gi0/1 and inspect Fa0/1
    await user.click(screen.getByTestId('cisco-tab-faceplate'));
    await user.click(screen.getByTestId('cisco-faceplate-port-Gi0/1'));
    expect(screen.getByTestId('cisco-port-status-badge')).toHaveTextContent('SHUTDOWN');

    await user.click(screen.getByTestId('cisco-port-toggle-btn'));
    expect(useLabStore.getState().labNetworkOnline).toBe(true);
    expect(screen.getByTestId('cisco-wan-badge')).toHaveTextContent('WAN Gi0/1 ONLINE');

    // 4. Verify VLAN & Ping Diagnostics tab works live
    await user.click(screen.getByTestId('cisco-tab-vlan'));
    await user.click(screen.getByTestId('cisco-ping-8_8_8_8'));
    expect(screen.getByTestId('cisco-ping-output')).toHaveTextContent('100 percent (5/5)');

    // 5. Escape closes Cisco modal cleanly
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('server-cisco-modal')).not.toBeInTheDocument();
  });

  it('prevents sitting on top of another player across Betuah chairs, Lecturer chair, and Workstation PC chairs', () => {
    useMultiplayerStore.setState({ playerId: 'player-b', username: 'Nadia' });
    useLabStore.getState().startRoaming();

    const betuahChairA = { x: 36.25, y: 1.18, z: 4.65, yaw: 0, floor: 1 as const };
    const betuahChairB = { x: 37.2, y: 1.18, z: 4.65, yaw: 0, floor: 1 as const };

    // 1. Remote player "Raka" sits on Betuah chair A
    useMultiplayerStore.getState().upsertRemoteState({
      eventId: 'evt-seat-1',
      player_id: 'player-a',
      username: 'Raka',
      avatar_color: '#0ea5e9',
      position: { x: betuahChairA.x, y: betuahChairA.y, z: betuahChairA.z },
      rotation: { yaw: 0, pitch: 0 },
      animation_state: 'seated',
      seated_pc_id: null,
      sent_at: Date.now(),
    });

    expect(getRemoteBetuahSeatOccupant(betuahChairA)?.username).toBe('Raka');
    expect(getRemoteBetuahSeatOccupant(betuahChairB)).toBeNull();
    // Deterministic tie-breaker: player-a < player-b, so player-b yields
    expect(shouldYieldSeatToOccupant(getRemoteBetuahSeatOccupant(betuahChairA))).toBe(true);

    // Attempting to sit on occupied Betuah chair A is blocked with clear toast
    useLabStore.getState().sitAtBetuahChair(betuahChairA);
    expect(useLabStore.getState().betuahSeatPose).toBeNull();
    expect(useLabStore.getState().interactionMode).toBe('ROAMING');
    expect(useLabStore.getState().betuahFoodToast?.text).toContain('Raka');

    // Sitting on adjacent empty Betuah chair B succeeds cleanly
    useLabStore.getState().sitAtBetuahChair(betuahChairB);
    expect(useLabStore.getState().betuahSeatPose).toEqual(betuahChairB);
    useLabStore.getState().startRoaming();

    // 2. Remote player "Raka" sits on the Lab Lecturer chair -> blocked for Nadia
    useMultiplayerStore.getState().upsertRemoteState({
      eventId: 'evt-seat-2',
      player_id: 'player-a',
      username: 'Raka',
      avatar_color: '#0ea5e9',
      position: {
        x: LECTURER_CHAIR_OCCUPANCY_POS.x,
        y: LECTURER_CHAIR_OCCUPANCY_POS.y,
        z: LECTURER_CHAIR_OCCUPANCY_POS.z,
      },
      rotation: { yaw: Math.PI, pitch: 0 },
      animation_state: 'seated',
      seated_pc_id: null,
      sent_at: Date.now(),
    });
    expect(getRemoteLecturerSeatOccupant()?.username).toBe('Raka');
    useLabStore.getState().focusLecturerSeat();
    expect(useLabStore.getState().lecturerSeated).toBe(false);
    expect(useLabStore.getState().betuahFoodToast?.text).toContain('Kursi Dosen sudah diduduki Raka');

    // Once Raka stands up (idle), Lecturer chair becomes available
    useMultiplayerStore.getState().upsertRemoteState({
      eventId: 'evt-seat-3',
      player_id: 'player-a',
      username: 'Raka',
      avatar_color: '#0ea5e9',
      position: { x: 2.0, y: 1.62, z: -4.0 },
      rotation: { yaw: 0, pitch: 0 },
      animation_state: 'idle',
      seated_pc_id: null,
      sent_at: Date.now(),
    });
    expect(getRemoteLecturerSeatOccupant()).toBeNull();
    useLabStore.getState().focusLecturerSeat();
    expect(useLabStore.getState().lecturerSeated).toBe(true);
    useLabStore.getState().startRoaming();

    // 3. Remote player "Raka" occupies PC-05 -> focusWorkstation('PC-05') is blocked
    useMultiplayerStore.getState().upsertRemoteState({
      eventId: 'evt-seat-4',
      player_id: 'player-a',
      username: 'Raka',
      avatar_color: '#0ea5e9',
      position: { x: -3.2, y: 1.22, z: -1.1 },
      rotation: { yaw: 0, pitch: 0 },
      animation_state: 'seated',
      seated_pc_id: 'PC-05',
      sent_at: Date.now(),
    });
    expect(getRemoteWorkstationSeatOccupant('PC-05')?.username).toBe('Raka');
    useLabStore.getState().focusWorkstation('PC-05');
    expect(useLabStore.getState().focusedWorkstationId).toBeNull();
    expect(useLabStore.getState().betuahFoodToast?.text).toContain('PC-05 sudah diduduki Raka');
  });
});
