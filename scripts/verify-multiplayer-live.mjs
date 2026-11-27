import dns from 'node:dns';
import net from 'node:net';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

dns.setDefaultResultOrder('ipv4first');
net.setDefaultAutoSelectFamily(false);

function nodeHttpsFetch(input, init = {}) {
  return new Promise((resolve, reject) => {
    const urlStr = typeof input === 'string' ? input : input.toString();
    const u = new globalThis.URL(urlStr);
    const headers = {};
    if (init.headers) {
      if (typeof init.headers.forEach === 'function') {
        init.headers.forEach((v, k) => {
          headers[k] = v;
        });
      } else {
        Object.assign(headers, init.headers);
      }
    }
    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: `${u.pathname}${u.search}`,
        method: init.method || 'GET',
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve(
            new Response(res.statusCode === 204 ? null : buf, {
              status: res.statusCode || 200,
              statusText: res.statusMessage || '',
              headers: res.headers,
            })
          );
        });
      }
    );
    req.on('error', reject);
    if (init.body != null) {
      req.write(typeof init.body === 'string' ? init.body : Buffer.from(init.body));
    }
    req.end();
  });
}

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env.local not found');
  }
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  const env = {};
  for (const line of lines) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) {
      env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

const env = loadEnv();
const URL = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!URL || !KEY) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY');
}

function makeClient(label, username) {
  return {
    label,
    username,
    playerId: randomUUID(),
    client: createClient(URL, KEY, {
      global: { fetch: nodeHttpsFetch },
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 30 } },
    }),
    token: null,
    channel: null,
    presenceIds: [],
    joinedEvents: [],
    leftEvents: [],
    stateEvents: [],
    whiteboardEvents: [],
    projectorEvents: [],
    workstationEvents: [],
  };
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(predicate, timeoutMs = 6000, label = 'condition') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await delay(120);
  }
  throw new Error(`Timed out waiting for ${label} after ${timeoutMs}ms`);
}

function getPresenceIds(p) {
  if (p.channel) {
    return Object.keys(p.channel.presenceState());
  }
  return p.presenceIds;
}

