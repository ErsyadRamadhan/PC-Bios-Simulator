import { PLAYER_EYE_HEIGHT } from './labLayout';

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
  | 'AMBIENT_CHATTER'
  | 'BUMP_FOOT_LIGHT'
  | 'BUMP_FOOT_HARD'
  | 'BUMP_VEHICLE'
  | 'EMOTE_WAVE'
  | 'EMOTE_DANCE'
  | 'EMOTE_RAISE_HAND'
  | 'EMOTE_SIT'
  | 'HORN'
  | 'PUNCHED'
  | 'BIKE_HIT'
  | 'SATPAM_WITNESS'
  | 'KO';

export type NpcBumpSource = 'FOOT' | 'BIKE' | 'CAR';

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
  playerDrivingCar?: boolean;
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

const SATPAM_TALK_LINES = [
  'Selamat siang. Ada keperluan apa di area kampus?',
  'Tolong parkir kendaraannya sesuai garis ya, jangan menghalangi akses keluar.',
  'Kalau mau menyeberang di Jl. Dipati Ukur, hati-hati kendaraan dari arah Dago.',
  'Ruang lab komputer ada di dalam gedung sebelah sana, silakan lapor kalau butuh arahan.',
] as const;

const CASHIER_TALK_LINES = [
  'Mangga, mau pesan apa? Ada ayam goreng, nasi hangat, sama teh tawar.',
  'Silakan dilihat dulu menunya, boleh duduk dulu kalau mau makan di sini.',
  'Sambel hijaunya baru dibuat, kalau mau tambah tinggal bilang aja ya.',
] as const;

const CAT_TALK_LINES = [
  'Meong~ *dengkuran santai di bangku pohon*',
  'Prrr~ *menggeliat manja kena angin Bandung*',
  'Mrrrow~ *ngelirik ke arah Warmindo Betuah*',
] as const;

const STRANGER_TALK_M = [
  'Ya? Ada perlu apa ya?',
  'Maaf, saya lagi buru-buru nih.',
  'Kenapa ya? Oh, kalau cari gedung kampus lurus aja ke sana.',
  'Maaf, kita kenal ya? Saya mau lanjut jalan dulu.',
  'Iya, kenapa? Lagi cari tempat makan? Di ujung sana ada warmindo sama warung nasi.',
  'Sori, saya lagi nunggu temen soalnya.',
  'Ada yang bisa dibantu? Tapi bentar aja ya, mau masuk kelas.',
  'Oh, permisi ya, lagi bales pesan bentar.',
] as const;

const STRANGER_TALK_F = [
  'Iya? Ada yang bisa dibantu?',
  'Maaf ya, saya lagi buru-buru nih.',
  'Eh, kenapa ya? Kalau cari minimarket ada di sebelah sana.',
  'Maaf, kayaknya kita gak kenal ya. Permisi dulu.',
  'Sori ya, lagi nunggu temen di sini.',
  'Ada perlu apa? Kalau mau ke gedung utama tinggal ikutin trotoar ini aja.',
  'Maaf, lagi sibuk bentar ya.',
  'Oh iya, kenapa? Hati-hati ya kalau mau nyebrang, jalanannya lumayan padat.',
] as const;

const AMBIENT_CHATTER_M = [
  'Halo? Iya, aku udah di Dipati Ukur nih, bentar lagi nyampe.',
  'Iya, tunggu aja di depan Indomaret ya, agak macet soalnya.',
  'Duh, laper banget lagi... makan siang di mana ya enaknya.',
  'Bentar ya, aku masih jalan kaki, suaranya agak putus-putus.',
  'Gila, Jl. Dipati Ukur jam segini rame banget.',
  'Aduh, tugas minggu ini belum beres lagi, mesti lembur nih.',
  'Halo? Jadi gak nanti sore? Kabarin lewat chat aja ya.',
  'Lumayan adem sih Bandung hari ini, enak buat jalan kaki.',
] as const;

