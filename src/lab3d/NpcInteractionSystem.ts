export type NpcRole =
  | 'SATPAM'
  | 'CAT'
  | 'WARUNG_CASHIER'
  | 'STUDENT_COURTYARD'
  | 'STUDENT_UNIKOMMART'
  | 'STUDENT_MIRACLE'
  | 'STUDENT_SMART'
  | 'STUDENT_ZEBRA'
  | 'WARUNG_VISITOR'
  | 'PEDESTRIAN';

export type NpcMood =
  | 'CALM'
  | 'TALKING'
  | 'STARTLED'
  | 'FLEEING'
  | 'HOSTILE_WARNING'
  | 'KNOCKED_DOWN';

export type NpcBubbleTone = 'info' | 'warm' | 'warn' | 'panic' | 'cat';

export type NpcTrigger =
  | 'TALK'
  | 'GREET_PROXIMITY'
  | 'EMOTE_WAVE'
  | 'EMOTE_DANCE'
  | 'EMOTE_RAISE_HAND'
  | 'EMOTE_SIT'
  | 'HORN'
  | 'PUNCHED'
  | 'BIKE_HIT'
  | 'SATPAM_WITNESS'
  | 'KO';

export type NpcVoicePitch = 'male' | 'female' | 'satpam' | 'cat';

export interface NpcPersona {
  id: string;
  displayName: string;
  role: NpcRole;
  roleLabel: string;
  voicePitch: NpcVoicePitch;
  canHealHp: number;
  healCooldownMs: number;
  actionVerb: string;
}

export interface NpcInteractContext {
  playerHealth: number;
  playerRidingBike: boolean;
  holdingFood: boolean;
  holdingUsb: boolean;
  nowMs: number;
}

export interface InteractiveNpcSnapshot {
  id: string;
  displayName: string;
  role: NpcRole;
  roleLabel: string;
  actionVerb: string;
  x: number;
  y: number;
  z: number;
  isCat: boolean;
  mood: NpcMood;
  hp: number;
}

export interface NpcInteractOutcome {
  npcId: string;
  displayName: string;
  roleLabel: string;
  voicePitch: NpcVoicePitch;
  voiceClipId: string;
  text: string;
  tone: NpcBubbleTone;
  healHp: number;
  x?: number;
  y?: number;
  z?: number;
}

export interface NpcHitEffect {
  npcId: string;
  displayName: string;
  roleLabel: string;
  voicePitch: NpcVoicePitch;
  voiceClipId: string;
  text: string;
  tone: NpcBubbleTone;
  damageApplied: number;
  remainingHp: number;
  knockedDown: boolean;
  counterDamage: number;
  counterCause: string;
  x?: number;
  y?: number;
  z?: number;
}

const MALE_NAMES = [
  'Raka',
  'Dimas',
  'Fajar',
  'Bagas',
  'Reza',
  'Ilham',
  'Bima',
  'Daffa',
  'Galih',
  'Yoga',
  'Naufal',
  'Rizky',
  'Taufik',
  'Aditya',
];

const FEMALE_NAMES = [
  'Nabila',
  'Salma',
  'Tiara',
  'Alya',
  'Putri',
  'Dinda',
  'Syifa',
  'Zahra',
  'Caca',
  'Rani',
  'Intan',
  'Mega',
];