async function connectClient(p) {
  const { data: joinRes, error } = await p.client.rpc('global_player_join', {
    p_player_id: p.playerId,
    p_username: p.username,
    p_avatar_color: '#f07b3f',
    p_pos_x: 0,
    p_pos_y: 1.66,
    p_pos_z: 5.9,
    p_rot_yaw: 0,
    p_rot_pitch: -0.06,
  });
  assert(!error && joinRes?.ok, `global_player_join failed for ${p.label}: ${error?.message || joinRes?.error}`);
  p.token = joinRes.session_token;

  const ch = p.client.channel('global-lab-world', {
    config: { broadcast: { self: false }, presence: { key: p.playerId } },
  });

  ch.on('presence', { event: 'sync' }, () => {
    p.presenceIds = Object.keys(ch.presenceState());
  });
  ch.on('broadcast', { event: 'player_joined' }, ({ payload }) => {
    p.joinedEvents.push(payload);
  });
  ch.on('broadcast', { event: 'player_left' }, ({ payload }) => {
    p.leftEvents.push(payload);
  });
  ch.on('broadcast', { event: 'player_state' }, ({ payload }) => {
    p.stateEvents.push(payload);
  });
  ch.on('broadcast', { event: 'whiteboard' }, ({ payload }) => {
    p.whiteboardEvents.push(payload);
  });
  ch.on('broadcast', { event: 'projector' }, ({ payload }) => {
    p.projectorEvents.push(payload);
  });
  ch.on('broadcast', { event: 'workstation_state' }, ({ payload }) => {
    p.workstationEvents.push(payload);
  });

  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout subscribing ${p.label}`)), 20000);
    ch.subscribe(async (status, err) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error(`${p.label} subscribe status=${status}`, err || '');
      }
      if (status === 'SUBSCRIBED') {
        clearTimeout(t);
        await ch.track({
          player_id: p.playerId,
          username: p.username,
          avatar_color: '#f07b3f',
          connected_at: new Date().toISOString(),
        });
        await ch.send({
          type: 'broadcast',
          event: 'player_joined',
          payload: {
            eventId: `join-${p.playerId}-${Date.now()}`,
            player_id: p.playerId,
            username: p.username,
            avatar_color: '#f07b3f',
            position: { x: 0, y: 1.66, z: 5.9 },
            rotation: { yaw: 0, pitch: -0.06 },
            animation_state: 'idle',
            sent_at: Date.now(),
          },
        });
        resolve();
      }
    });
  });

  p.channel = ch;
  return joinRes;
}

async function disconnectClient(p) {
  if (p.channel) {
    try {
      await p.channel.send({
        type: 'broadcast',
        event: 'player_left',
        payload: { eventId: `left-${p.playerId}-${Date.now()}`, player_id: p.playerId, sent_at: Date.now() },
      });
    } catch {}
    await p.client.removeChannel(p.channel);
    p.channel = null;
  }
  if (p.token) {
    await p.client.rpc('global_player_leave', {
      p_player_id: p.playerId,
      p_session_token: p.token,
    });
    p.token = null;
  }
}

async function run() {
  const A = makeClient('BrowserA', 'Alpha');
  const B = makeClient('BrowserB', 'Beta');
  const C = makeClient('BrowserC', 'Gamma');
  const D = makeClient('BrowserD', 'Alpha'); // Same username as A!

  const allClients = [A, B, C, D];

  try {
    // Validate blank username rejected cleanly on backend
    const { data: badUser, error: badUserErr } = await A.client.rpc('global_player_join', {
      p_player_id: A.playerId,
      p_username: '   ',
    });
    assert(!badUserErr && !badUser?.ok && badUser?.error === 'INVALID_USERNAME', `Blank username check unexpected: err=${badUserErr?.message} data=${JSON.stringify(badUser)}`);
    console.log('[PASS] 0. Blank username rejected with INVALID_USERNAME');

    // 1-6. A, B, C join global shared session
    await connectClient(A);
    await connectClient(B);
    const snapC = await connectClient(C);

    const onlineIdsC = snapC.players.map((x) => x.player_id);
    assert(
      onlineIdsC.includes(A.playerId) && onlineIdsC.includes(B.playerId) && onlineIdsC.includes(C.playerId),
      `Missing players in snapshot: ${JSON.stringify(onlineIdsC)}`
    );
    await waitFor(
      () =>
        getPresenceIds(A).includes(B.playerId) &&
        getPresenceIds(A).includes(C.playerId) &&
        getPresenceIds(B).includes(A.playerId) &&
        getPresenceIds(B).includes(C.playerId) &&
        getPresenceIds(C).includes(A.playerId) &&
        getPresenceIds(C).includes(B.playerId),
      6000,
      `3-client Presence mutual visibility (A=${JSON.stringify(getPresenceIds(A))}, B=${JSON.stringify(getPresenceIds(B))}, C=${JSON.stringify(getPresenceIds(C))})`
    );
    console.log('[PASS] 1-9. 3 independent clients joined global world and mutually see A, B, C via Presence & DB');

    // 10-11. Movement & animation sync A -> B,C and B -> A,C
    await A.channel.send({
      type: 'broadcast',
      event: 'player_state',
      payload: {
        eventId: 'move-a-1',
        player_id: A.playerId,
        username: A.username,
        avatar_color: '#f07b3f',
        position: { x: 1.5, y: 1.66, z: 2.1 },
        rotation: { yaw: 0.45, pitch: -0.05 },
        animation_state: 'walk',
        seated_pc_id: null,
        sent_at: Date.now(),
      },
    });
    await B.channel.send({
      type: 'broadcast',
      event: 'player_state',
      payload: {
        eventId: 'move-b-1',
        player_id: B.playerId,
        username: B.username,
        avatar_color: '#38bdf8',
        position: { x: -2.2, y: 1.66, z: -1.3 },
        rotation: { yaw: -1.1, pitch: -0.02 },
        animation_state: 'sprint',
        seated_pc_id: null,
        sent_at: Date.now(),
      },
    });
    await delay(500);

    assert(B.stateEvents.some((e) => e.eventId === 'move-a-1' && e.animation_state === 'walk'), 'B missed A movement');
    assert(C.stateEvents.some((e) => e.eventId === 'move-a-1' && e.animation_state === 'walk'), 'C missed A movement');
    assert(A.stateEvents.some((e) => e.eventId === 'move-b-1' && e.animation_state === 'sprint'), 'A missed B movement');
    assert(C.stateEvents.some((e) => e.eventId === 'move-b-1' && e.animation_state === 'sprint'), 'C missed B movement');
    console.log('[PASS] 10-11. Real-time movement, rotation & animation synced across all 3 clients');

    // 12. Shared interactions & workstation claim lock
    const { data: claimB } = await B.client.rpc('global_claim_workstation', {
      p_player_id: B.playerId,
      p_session_token: B.token,
      p_pc_id: 'PC-01',
    });
    assert(claimB?.ok, 'B failed to claim PC-01');
    const { data: claimCConflict } = await C.client.rpc('global_claim_workstation', {
      p_player_id: C.playerId,
      p_session_token: C.token,
      p_pc_id: 'PC-01',
    });
    assert(!claimCConflict?.ok && claimCConflict?.error === 'SEAT_TAKEN', 'PC-01 seat lock not enforced');

    await B.channel.send({
      type: 'broadcast',
      event: 'whiteboard',
      payload: {
        eventId: 'wb-b-1',
        sender_id: B.playerId,
        sent_at: Date.now(),
        payload: { action: 'stroke', stroke: { u0: 0.2, v0: 0.3, u1: 0.4, v1: 0.5, tool: 'MARKER', color: '#dc2626', sizePx: 7 } },
      },
    });
    await B.channel.send({
      type: 'broadcast',
      event: 'projector',
      payload: {
        eventId: 'proj-b-1',
        sender_id: B.playerId,
        sent_at: Date.now(),
        payload: { poweredOn: true, youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ', videoId: 'dQw4w9WgXcQ', muted: false, brightness: 0.9 },
      },
    });
    await B.channel.send({
      type: 'broadcast',
      event: 'workstation_state',
      payload: {
        eventId: 'ws-b-1',
        sender_id: B.playerId,
        sent_at: Date.now(),
        payload: { pcId: 'PC-01', state: 'BIOS_SETUP' },
      },
    });
    await delay(500);
    assert(A.whiteboardEvents.length > 0 && C.whiteboardEvents.length > 0, 'Whiteboard event missed');
    assert(A.projectorEvents.length > 0 && C.projectorEvents.length > 0, 'Projector event missed');
    assert(A.workstationEvents.length > 0 && C.workstationEvents.length > 0, 'Workstation state event missed');
    console.log('[PASS] 12. Shared whiteboard, projector, monitor state & seat-locking synced across A, B, C');

    // 13-14. B closes/leaves -> disappears from online list & PC-01 unlocked
    await disconnectClient(B);
    await waitFor(
      () =>
        A.leftEvents.some((e) => e.player_id === B.playerId) &&
        C.leftEvents.some((e) => e.player_id === B.playerId) &&
        !getPresenceIds(A).includes(B.playerId),
      6000,
      'Player B leave & Presence removal'
    );
    const { data: snapAfterLeave, error: snapLeaveErr } = await A.client.rpc('global_world_snapshot');
    assert(!snapLeaveErr && snapAfterLeave?.ok, `global_world_snapshot error: ${snapLeaveErr?.message} data=${JSON.stringify(snapAfterLeave)}`);
    assert(!snapAfterLeave.players.some((x) => x.player_id === B.playerId), 'B still online after leaving');

    // C can now claim PC-01 cleanly after B left
    const { data: claimCAfterLeave } = await C.client.rpc('global_claim_workstation', {
      p_player_id: C.playerId,
      p_session_token: C.token,
      p_pc_id: 'PC-01',
    });
    assert(claimCAfterLeave?.ok, 'PC-01 remained locked after B left');
    console.log('[PASS] 13-14. Player B disconnect removed Presence/DB row and released PC-01');

    // 15-16. B rejoins with same player_id (refresh/re-entry) -> zero duplicate rows
    const rejoinSnap = await connectClient(B);
    await delay(500);
    const bRows = rejoinSnap.players.filter((x) => x.player_id === B.playerId);
    assert(bRows.length === 1, `Duplicate rows found for B: ${bRows.length}`);
    console.log('[PASS] 15-16. Player B refresh/re-entry produced zero duplicate players');

    // Extra 1: Two players using the EXACT same username ("Alpha") simultaneously
    const dSnap = await connectClient(D);
    await delay(500);
    const alphaPlayers = dSnap.players.filter((x) => x.username === 'Alpha');
    assert(
      alphaPlayers.length >= 2 &&
        alphaPlayers.some((x) => x.player_id === A.playerId) &&
        alphaPlayers.some((x) => x.player_id === D.playerId),
      `Same-username players collided: ${JSON.stringify(alphaPlayers)}`
    );
    console.log('[PASS] Extra 1. Two players with identical username "Alpha" coexist cleanly');

    // Extra 2: Temporary network disconnect & reconnect on C without duplicate
    await C.client.removeChannel(C.channel);
    C.channel = null;
    await delay(400);
    const cReconn = await connectClient(C);
    const cRows = cReconn.players.filter((x) => x.player_id === C.playerId);
    assert(cRows.length === 1, `Reconnect created duplicate player rows for C: ${cRows.length}`);
    console.log('[PASS] Extra 2. Reconnect restored C session with zero duplicates');

    // Extra 3: Stale player cleanup via heartbeat
    await delay(5200);
    // Heartbeat A, B, C so only D becomes >5s stale
    await A.client.rpc('global_player_heartbeat', { p_player_id: A.playerId, p_session_token: A.token, p_timeout_sec: 35 });
    await B.client.rpc('global_player_heartbeat', { p_player_id: B.playerId, p_session_token: B.token, p_timeout_sec: 35 });
    await C.client.rpc('global_player_heartbeat', { p_player_id: C.playerId, p_session_token: C.token, p_timeout_sec: 35 });
    const { data: cleanupSnap } = await A.client.rpc('global_player_heartbeat', {
      p_player_id: A.playerId,
      p_session_token: A.token,
      p_timeout_sec: 5,
    });
    assert(!cleanupSnap.players.some((x) => x.player_id === D.playerId), 'Stale player D was not cleaned up');
    D.token = null;
    if (D.channel) {
      await D.client.removeChannel(D.channel);
      D.channel = null;
    }
    console.log('[PASS] Extra 3. Stale player cleanup marked silent client offline');

    // Extra 4: Security / RLS checks
    const { error: rlsUpdateErr, data: rlsUpdateRows } = await A.client
      .from('global_players')
      .update({ username: 'Hacked' })
      .eq('player_id', A.playerId)
      .select();
    assert(rlsUpdateErr !== null || !rlsUpdateRows || rlsUpdateRows.length === 0, 'RLS failed on global_players direct update');

    const { data: secretRows } = await A.client.from('global_player_secrets').select('*');
    assert(!secretRows || secretRows.length === 0, 'RLS leaked global_player_secrets rows!');

    const { data: spoofLeave } = await A.client.rpc('global_player_leave', {
      p_player_id: B.playerId,
      p_session_token: A.token,
    });
    assert(!spoofLeave?.ok && spoofLeave?.error === 'UNAUTHORIZED', 'Cross-player token spoof not rejected!');

    const { data: emptyTok } = await A.client.rpc('global_player_heartbeat', {
      p_player_id: A.playerId,
      p_session_token: '',
    });
    assert(!emptyTok?.ok && emptyTok?.error === 'UNAUTHORIZED', 'Empty token spoof not rejected!');
    console.log('[PASS] Extra 4. RLS & token authorization blocked direct writes, secrets read & spoofs');

    // Extra 5: Burst concurrent join (3 fresh players via Promise.all)
    const burst = [
      makeClient('Burst1', 'BurstOne'),
      makeClient('Burst2', 'BurstTwo'),
      makeClient('Burst3', 'BurstThree'),
    ];
    await Promise.all(burst.map((x) => connectClient(x)));
    await delay(500);
    const { data: burstSnap } = await A.client.rpc('global_world_snapshot');
    for (const bp of burst) {
      assert(burstSnap.players.some((x) => x.player_id === bp.playerId), `Burst player missing: ${bp.username}`);
    }
    await Promise.all(burst.map((x) => disconnectClient(x)));
    console.log('[PASS] Extra 5. Concurrent burst join & cleanup succeeded');
  } finally {
    for (const c of allClients) {
      await disconnectClient(c);
    }
  }

  console.log('\nALL GLOBAL MULTIPLAYER E2E VERIFICATION SCENARIOS PASSED!');
}

run()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