const AMBIENT_CHATTER_F = [
  'Halo? Iya, aku udah deket kampus kok, paling lima menit lagi.',
  'Nanti ketemu di depan minimarket aja ya, biar gampang.',
  'Duh, lupa bawa payung lagi, semoga gak hujan sore ini.',
  'Iya Ma, nanti pulangnya agak sorean, masih ada urusan bentar.',
  'Eh, tadi kelasnya jadi pindah ruangan gak ya? Coba cek grup dulu deh.',
  'Panas banget ya siang ini, pengen beli es kopi dulu deh.',
  'Bentar ya, aku lagi nyebrang dulu, nanti aku telepon lagi.',
  'Angkot Dago dari tadi penuh terus, jalan kaki aja deh sekalian.',
] as const;

const PASS_BY_M = ['Permisi.', 'Punten ya.', 'Mari.'] as const;
const PASS_BY_F = ['Permisi ya.', 'Punten.', 'Mari ya.'] as const;

const BUMP_FOOT_LIGHT_M = [
  'Eh, maaf...',
  'Permisi, hati-hati dong.',
  'Waduh, sori, gak lihat tadi.',
  'Eh, nyenggol nih. Pelan-pelan ya.',
] as const;

const BUMP_FOOT_LIGHT_F = [
  'Eh, maaf ya.',
  'Aduh, pelan-pelan dong.',
  'Permisi, agak minggir dikit ya.',
  'Eh, kaget, sori ya.',
] as const;

const BUMP_FOOT_HARD_M = [
  'Woy, lihat jalan dong kalau lari!',
  'Aduh! Main tabrak aja sih, santai dikit lah!',
  'Ck, buru-buru amat sih, nabrak kan!',
  'Eh! Mata dipakai dong, trotoar masih lebar!',
] as const;

const BUMP_FOOT_HARD_F = [
  'Aduh! Lihat-lihat dong kalau lari!',
  'Ih, main nabrak aja sih! Pelan-pelan kenapa!',
  'Eh, hati-hati dong, sakit tau!',
  'Ya ampun, nabrak orang kok gak bilang maaf sih!',
] as const;

const BUMP_VEH_M = [
  'Woy! Hati-hati bawa kendaraan, ada orang jalan!',
  'Eh! Rem dong, hampir ketabrak nih!',
  'Awas dong! Jalanan sempit malah mepet-mepet!',
] as const;

const BUMP_VEH_F = [
  'Eh! Hati-hati dong, hampir kena saya!',
  'Aduh, pelan-pelan bawa kendaraannya, orang lagi jalan!',
  'Waduh, kaget! Lihat pejalan kaki dong!',
] as const;

const HORN_LINES_M = [
  'Aduh kaget! Jangan klakson deket-deket dong!',
  'Iya, sabar, lagi minggir nih.',
  'Ck, berisik banget sih klaksonnya.',
] as const;

const HORN_LINES_F = [
  'Ih kaget! Pelan-pelan dong klaksonnya.',
  'Iya iya, sebentar, saya minggir dulu.',
  'Aduh, bikin jantungan aja klaksonnya.',
] as const;