function hashName(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getNpcPersona(
  slotName: string,
  variant: 'male' | 'female' | 'cat'
): NpcPersona {
  if (variant === 'cat' || /kucing/i.test(slotName)) {
    return {
      id: slotName,
      displayName: 'Oyen',
      role: 'CAT',
      roleLabel: 'Kucing Kampus',
      voicePitch: 'cat',
      canHealHp: 5,
      healCooldownMs: 15000,
      actionVerb: 'Elus',
    };
  }

  if (/satpam/i.test(slotName)) {
    return {
      id: slotName,
      displayName: 'Pak Dadang',
      role: 'SATPAM',
      roleLabel: 'Satpam UNIKOM',
      voicePitch: 'satpam',
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/warungspgcashier/i.test(slotName)) {
    return {
      id: slotName,
      displayName: 'Teh Sari',
      role: 'WARUNG_CASHIER',
      roleLabel: 'Warung Nasi SPG',
      voicePitch: 'female',
      canHealHp: 15,
      healCooldownMs: 20000,
      actionVerb: 'Sapa',
    };
  }

  const pool = variant === 'female' ? FEMALE_NAMES : MALE_NAMES;
  const displayName = pool[hashName(slotName) % pool.length];
  const voicePitch: NpcVoicePitch = variant === 'female' ? 'female' : 'male';

  if (/warungspg/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'WARUNG_VISITOR',
      roleLabel: 'Pembeli Warung SPG',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/indomaret/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_UNIKOMMART',
      roleLabel: 'Mahasiswa Dipati Ukur',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/tomoro/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_SMART',
      roleLabel: 'Mahasiswa Tomoro',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/betuah/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_COURTYARD',
      roleLabel: 'Mahasiswa Betuah',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/unikommart/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_UNIKOMMART',
      roleLabel: 'Pengunjung Unikommart',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/miracle/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_MIRACLE',
      roleLabel: 'Mahasiswa Miracle',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/zebra/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_ZEBRA',
      roleLabel: 'Pejalan Dipati Ukur',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/smart/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'STUDENT_SMART',
      roleLabel: 'Mahasiswa Smart Bldg',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Ngobrol dengan',
    };
  }

  if (/pedestrian/i.test(slotName)) {
    return {
      id: slotName,
      displayName,
      role: 'PEDESTRIAN',
      roleLabel: 'Warga Dipati Ukur',
      voicePitch,
      canHealHp: 0,
      healCooldownMs: 0,
      actionVerb: 'Sapa',
    };
  }

  return {
    id: slotName,
    displayName,
    role: 'STUDENT_COURTYARD',
    roleLabel: 'Mahasiswa UNIKOM',
    voicePitch,
    canHealHp: 0,
    healCooldownMs: 0,
    actionVerb: 'Ngobrol dengan',
  };
}

const ROLE_TALK_LINES: Record<NpcRole, readonly string[]> = {
  SATPAM: [
    'Pagi! Parkir motor yang rapi ya, jangan nutupin jalur keluar Lab.',
    'Kalau mau ke Warmindo Betuah, lurus aja ke arah utara Jl. Dipati Ukur.',
    'Hati-hati nyebrang depan Smart Building, angkot Dago suka kenceng.',
    'Praktikum BIOS lancar? Jangan lupa absen di meja dosen ya!',
  ],
  CAT: [
    'Meong~ *dengkuran santai di bangku pohon*',
    'Prrr~ *menggeliat manja kena angin Bandung*',
    'Mrrrow~ *ngelirik ke arah Warmindo Betuah*',
  ],
  WARUNG_CASHIER: [
    'Mangga Aa/Teteh, tambih sambel hejo atau teh tawar hangat?',
    'Ayam goreng SPG baru mateng nih, cocok buat habis praktikum!',
    'Kalau capek keliling kampus, mampir sini dulu ya, biar seger lagi.',
  ],
  STUDENT_COURTYARD: [
    'Baru beres install Windows 10 di Lab BIOS? Tadi partisi gue sempet error haha.',
    'Si Oyen betah banget tidur di bangku pohon situ, udah kayak pemilik kampus.',
    'Habis ini gas ke Warmindo Betuah yuk, pengen Indomie telor kornet!',
    'Enak ya adem banget halaman kampus hari ini, cocok buat nongkrong.',
  ],
  STUDENT_UNIKOMMART: [
    'Antrian kopi dingin Unikommart lumayan rame hari ini, tapi seger banget.',
    'Lagi nunggu temen fotokopi modul praktikum dulu nih.',
    'Es krim di dalem Unikommart juara sih buat siang-siang di Dipati Ukur.',
  ],
  STUDENT_MIRACLE: [
    'Tadi habis dari ATM BNI di depan Gedung Miracle, untung gak antri panjang.',
    'Anak-anak UTV lagi pada siap-siap liputan di dalam Gedung Miracle tuh.',
    'Parkiran penuh banget hari ini, untung tadi dapet spot dekat gerbang.',
  ],
  STUDENT_SMART: [
    'Lift UNIKOM Smart Building jam segini rame banget, harus sabar nunggu.',
    'Kuliah di Smart Building pemandangannya keren banget ke arah Dago.',
    'Katanya tugas jaringan minggu ini suruh setting router Cisco juga ya?',
  ],
  STUDENT_ZEBRA: [
    'Mau nyebrang zebra cross Dipati Ukur harus tengok kanan-kiri dulu!',
    'Angkot hijau Dago-Ciroyom lewat terus tiap menit di sini.',
    'Hati-hati motor knalpot brong suka ngebut di depan Smart Building!',
  ],
  WARUNG_VISITOR: [
    'Sambel Warung Nasi SPG emang gak pernah gagal, pedesnya nagih!',
    'Lagi istirahat makan siang dulu sebelum lanjut praktikum sore.',
    'Porsi nasi di sini cocok banget buat kantong mahasiswa.',
  ],
  PEDESTRIAN: [
    'Bandung hari ini adem banget ya, enak buat jalan kaki di Jl. Dipati Ukur.',
    'Permisi mas, rame banget ya mahasiswa UNIKOM jam segini.',
    'Hati-hati di jalan ya, Jl. Dipati Ukur lagi padat merayap.',
  ],
};

const PROXIMITY_GREETINGS: Record<NpcRole, readonly string[]> = {
  SATPAM: ['Halo! Selamat datang di area Lab UNIKOM.', 'Hati-hati di jalan ya!'],
  CAT: ['Meong~'],
  WARUNG_CASHIER: ['Mangga mampir, Aa/Teteh!'],
  STUDENT_COURTYARD: ['Eh bro, udah kelar praktikum?', 'Santai dulu di sini yuk!'],
  STUDENT_UNIKOMMART: ['Mau jajan ke Unikommart?'],
  STUDENT_MIRACLE: ['Halo! Baru dari Lab ya?'],
  STUDENT_SMART: ['Semangat kuliahnya bro!'],
  STUDENT_ZEBRA: ['Hati-hati nyebrang ya!'],
  WARUNG_VISITOR: ['Wangi banget ayam gorengnya nih.'],
  PEDESTRIAN: ['Permisi, mari mas!'],
};

export function pickNpcDialogueLine(
  persona: NpcPersona,
  trigger: NpcTrigger,
  ctx: NpcInteractContext,
  talkCount: number,
  canTriggerHeal: boolean
): { text: string; tone: NpcBubbleTone; healHp: number; voiceClipId: string } {
  const safeCount = Math.max(0, Math.floor(talkCount));
  const genderTag = persona.voicePitch === 'female' ? 'f' : 'm';

  if (trigger === 'SATPAM_WITNESS') {
    return {
      text: 'WOY! Jangan ribut di area kampus! Saya awasi ya!',
      tone: 'warn',
      healHp: 0,
      voiceClipId: 'satpam_witness',
    };
  }

  if (trigger === 'HORN') {
    if (persona.role === 'CAT') {
      return {
        text: 'Meong?! *kaget denger klakson*',
        tone: 'cat',
        healHp: 0,
        voiceClipId: 'cat_startled',
      };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Heh! Jangan klakson keras-keras di depan Pos Satpam!',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_horn',
      };
    }
    const hornLines = [
      'Woy kaget!! Santai dong klaksonnya!',
      'Iya iya minggir, ngebut amat bang!',
      'Telolet bang? Haha hati-hati di jalan!',
    ];
    return {
      text: hornLines[(safeCount + hashName(persona.id)) % hornLines.length],
      tone: 'warn',
      healHp: 0,
      voiceClipId: `horn_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_WAVE') {
    if (persona.role === 'CAT') {
      return {
        text: 'Meong~ *kedip-kedip manis*',
        tone: 'cat',
        healHp: 0,
        voiceClipId: 'cat_happy',
      };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Siap! Halo juga, semangat praktikumnya!',
        tone: 'warm',
        healHp: 0,
        voiceClipId: 'satpam_wave',
      };
    }
    return {
      text: 'Halo bro! Apa kabar?',
      tone: 'warm',
      healHp: 0,
      voiceClipId: `wave_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_DANCE') {
    if (persona.role === 'CAT') {
      return {
        text: 'Mrrrow~ *ekor goyang ikut irama*',
        tone: 'cat',
        healHp: 0,
        voiceClipId: 'cat_happy',
      };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Waduh asik bener jogetnya, kayak di Club Betuah aja!',
        tone: 'warm',
        healHp: 0,
        voiceClipId: 'satpam_dance',
      };
    }
    return {
      text: 'Wih gokil jogetnya! Gas terus bro!',
      tone: 'warm',
      healHp: 0,
      voiceClipId: `dance_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_RAISE_HAND') {
    if (persona.role === 'SATPAM') {
      return {
        text: 'Ada yang bisa dibantu? Lab BIOS ada di sebelah situ.',
        tone: 'info',
        healHp: 0,
        voiceClipId: 'satpam_help',
      };
    }
    if (persona.role === 'CAT') {
      return {
        text: 'Meong? *angkat kepala*',
        tone: 'cat',
        healHp: 0,
        voiceClipId: 'cat_calm',
      };
    }
    return {
      text: 'Kenapa bro? Butuh bantuan praktikum?',
      tone: 'info',
      healHp: 0,
      voiceClipId: `help_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_SIT') {
    if (persona.role === 'CAT') {
      return {
        text: 'Prrr~ *ikut rebahan*',
        tone: 'cat',
        healHp: 0,
        voiceClipId: 'cat_calm',
      };
    }
    return {
      text: 'Asik juga santai-santai di sini ya.',
      tone: 'info',
      healHp: 0,
      voiceClipId: `sit_${genderTag}`,
    };
  }

  if (trigger === 'GREET_PROXIMITY') {
    const greets = PROXIMITY_GREETINGS[persona.role];
    const idx = (safeCount + hashName(persona.id)) % greets.length;
    let voiceClipId = `greet_${genderTag}_${idx % 2}`;
    if (persona.role === 'CAT') voiceClipId = 'cat_calm';
    else if (persona.role === 'SATPAM') voiceClipId = `satpam_greet_${idx % 2}`;
    else if (persona.role === 'WARUNG_CASHIER') voiceClipId = 'cashier_greet';
    else if (persona.role === 'PEDESTRIAN' || persona.role === 'STUDENT_ZEBRA') {
      voiceClipId = `greet_ped_${genderTag}`;
    }
    return {
      text: greets[idx],
      tone: persona.role === 'CAT' ? 'cat' : 'info',
      healHp: 0,
      voiceClipId,
    };
  }

  // Direct TALK / Petting interaction
  if (persona.role === 'CAT') {
    if (canTriggerHeal && persona.canHealHp > 0) {
      return {
        text: `Meong~ ♥ *dielus makin manja* (+${persona.canHealHp} HP)`,
        tone: 'cat',
        healHp: persona.canHealHp,
        voiceClipId: 'cat_happy',
      };
    }
    const catLines = ROLE_TALK_LINES.CAT;
    return {
      text: catLines[safeCount % catLines.length],
      tone: 'cat',
      healHp: 0,
      voiceClipId: 'cat_calm',
    };
  }

  if (persona.role === 'WARUNG_CASHIER' && canTriggerHeal && persona.canHealHp > 0) {
    return {
      text: `Mangga Aa/Teteh, ini teh tawar & gorengan anget dulu! (+${persona.canHealHp} HP)`,
      tone: 'warm',
      healHp: persona.canHealHp,
      voiceClipId: 'cashier_heal',
    };
  }

  // Contextual overrides on first/alternate turns
  if (ctx.playerHealth < 50 && safeCount % 2 === 0) {
    if (persona.role === 'SATPAM') {
      return {
        text: 'Waduh kamu keliatan babak belur! Istirahat dulu atau makan di Betuah/Warung SPG.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_lowhp',
      };
    }
    return {
      text: 'Eh bro, kamu kelihatan lemes! Elus si Oyen atau makan dulu di Betuah biar HP naik!',
      tone: 'warm',
      healHp: 0,
      voiceClipId: `ctx_lowhp_${genderTag}`,
    };
  }

  if (ctx.holdingUsb && safeCount % 3 === 0) {
    return {
      text: 'Bawa flashdisk Windows 10 tuh? Semangat praktikum BIOS di Lab!',
      tone: 'info',
      healHp: 0,
      voiceClipId: `ctx_usb_${genderTag}`,
    };
  }

  if (ctx.holdingFood && safeCount % 3 === 0) {
    return {
      text: 'Wah wangi banget makanannya! Baru beli dari Warmindo Betuah ya?',
      tone: 'warm',
      healHp: 0,
      voiceClipId: `ctx_food_${genderTag}`,
    };
  }

  if (ctx.playerRidingBike && safeCount % 2 === 0) {
    return {
      text:
        persona.role === 'SATPAM'
          ? 'Pelan-pelan naik motornya ya, banyak mahasiswa jalan kaki!'
          : 'Keren motornya! Hati-hati ngebut di Jl. Dipati Ukur ya!',
      tone: persona.role === 'SATPAM' ? 'warn' : 'info',
      healHp: 0,
      voiceClipId: persona.role === 'SATPAM' ? 'satpam_bike' : `ctx_bike_${genderTag}`,
    };
  }

  const lines = ROLE_TALK_LINES[persona.role];
  const idx = safeCount % lines.length;
  let voiceClipId = `student_courtyard_${genderTag}_${idx % 4}`;
  if (persona.role === 'SATPAM') {
    voiceClipId = `satpam_talk_${idx % 4}`;
  } else if (persona.role === 'WARUNG_CASHIER') {
    voiceClipId = `cashier_talk_${idx % 3}`;
  } else if (persona.role === 'PEDESTRIAN' || persona.role === 'STUDENT_ZEBRA') {
    voiceClipId = `ped_${genderTag}_${idx % 3}`;
  } else if (
    persona.role === 'STUDENT_UNIKOMMART' ||
    persona.role === 'STUDENT_MIRACLE' ||
    persona.role === 'STUDENT_SMART' ||
    persona.role === 'WARUNG_VISITOR'
  ) {
    voiceClipId = `student_campus_${genderTag}_${(idx + hashName(persona.id)) % 4}`;
  }

  return {
    text: lines[idx],
    tone: persona.role === 'WARUNG_CASHIER' ? 'warm' : 'info',
    healHp: 0,
    voiceClipId,
  };
}

export function computeNpcHitOutcome(
  persona: NpcPersona,
  currentHp: number,
  damage: number,
  isBikeHit: boolean
): {
  nextHp: number;
  nextMood: NpcMood;
  knockedDown: boolean;
  counterDamage: number;
  line: string;
  tone: NpcBubbleTone;
  voiceClipId: string;
} {
  const genderTag = persona.voicePitch === 'female' ? 'f' : 'm';

  if (persona.role === 'CAT') {
    return {
      nextHp: 100,
      nextMood: 'STARTLED',
      knockedDown: false,
      counterDamage: 0,
      line: 'Meong!! *lompat kaget* Jangan galak sama kucing kampus!',
      tone: 'cat',
      voiceClipId: 'cat_startled',
    };
  }

  const safeDmg = Math.max(0, Math.round(Number.isFinite(damage) ? damage : 0));
  const nextHp = Math.max(0, Math.round(currentHp) - safeDmg);
  const knockedDown = nextHp <= 0 || isBikeHit;

  if (knockedDown) {
    return {
      nextHp,
      nextMood: 'KNOCKED_DOWN',
      knockedDown: true,
      counterDamage: 0,
      line: isBikeHit
        ? 'WOY LIAT JALAN!! Aduh sakit banget!!'
        : 'Aduh... pusing banget... ampun bro...',
      tone: 'panic',
      voiceClipId: isBikeHit ? `bike_hit_${genderTag}` : `ko_${genderTag}`,
    };
  }

  if (persona.role === 'SATPAM') {
    return {
      nextHp,
      nextMood: 'HOSTILE_WARNING',
      knockedDown: false,
      counterDamage: 12,
      line: 'HEH! Berani mukul Satpam UNIKOM?! *dorong balik*',
      tone: 'panic',
      voiceClipId: 'satpam_counter',
    };
  }

  const fleeLines = [
    'ADUH!! Apaan sih mukul-mukul?!',
    'WOY SANTAI BRO! Lapor Pak Satpam nih!!',
    'Tolong!! Ada yang ngamuk di kampus!',
  ];
  return {
    nextHp,
    nextMood: 'FLEEING',
    knockedDown: false,
    counterDamage: 0,
    line: fleeLines[(nextHp + hashName(persona.id)) % fleeLines.length],
    tone: 'panic',
    voiceClipId: `flee_${genderTag}`,
  };
}

export function findBestInteractableNpc(
  playerPos: { x: number; y: number; z: number },
  lookDir: { x: number; z: number },
  npcs: readonly InteractiveNpcSnapshot[],
  maxDist = 2.95
): InteractiveNpcSnapshot | null {
  if (npcs.length === 0) return null;
  const lookLen = Math.hypot(lookDir.x, lookDir.z) || 1;
  const nLookX = lookDir.x / lookLen;
  const nLookZ = lookDir.z / lookLen;
  const maxDistSq = maxDist * maxDist;

  let best: InteractiveNpcSnapshot | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < npcs.length; i += 1) {
    const npc = npcs[i];
    if (npc.mood === 'KNOCKED_DOWN' || npc.mood === 'FLEEING') continue;
    const dx = npc.x - playerPos.x;
    const dz = npc.z - playerPos.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > maxDistSq) continue;
    if (Math.abs(npc.y - playerPos.y) > 2.2) continue;

    const dist = Math.sqrt(distSq);
    const invD = dist > 0.01 ? 1 / dist : 0;
    const dot = (dx * invD) * nLookX + (dz * invD) * nLookZ;
    if (dist > 1.25 && dot < 0.25) continue;

    const score = dist - dot * 0.75;
    if (score < bestScore) {
      bestScore = score;
      best = npc;
    }
  }

  return best;
}

