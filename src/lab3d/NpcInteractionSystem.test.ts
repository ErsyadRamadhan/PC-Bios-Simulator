import { describe, expect, it } from 'vitest';
import {
  computeNpcHitOutcome,
  findBestInteractableNpc,
  findMeleeNpcTarget,
  getNpcPersona,
  pickNpcDialogueLine,
  type InteractiveNpcSnapshot,
  type NpcInteractContext,
} from './NpcInteractionSystem';
import { buildCourtyardLivingWorld } from './CourtyardLivingWorld';
import { npcVoiceEngine } from '../audio/npcVoiceEngine';

const npcVoiceClipFiles = import.meta.glob('/public/audio/npc/*.mp3');

const BASE_CTX: NpcInteractContext = {
  playerHealth: 100,
  playerRidingBike: false,
  holdingFood: false,
  holdingUsb: false,
  nowMs: 10000,
};

describe('NpcInteractionSystem', () => {
  it('maps campus NPC roles, voices, and healing capabilities deterministically', () => {
    const satpam = getNpcPersona('NpcPakSatpam', 'male');
    expect(satpam.displayName).toBe('Pak Dadang');
    expect(satpam.role).toBe('SATPAM');
    expect(satpam.voicePitch).toBe('satpam');

    const cat = getNpcPersona('NpcKucingKampusBench', 'cat');
    expect(cat.displayName).toBe('Oyen');
    expect(cat.role).toBe('CAT');
    expect(cat.canHealHp).toBe(5);
    expect(cat.actionVerb).toBe('Elus');

    const cashier = getNpcPersona('NpcWarungSpgCashier', 'female');
    expect(cashier.displayName).toBe('Teh Sari');
    expect(cashier.role).toBe('WARUNG_CASHIER');
    expect(cashier.canHealHp).toBe(15);

    const smartStudent = getNpcPersona('NpcSmartWalkStudent1', 'female');
    expect(smartStudent.role).toBe('STUDENT_SMART');
    expect(smartStudent.voicePitch).toBe('female');

    const pedestrian = getNpcPersona('NpcPedestrianDago', 'female');
    expect(pedestrian.role).toBe('PEDESTRIAN');
  });

  it('produces contextual Bandung/UNIKOM dialogue, heals on cat/cashier, and reacts to emotes & horn', () => {
    const cat = getNpcPersona('NpcKucingKampusBench', 'cat');
    const catHeal = pickNpcDialogueLine(cat, 'TALK', BASE_CTX, 0, true);
    expect(catHeal.healHp).toBe(5);
    expect(catHeal.tone).toBe('cat');
    expect(catHeal.text).toContain('Meong');

    const catCooldown = pickNpcDialogueLine(cat, 'TALK', BASE_CTX, 1, false);
    expect(catCooldown.healHp).toBe(0);

    const cashier = getNpcPersona('NpcWarungSpgCashier', 'female');
    const spgHeal = pickNpcDialogueLine(cashier, 'TALK', BASE_CTX, 0, true);
    expect(spgHeal.healHp).toBe(15);
    expect(spgHeal.tone).toBe('warm');

    const student = getNpcPersona('NpcMahasiswa1', 'male');
    const lowHpLine = pickNpcDialogueLine(
      student,
      'TALK',
      { ...BASE_CTX, playerHealth: 35 },
      0,
      false
    );
    expect(lowHpLine.tone).toBe('warm');
    expect(lowHpLine.text.toLowerCase()).toContain('hp');

    const usbLine = pickNpcDialogueLine(
      student,
      'TALK',
      { ...BASE_CTX, holdingUsb: true },
      0,
      false
    );
    expect(usbLine.text.toLowerCase()).toContain('bios');

    const satpam = getNpcPersona('NpcPakSatpam', 'male');
    const hornReply = pickNpcDialogueLine(satpam, 'HORN', BASE_CTX, 0, false);
    expect(hornReply.tone).toBe('warn');
    expect(hornReply.text.toLowerCase()).toContain('klakson');

    const danceReply = pickNpcDialogueLine(student, 'EMOTE_DANCE', BASE_CTX, 0, false);
    expect(danceReply.tone).toBe('warm');
  });

  it('computes hit outcomes: cat immunity, student flee vs KO, and Pak Satpam counter shove', () => {
    const cat = getNpcPersona('NpcKucingKampusBench', 'cat');
    const catHit = computeNpcHitOutcome(cat, 100, 30, false);
    expect(catHit.nextHp).toBe(100);
    expect(catHit.knockedDown).toBe(false);
    expect(catHit.nextMood).toBe('STARTLED');

    const student = getNpcPersona('NpcMahasiswa1', 'male');
    const punchFlee = computeNpcHitOutcome(student, 100, 20, false);
    expect(punchFlee.nextHp).toBe(80);
    expect(punchFlee.nextMood).toBe('FLEEING');
    expect(punchFlee.knockedDown).toBe(false);
    expect(punchFlee.counterDamage).toBe(0);

    const bikeKo = computeNpcHitOutcome(student, 80, 35, true);
    expect(bikeKo.knockedDown).toBe(true);
    expect(bikeKo.nextMood).toBe('KNOCKED_DOWN');

    const satpam = getNpcPersona('NpcPakSatpam', 'male');
    const satpamCounter = computeNpcHitOutcome(satpam, 100, 20, false);
    expect(satpamCounter.nextMood).toBe('HOSTILE_WARNING');
    expect(satpamCounter.counterDamage).toBe(12);
  });

  it('selects best looked-at interactable NPC and melee target while skipping knocked-down & cat', () => {
    const npcs: InteractiveNpcSnapshot[] = [
      {
        id: 'NpcKo',
        displayName: 'Ko',
        role: 'PEDESTRIAN',
        roleLabel: 'Warga',
        actionVerb: 'Sapa',
        x: 0,
        y: 0,
        z: -1.0,
        isCat: false,
        mood: 'KNOCKED_DOWN',
        hp: 0,
      },
      {
        id: 'NpcKucingKampusBench',
        displayName: 'Oyen',
        role: 'CAT',
        roleLabel: 'Kucing Kampus',
        actionVerb: 'Elus',
        x: 0,
        y: 0.48,
        z: -1.4,
        isCat: true,
        mood: 'CALM',
        hp: 100,
      },
      {
        id: 'NpcPakSatpam',
        displayName: 'Pak Dadang',
        role: 'SATPAM',
        roleLabel: 'Satpam UNIKOM',
        actionVerb: 'Ngobrol dengan',
        x: 0.1,
        y: 0,
        z: -1.8,
        isCat: false,
        mood: 'CALM',
        hp: 100,
      },
    ];

    const hovered = findBestInteractableNpc(
      { x: 0, y: 0, z: 0 },
      { x: 0, z: -1 },
      npcs
    );
    expect(hovered?.id).toBe('NpcKucingKampusBench');

    // Melee skips both KNOCKED_DOWN and CAT, hitting Pak Dadang
    const melee = findMeleeNpcTarget({ x: 0, y: 1.66, z: 0 }, 0, npcs);
    expect(melee?.npc.id).toBe('NpcPakSatpam');
  });

  it('integrates interactive NPCs cleanly in buildCourtyardLivingWorld (jsdom-safe)', () => {
    const world = buildCourtyardLivingWorld(false);
    const npcs = world.getInteractiveNpcs();
    expect(npcs.length).toBeGreaterThanOrEqual(40);

    const cat = npcs.find((n) => n.id === 'NpcKucingKampusBench');
    const satpam = npcs.find((n) => n.id === 'NpcPakSatpam');
    expect(cat?.displayName).toBe('Oyen');
    expect(satpam?.displayName).toBe('Pak Dadang');

    // Petting Oyen heals +5 HP first time, then respects cooldown
    const pet1 = world.interactWithNpc('NpcKucingKampusBench', { ...BASE_CTX, nowMs: 1000 });
    expect(pet1?.healHp).toBe(5);
    const pet2 = world.interactWithNpc('NpcKucingKampusBench', { ...BASE_CTX, nowMs: 5000 });
    expect(pet2?.healHp).toBe(0);

    // Punching Pak Satpam triggers counter-shove damage
    const satpamHit = world.punchNpc('NpcPakSatpam', 20, 0, -1, false);
    expect(satpamHit?.counterDamage).toBe(12);
    expect(satpamHit?.remainingHp).toBe(80);

    // Emote & horn near Pak Satpam return reactions cleanly
    if (satpam) {
      const emoteRes = world.notifyNpcEmote(
        { x: satpam.x + 1.5, y: satpam.y + 1.66, z: satpam.z },
        'WAVE',
        20000
      );
      expect(emoteRes).not.toBeNull();
      const hornRes = world.notifyNpcHorn(
        { x: satpam.x + 2.0, y: satpam.y + 1.66, z: satpam.z },
        21000
      );
      expect(hornRes).not.toBeNull();
    }

    // Update tick & dispose run cleanly without errors
    world.update(0.016, 1.0, true, false, { x: 0, z: 18 }, 100);
    world.dispose();
  });

  it('maps voiceClipId to real neural Indonesian MP3 files and spawns North Dipati Ukur mahasiswa', () => {
    const clipKeys = Object.keys(npcVoiceClipFiles);
    expect(clipKeys.length).toBeGreaterThanOrEqual(70);

    const personas = [
      getNpcPersona('NpcPakSatpam', 'male'),
      getNpcPersona('NpcWarungSpgCashier', 'female'),
      getNpcPersona('NpcMahasiswa1', 'male'),
      getNpcPersona('NpcMahasiswa2', 'female'),
      getNpcPersona('NpcPedestrianDago', 'female'),
      getNpcPersona('NpcPedestrianDipatiUkur', 'male'),
      getNpcPersona('NpcIndomaretStudent1', 'male'),
      getNpcPersona('NpcTomoroStudent1', 'female'),
      getNpcPersona('NpcBetuahStudent1', 'male'),
    ];

    const triggers = [
      'TALK',
      'GREET_PROXIMITY',
      'EMOTE_WAVE',
      'EMOTE_DANCE',
      'EMOTE_RAISE_HAND',
      'EMOTE_SIT',
      'HORN',
    ] as const;

    for (const p of personas) {
      for (const trig of triggers) {
        const res = pickNpcDialogueLine(p, trig, BASE_CTX, 0, true);
        expect(res.voiceClipId).toBeTruthy();
        expect(
          Object.prototype.hasOwnProperty.call(
            npcVoiceClipFiles,
            `/public/audio/npc/${res.voiceClipId}.mp3`
          ),
          `Missing voice clip: ${res.voiceClipId}.mp3`
        ).toBe(true);
      }
      const hit = computeNpcHitOutcome(p, 100, 20, false);
      expect(
        Object.prototype.hasOwnProperty.call(
          npcVoiceClipFiles,
          `/public/audio/npc/${hit.voiceClipId}.mp3`
        ),
        `Missing hit clip: ${hit.voiceClipId}.mp3`
      ).toBe(true);
    }

    // Spatial voice engine is strictly JSDOM-safe
    expect(() =>
      npcVoiceEngine.playNpcVoice({
        npcId: 'NpcIndomaretStudent1',
        clipId: 'student_campus_m_0',
        voicePitch: 'male',
        npcPos: { x: -31, y: 0.4, z: -171 },
        playerPos: { x: -32, y: 1.66, z: -170 },
        playerYaw: 0,
        volume: 0.8,
        muted: false,
      })
    ).not.toThrow();
    expect(() =>
      npcVoiceEngine.updateListener({ x: -32, y: 1.66, z: -170 }, 0, 0.8, false)
    ).not.toThrow();

    // Living world spawns >= 52 realistic interactive NPCs including North corridor mahasiswa
    const world = buildCourtyardLivingWorld(false);
    const npcs = world.getInteractiveNpcs();
    expect(npcs.length).toBeGreaterThanOrEqual(52);
    expect(npcs.some((n) => n.id === 'NpcIndomaretStudent1')).toBe(true);
    expect(npcs.some((n) => n.id === 'NpcTomoroStudent1')).toBe(true);
    expect(npcs.some((n) => n.id === 'NpcBetuahStudent1')).toBe(true);
    world.dispose();
  });
});