export function pickNpcDialogueLine(
  persona: NpcPersona,
  trigger: NpcTrigger,
  ctx: NpcInteractContext,
  talkCount: number,
  canTriggerHeal: boolean
): { text: string; tone: NpcBubbleTone; healHp: number; voiceClipId: string } {
  const safeCount = Math.max(0, Math.floor(talkCount));
  const seed = safeCount + hashName(persona.id);
  const isFemale = persona.voicePitch === 'female';
  const genderTag = isFemale ? 'f' : 'm';

  if (trigger === 'SATPAM_WITNESS') {
    return {
      text: 'Heh! Berhenti! Jangan bikin keributan di area kampus!',
      tone: 'warn',
      healHp: 0,
      voiceClipId: 'satpam_witness',
    };
  }

  // Foot bump while walking (NEVER mentions klakson, motor, or mobil!)
  if (trigger === 'BUMP_FOOT_LIGHT') {
    if (persona.role === 'CAT') {
      return { text: 'Meong?!', tone: 'cat', healHp: 0, voiceClipId: 'cat_startled' };
    }
    if (persona.role === 'SATPAM') {
      const idx = seed % 2;
      return {
        text: idx === 0 ? 'Eh, pelan-pelan jalannya, lihat depan.' : 'Hati-hati ya, jangan buru-buru nabrak orang.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: `satpam_bump_foot_${idx}`,
      };
    }
    const pool = isFemale ? BUMP_FOOT_LIGHT_F : BUMP_FOOT_LIGHT_M;
    const idx = seed % pool.length;
    return {
      text: pool[idx],
      tone: 'info',
      healHp: 0,
      voiceClipId: `bump_foot_light_${genderTag}_${idx}`,
    };
  }

  // Foot bump while sprinting/running into NPC (annoyed real-life stranger, ZERO klakson/motor!)
  if (trigger === 'BUMP_FOOT_HARD') {
    if (persona.role === 'CAT') {
      return { text: 'Meong!!', tone: 'cat', healHp: 0, voiceClipId: 'cat_startled' };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Heh! Jangan lari-lari nabrak orang di area kampus!',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_bump_hard',
      };
    }
    const pool = isFemale ? BUMP_FOOT_HARD_F : BUMP_FOOT_HARD_M;
    const idx = seed % pool.length;
    return {
      text: pool[idx],
      tone: 'warn',
      healHp: 0,
      voiceClipId: `bump_foot_hard_${genderTag}_${idx}`,
    };
  }

  // Slow car/motorcycle bump against pedestrian (ONLY when player is in a vehicle!)
  if (trigger === 'BUMP_VEHICLE') {
    if (persona.role === 'CAT') {
      return { text: 'Meong!!', tone: 'cat', healHp: 0, voiceClipId: 'cat_startled' };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Heh! Pelan-pelan bawa kendaraan di sini, utamakan pejalan kaki!',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_bump_veh',
      };
    }
    const pool = isFemale ? BUMP_VEH_F : BUMP_VEH_M;
    const idx = seed % pool.length;
    return {
      text: pool[idx],
      tone: 'warn',
      healHp: 0,
      voiceClipId: `bump_veh_${genderTag}_${idx}`,
    };
  }

  // Actual vehicle horn reaction (ONLY when player honks inside a car or motorcycle!)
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
        text: 'Heh! Jangan klakson keras-keras di area kampus.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_horn',
      };
    }
    const pool = isFemale ? HORN_LINES_F : HORN_LINES_M;
    const idx = seed % pool.length;
    return {
      text: pool[idx],
      tone: 'warn',
      healHp: 0,
      voiceClipId: `horn_${genderTag}_${idx}`,
    };
  }

  if (trigger === 'EMOTE_WAVE') {
    if (persona.role === 'CAT') {
      return { text: 'Meong~ *kedip-kedip*', tone: 'cat', healHp: 0, voiceClipId: 'cat_happy' };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Ya, selamat siang. Ada yang perlu dibantu?',
        tone: 'info',
        healHp: 0,
        voiceClipId: 'satpam_wave',
      };
    }
    return {
      text: isFemale ? 'Eh, maaf, kayaknya salah orang deh.' : 'Eh? Manggil saya? Oh, permisi.',
      tone: 'info',
      healHp: 0,
      voiceClipId: `wave_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_DANCE') {
    if (persona.role === 'CAT') {
      return { text: 'Mrrrow~', tone: 'cat', healHp: 0, voiceClipId: 'cat_happy' };
    }
    if (persona.role === 'SATPAM') {
      return {
        text: 'Tolong jangan mengganggu ketertiban di area umum ya.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_dance',
      };
    }
    return {
      text: isFemale
        ? 'Aneh-aneh aja deh, lagi bikin konten kali ya...'
        : 'Lah, ngapain sih orang joget di pinggir jalan...',
      tone: 'info',
      healHp: 0,
      voiceClipId: `dance_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_RAISE_HAND') {
    if (persona.role === 'SATPAM') {
      return {
        text: 'Ya, ada keperluan apa? Ruang lab ada di sebelah situ.',
        tone: 'info',
        healHp: 0,
        voiceClipId: 'satpam_help',
      };
    }
    if (persona.role === 'CAT') {
      return { text: 'Meong?', tone: 'cat', healHp: 0, voiceClipId: 'cat_calm' };
    }
    return {
      text: isFemale ? 'Iya, ada yang mau ditanyain?' : 'Kenapa? Mau nanya arah jalan?',
      tone: 'info',
      healHp: 0,
      voiceClipId: `help_${genderTag}`,
    };
  }

  if (trigger === 'EMOTE_SIT') {
    if (persona.role === 'CAT') {
      return { text: 'Prrr~ *ikut rebahan*', tone: 'cat', healHp: 0, voiceClipId: 'cat_calm' };
    }
    return {
      text: isFemale ? 'Enak juga ya, agak adem di pinggir sini.' : 'Lumayan teduh sih duduk di sini.',
      tone: 'info',
      healHp: 0,
      voiceClipId: `sit_${genderTag}`,
    };
  }

  // Overheard real-life street/phone ambient chatter (strangers minding their own business)
  if (trigger === 'AMBIENT_CHATTER') {
    if (persona.role === 'CAT') {
      return { text: 'Meong~', tone: 'cat', healHp: 0, voiceClipId: 'cat_calm' };
    }
    if (persona.role === 'SATPAM') {
      const idx = seed % 2;
      return {
        text: idx === 0 ? 'Selamat siang, silakan.' : 'Hati-hati di jalan ya.',
        tone: 'info',
        healHp: 0,
        voiceClipId: `satpam_greet_${idx}`,
      };
    }
    if (persona.role === 'WARUNG_CASHIER') {
      return {
        text: 'Mangga, silakan mampir.',
        tone: 'warm',
        healHp: 0,
        voiceClipId: 'cashier_greet',
      };
    }
    const pool = isFemale ? AMBIENT_CHATTER_F : AMBIENT_CHATTER_M;
    const idx = seed % pool.length;
    return {
      text: pool[idx],
      tone: 'info',
      healHp: 0,
      voiceClipId: `amb_${genderTag}_${idx}`,
    };
  }

  // Brief neutral Bandung stranger pass-by ("Permisi." / "Punten.")
  if (trigger === 'GREET_PROXIMITY') {
    if (persona.role === 'CAT') {
      return { text: 'Meong~', tone: 'cat', healHp: 0, voiceClipId: 'cat_calm' };
    }
    if (persona.role === 'SATPAM') {
      const idx = seed % 2;
      return {
        text: idx === 0 ? 'Selamat siang, silakan.' : 'Hati-hati di jalan ya.',
        tone: 'info',
        healHp: 0,
        voiceClipId: `satpam_greet_${idx}`,
      };
    }
    if (persona.role === 'WARUNG_CASHIER') {
      return {
        text: 'Mangga, silakan mampir.',
        tone: 'warm',
        healHp: 0,
        voiceClipId: 'cashier_greet',
      };
    }
    const pool = isFemale ? PASS_BY_F : PASS_BY_M;
    const idx = seed % pool.length;
    return {
      text: pool[idx],
      tone: 'info',
      healHp: 0,
      voiceClipId: `pass_${genderTag}_${idx}`,
    };
  }

  // Direct TALK / Petting interaction (Press E)
  if (persona.role === 'CAT') {
    if (canTriggerHeal && persona.canHealHp > 0) {
      return {
        text: `Meong~ ♥ *dielus makin manja* (+${persona.canHealHp} HP)`,
        tone: 'cat',
        healHp: persona.canHealHp,
        voiceClipId: 'cat_happy',
      };
    }
    return {
      text: CAT_TALK_LINES[safeCount % CAT_TALK_LINES.length],
      tone: 'cat',
      healHp: 0,
      voiceClipId: 'cat_calm',
    };
  }

  if (persona.role === 'WARUNG_CASHIER' && canTriggerHeal && persona.canHealHp > 0) {
    return {
      text: `Ini teh tawar sama gorengan hangatnya ya, silakan dinikmati biar lebih segar. (+${persona.canHealHp} HP)`,
      tone: 'warm',
      healHp: persona.canHealHp,
      voiceClipId: 'cashier_heal',
    };
  }

  // Context-strict real-life reactions (never mis-match vehicle/foot!)
  if (ctx.playerHealth < 50 && safeCount % 2 === 0) {
    if (persona.role === 'SATPAM') {
      return {
        text: 'Kamu kenapa? Kelihatan lemas, sebaiknya istirahat dulu di pinggir.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_lowhp',
      };
    }
    return {
      text: isFemale
        ? 'Eh, kamu gak apa-apa kan? Kelihatan kurang enak badan, duduk dulu aja.'
        : 'Eh, kamu gak apa-apa? Kelihatan pucet banget, istirahat dulu aja.',
      tone: 'warm',
      healHp: 0,
      voiceClipId: `ctx_lowhp_${genderTag}`,
    };
  }

  if (ctx.playerDrivingCar && safeCount % 2 === 0) {
    if (persona.role === 'SATPAM') {
      return {
        text: 'Hati-hati bawa mobilnya di area parkir ya, utamakan pejalan kaki.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_car',
      };
    }
    return {
      text: isFemale
        ? 'Pelan-pelan ya mobilnya, banyak orang jalan kaki.'
        : 'Hati-hati bawa mobilnya, trotoar di sini sempit soalnya.',
      tone: 'info',
      healHp: 0,
      voiceClipId: `ctx_car_${genderTag}`,
    };
  }

  if (ctx.playerRidingBike && !ctx.playerDrivingCar && safeCount % 2 === 0) {
    if (persona.role === 'SATPAM') {
      return {
        text: 'Pelan-pelan bawa motornya di sini ya, banyak pejalan kaki.',
        tone: 'warn',
        healHp: 0,
        voiceClipId: 'satpam_bike',
      };
    }
    return {
      text: isFemale
        ? 'Pelan-pelan ya bawa motornya, banyak yang nyebrang di sini.'
        : 'Hati-hati bawa motornya ya, jalanan di sini agak rame.',
      tone: 'info',
      healHp: 0,
      voiceClipId: `ctx_bike_${genderTag}`,
    };
  }

  if (persona.role === 'SATPAM') {
    const idx = safeCount % SATPAM_TALK_LINES.length;
    return {
      text: SATPAM_TALK_LINES[idx],
      tone: 'info',
      healHp: 0,
      voiceClipId: `satpam_talk_${idx}`,
    };
  }

  if (persona.role === 'WARUNG_CASHIER') {
    const idx = safeCount % CASHIER_TALK_LINES.length;
    return {
      text: CASHIER_TALK_LINES[idx],
      tone: 'warm',
      healHp: 0,
      voiceClipId: `cashier_talk_${idx}`,
    };
  }

  const pool = isFemale ? STRANGER_TALK_F : STRANGER_TALK_M;
  const idx = seed % pool.length;
  return {
    text: pool[idx],
    tone: 'info',
    healHp: 0,
    voiceClipId: `talk_stranger_${genderTag}_${idx}`,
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
    if (Math.abs(npc.y - (playerPos.y - PLAYER_EYE_HEIGHT)) > 1.7) continue;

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