export function findMeleeNpcTarget(
  playerPos: { x: number; y: number; z: number },
  yaw: number,
  npcs: readonly InteractiveNpcSnapshot[],
  maxRange = 2.35
): { npc: InteractiveNpcSnapshot; dirX: number; dirZ: number } | null {
  if (npcs.length === 0) return null;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const maxRangeSq = maxRange * maxRange;

  let best: InteractiveNpcSnapshot | null = null;
  let bestDistSq = Infinity;

  for (let i = 0; i < npcs.length; i += 1) {
    const npc = npcs[i];
    if (npc.isCat || npc.mood === 'KNOCKED_DOWN') continue;
    const dx = npc.x - playerPos.x;
    const dz = npc.z - playerPos.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > maxRangeSq) continue;
    if (Math.abs(npc.y - (playerPos.y - 1.66)) > 1.7) continue;

    const dist = Math.sqrt(distSq);
    const invD = dist > 0.001 ? 1 / dist : 0;
    const dot = dist < 0.55 ? 1 : (dx * invD) * fwdX + (dz * invD) * fwdZ;
    if (dot < 0.42) continue;

    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = npc;
    }
  }

  if (!best) return null;
  const dx = best.x - playerPos.x;
  const dz = best.z - playerPos.z;
  const len = Math.hypot(dx, dz);
  return {
    npc: best,
    dirX: len > 0.01 ? dx / len : fwdX,
    dirZ: len > 0.01 ? dz / len : fwdZ,
  };
}

export const NPC_HUMAN_RADIUS = 0.34;
export const NPC_CAT_RADIUS = 0.24;

export interface NpcCollisionResult {
  x: number;
  z: number;
  blocked: boolean;
  bumpedNpcId: string | null;
  bumpDirX: number;
  bumpDirZ: number;
  overlapDepth: number;
}

/**
 * Pure solid circle-circle collision resolver preventing the player or a motorcycle
 * from clipping through upright campus & street NPCs. Knocked-down NPCs lying on the
 * ground are skipped so the actor never gets trapped on a fallen body.
 */
export function resolveActorAgainstNpcs(
  x: number,
  z: number,
  actorRadius: number,
  actorGroundY: number,
  npcs: readonly InteractiveNpcSnapshot[]
): NpcCollisionResult {
  let curX = x;
  let curZ = z;
  let blocked = false;
  let bumpedNpcId: string | null = null;
  let bumpDirX = 0;
  let bumpDirZ = 0;
  let maxOverlap = 0;

  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < npcs.length; i += 1) {
      const npc = npcs[i];
      if (npc.mood === 'KNOCKED_DOWN') continue;
      if (Math.abs(npc.y - actorGroundY) > 1.55) continue;

      const npcRadius = npc.isCat ? NPC_CAT_RADIUS : NPC_HUMAN_RADIUS;
      const minDist = actorRadius + npcRadius;
      const dx = curX - npc.x;
      const dz = curZ - npc.z;
      const distSq = dx * dx + dz * dz;
      if (distSq >= minDist * minDist) continue;

      const dist = Math.sqrt(distSq);
      const nx = dist > 1e-4 ? dx / dist : 0;
      const nz = dist > 1e-4 ? dz / dist : 1;
      const overlap = minDist - dist;

      curX = npc.x + nx * minDist;
      curZ = npc.z + nz * minDist;
      blocked = true;

      if (overlap > maxOverlap) {
        maxOverlap = overlap;
        bumpedNpcId = npc.id;
        bumpDirX = -nx;
        bumpDirZ = -nz;
      }
    }
  }

  return {
    x: curX,
    z: curZ,
    blocked,
    bumpedNpcId,
    bumpDirX,
    bumpDirZ,
    overlapDepth: maxOverlap,
  };
}
