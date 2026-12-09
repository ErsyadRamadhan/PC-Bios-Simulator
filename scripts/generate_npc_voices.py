"""Generate realistic Indonesian neural human voice clips for UNIKOM & Jl. Dipati Ukur NPCs.

Uses Microsoft Edge Neural TTS (`id-ID-ArdiNeural` and `id-ID-GadisNeural`) with 7 distinct
natural vocal profiles so Bandung pedestrians, students, Pak Satpam, and Warung SPG cashier
sound like genuine real-life humans (polite/neutral strangers, overheard phone calls & everyday
thoughts, context-strict foot vs vehicle bumps, zero overly-familiar "sok asik" tone).
"""

from __future__ import annotations

import asyncio
import sys
import time
from pathlib import Path
import edge_tts

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "audio" / "npc"

PROFILES: dict[str, tuple[str, str, str]] = {
    "satpam": ("id-ID-ArdiNeural", "-9Hz", "-4%"),
    "male_a": ("id-ID-ArdiNeural", "+1Hz", "+3%"),
    "male_b": ("id-ID-ArdiNeural", "+6Hz", "+6%"),
    "male_c": ("id-ID-ArdiNeural", "-3Hz", "-2%"),
    "female_a": ("id-ID-GadisNeural", "-1Hz", "+2%"),
    "female_b": ("id-ID-GadisNeural", "+5Hz", "+6%"),
    "female_c": ("id-ID-GadisNeural", "-5Hz", "-2%"),
}

CLIPS: list[tuple[str, str, str]] = [
    # --- Satpam UNIKOM (professional, calm, firm security officer) ---
    ("satpam_talk_0", "satpam", "Selamat siang. Ada keperluan apa di area kampus?"),
    ("satpam_talk_1", "satpam", "Tolong parkir kendaraannya sesuai garis ya, jangan menghalangi akses keluar."),
    ("satpam_talk_2", "satpam", "Kalau mau menyeberang di Jalan Dipati Ukur, hati-hati kendaraan dari arah Dago."),
    ("satpam_talk_3", "satpam", "Ruang lab komputer ada di dalam gedung sebelah sana, silakan lapor kalau butuh arahan."),
    ("satpam_greet_0", "satpam", "Selamat siang, silakan."),
    ("satpam_greet_1", "satpam", "Hati-hati di jalan ya."),
    ("satpam_horn", "satpam", "Heh! Jangan klakson keras-keras di area kampus."),
    ("satpam_wave", "satpam", "Ya, selamat siang. Ada yang perlu dibantu?"),
    ("satpam_dance", "satpam", "Tolong jangan mengganggu ketertiban di area umum ya."),
    ("satpam_help", "satpam", "Ya, ada keperluan apa? Ruang lab ada di sebelah situ."),
    ("satpam_lowhp", "satpam", "Kamu kenapa? Kelihatan lemas, sebaiknya istirahat dulu di pinggir."),
    ("satpam_bike", "satpam", "Pelan-pelan bawa motornya di sini ya, banyak pejalan kaki."),
    ("satpam_car", "satpam", "Hati-hati bawa mobilnya di area parkir ya, utamakan pejalan kaki."),
    ("satpam_bump_foot_0", "satpam", "Eh, pelan-pelan jalannya, lihat depan."),
    ("satpam_bump_foot_1", "satpam", "Hati-hati ya, jangan buru-buru nabrak orang."),
    ("satpam_bump_hard", "satpam", "Heh! Jangan lari-lari nabrak orang di area kampus!"),
    ("satpam_bump_veh", "satpam", "Heh! Pelan-pelan bawa kendaraan di sini, utamakan pejalan kaki!"),
    ("satpam_witness", "satpam", "Heh! Berhenti! Jangan bikin keributan di area kampus!"),
    ("satpam_counter", "satpam", "Berani mukul petugas keamanan? Mundur sekarang!"),

    # --- Warung Nasi SPG Cashier (natural polite Bandung warung seller) ---
    ("cashier_talk_0", "female_a", "Mangga, mau pesan apa? Ada ayam goreng, nasi hangat, sama teh tawar."),
    ("cashier_talk_1", "female_a", "Silakan dilihat dulu menunya, boleh duduk dulu kalau mau makan di sini."),
    ("cashier_talk_2", "female_a", "Sambel hijaunya baru dibuat, kalau mau tambah tinggal bilang aja ya."),
    ("cashier_heal", "female_a", "Ini teh tawar sama gorengan hangatnya ya, silakan dinikmati biar lebih segar."),
    ("cashier_greet", "female_a", "Mangga, silakan mampir."),

    # --- Foot Bump: Light (walking shoulder bump on foot — ZERO mention of horn/vehicle) ---
    ("bump_foot_light_m_0", "male_a", "Eh, maaf ya, permisi."),
    ("bump_foot_light_m_1", "male_b", "Permisi, hati-hati dong."),
    ("bump_foot_light_m_2", "male_c", "Waduh, sori, gak lihat tadi."),
    ("bump_foot_light_m_3", "male_a", "Eh, nyenggol nih. Pelan-pelan ya."),
    ("bump_foot_light_f_0", "female_a", "Eh, maaf ya, gak sengaja."),
    ("bump_foot_light_f_1", "female_b", "Aduh, pelan-pelan dong."),
    ("bump_foot_light_f_2", "female_c", "Permisi, agak minggir dikit ya."),
    ("bump_foot_light_f_3", "female_a", "Eh, kaget, sori ya."),

    # --- Foot Bump: Hard (sprinting/running into stranger on foot — ZERO mention of horn/vehicle) ---
    ("bump_foot_hard_m_0", "male_b", "Woy, lihat jalan dong kalau lari!"),
    ("bump_foot_hard_m_1", "male_c", "Aduh! Main tabrak aja sih, santai dikit lah!"),
    ("bump_foot_hard_m_2", "male_a", "Ck, buru-buru amat sih, nabrak kan!"),
    ("bump_foot_hard_m_3", "male_b", "Eh! Mata dipakai dong, trotoar masih lebar!"),
    ("bump_foot_hard_f_0", "female_b", "Aduh! Lihat-lihat dong kalau lari!"),
    ("bump_foot_hard_f_1", "female_a", "Ih, main nabrak aja sih! Pelan-pelan kenapa!"),
    ("bump_foot_hard_f_2", "female_c", "Eh, hati-hati dong, sakit tau!"),
    ("bump_foot_hard_f_3", "female_b", "Ya ampun, nabrak orang kok gak bilang maaf sih!"),

    # --- Vehicle Low-Speed Bump (ONLY when player is driving a car or riding a motorcycle) ---
    ("bump_veh_m_0", "male_b", "Woy! Hati-hati bawa kendaraan, ada orang jalan!"),
    ("bump_veh_m_1", "male_c", "Eh! Rem dong, hampir ketabrak nih!"),
    ("bump_veh_m_2", "male_a", "Awas dong! Jalanan sempit malah mepet-mepet!"),
    ("bump_veh_f_0", "female_b", "Eh! Hati-hati dong, hampir kena saya!"),
    ("bump_veh_f_1", "female_a", "Aduh, pelan-pelan bawa kendaraannya, orang lagi jalan!"),
    ("bump_veh_f_2", "female_c", "Waduh, kaget! Lihat pejalan kaki dong!"),

    # --- Real Horn Reactions (ONLY when player presses horn key inside vehicle) ---
    ("horn_m_0", "male_b", "Aduh kaget! Jangan klakson deket-deket dong!"),
    ("horn_m_1", "male_c", "Iya, sabar, lagi minggir nih."),
    ("horn_m_2", "male_a", "Ck, berisik banget sih klaksonnya."),
    ("horn_f_0", "female_b", "Ih kaget! Pelan-pelan dong klaksonnya."),
    ("horn_f_1", "female_a", "Iya iya, sebentar, saya minggir dulu."),
    ("horn_f_2", "female_c", "Aduh, bikin jantungan aja klaksonnya."),

    # --- Overheard Real-Life Pedestrian Ambient Chatter (phone calls & everyday thoughts, NOT sok asik) ---
    ("amb_m_0", "male_a", "Halo? Iya, aku udah di Dipati Ukur nih, bentar lagi nyampe."),
    ("amb_m_1", "male_b", "Iya, tunggu aja di depan Indomaret ya, agak macet soalnya."),
    ("amb_m_2", "male_c", "Duh, laper banget lagi... makan siang di mana ya enaknya."),
    ("amb_m_3", "male_a", "Bentar ya, aku masih jalan kaki, suaranya agak putus-putus."),
    ("amb_m_4", "male_b", "Gila, Jalan Dipati Ukur jam segini rame banget."),
    ("amb_m_5", "male_c", "Aduh, tugas minggu ini belum beres lagi, mesti lembur nih."),
    ("amb_m_6", "male_a", "Halo? Jadi gak nanti sore? Kabarin lewat chat aja ya."),
    ("amb_m_7", "male_c", "Lumayan adem sih Bandung hari ini, enak buat jalan kaki."),

    ("amb_f_0", "female_a", "Halo? Iya, aku udah deket kampus kok, paling lima menit lagi."),
    ("amb_f_1", "female_b", "Nanti ketemu di depan minimarket aja ya, biar gampang."),
    ("amb_f_2", "female_c", "Duh, lupa bawa payung lagi, semoga gak hujan sore ini."),
    ("amb_f_3", "female_a", "Iya Ma, nanti pulangnya agak sorean, masih ada urusan bentar."),
    ("amb_f_4", "female_b", "Eh, tadi kelasnya jadi pindah ruangan gak ya? Coba cek grup dulu deh."),
    ("amb_f_5", "female_c", "Panas banget ya siang ini, pengen beli es kopi dulu deh."),
    ("amb_f_6", "female_a", "Bentar ya, aku lagi nyebrang dulu, nanti aku telepon lagi."),
    ("amb_f_7", "female_b", "Angkot Dago dari tadi penuh terus, jalan kaki aja deh sekalian."),

    # --- Neutral Polite Bandung Pass-by (brief stranger courtesy) ---
    ("pass_m_0", "male_a", "Permisi, numpang lewat."),
    ("pass_m_1", "male_c", "Punten ya, permisi."),
    ("pass_m_2", "male_b", "Mari, duluan ya."),
    ("pass_f_0", "female_a", "Permisi ya, numpang lewat."),
    ("pass_f_1", "female_c", "Punten, permisi ya."),
    ("pass_f_2", "female_b", "Mari ya, permisi."),

    # --- Direct Stranger Talk (Press E — polite/brief/guarded, we DO NOT know each other) ---
    ("talk_stranger_m_0", "male_a", "Ya? Ada perlu apa ya?"),
    ("talk_stranger_m_1", "male_b", "Maaf, saya lagi buru-buru nih."),
    ("talk_stranger_m_2", "male_c", "Kenapa ya? Oh, kalau cari gedung kampus lurus aja ke sana."),
    ("talk_stranger_m_3", "male_a", "Maaf, kita kenal ya? Saya mau lanjut jalan dulu."),
    ("talk_stranger_m_4", "male_b", "Iya, kenapa? Lagi cari tempat makan? Di ujung sana ada warmindo sama warung nasi."),
    ("talk_stranger_m_5", "male_c", "Sori, saya lagi nunggu temen soalnya."),
    ("talk_stranger_m_6", "male_a", "Ada yang bisa dibantu? Tapi bentar aja ya, mau masuk kelas."),
    ("talk_stranger_m_7", "male_c", "Oh, permisi ya, lagi bales pesan bentar."),

    ("talk_stranger_f_0", "female_a", "Iya? Ada yang bisa dibantu?"),
    ("talk_stranger_f_1", "female_b", "Maaf ya, saya lagi buru-buru nih."),
    ("talk_stranger_f_2", "female_c", "Eh, kenapa ya? Kalau cari minimarket ada di sebelah sana."),
    ("talk_stranger_f_3", "female_a", "Maaf, kayaknya kita gak kenal ya. Permisi dulu."),
    ("talk_stranger_f_4", "female_b", "Sori ya, lagi nunggu temen di sini."),
    ("talk_stranger_f_5", "female_c", "Ada perlu apa? Kalau mau ke gedung utama tinggal ikutin trotoar ini aja."),
    ("talk_stranger_f_6", "female_a", "Maaf, lagi sibuk bentar ya."),
    ("talk_stranger_f_7", "female_c", "Oh iya, kenapa? Hati-hati ya kalau mau nyebrang, jalanannya lumayan padat."),

    # --- Realistic Stranger Emote & Context Reactions ---
    ("wave_m", "male_a", "Eh? Manggil saya? Oh, permisi."),
    ("wave_f", "female_a", "Eh, maaf, kayaknya salah orang deh."),
    ("dance_m", "male_b", "Lah, ngapain sih orang joget di pinggir jalan..."),
    ("dance_f", "female_b", "Aneh-aneh aja deh, lagi bikin konten kali ya..."),
    ("help_m", "male_c", "Kenapa? Mau nanya arah jalan?"),
    ("help_f", "female_a", "Iya, ada yang mau ditanyain?"),
    ("sit_m", "male_c", "Lumayan teduh sih duduk di sini."),
    ("sit_f", "female_c", "Enak juga ya, agak adem di pinggir sini."),
    ("ctx_lowhp_m", "male_a", "Eh, kamu gak apa-apa? Kelihatan pucet banget, istirahat dulu aja."),
    ("ctx_lowhp_f", "female_a", "Eh, kamu gak apa-apa kan? Kelihatan kurang enak badan, duduk dulu aja."),
    ("ctx_bike_m", "male_c", "Hati-hati bawa motornya ya, jalanan di sini agak rame."),
    ("ctx_bike_f", "female_c", "Pelan-pelan ya bawa motornya, banyak yang nyebrang di sini."),
    ("ctx_car_m", "male_c", "Hati-hati bawa mobilnya, trotoar di sini sempit soalnya."),
    ("ctx_car_f", "female_c", "Pelan-pelan ya mobilnya, banyak orang jalan kaki."),

    # --- Combat / Vehicle Hit Reactions ---
    ("flee_m", "male_b", "Aduh! Gila nih orang! Tolong!"),
    ("flee_f", "female_b", "Aduh! Tolong, ada orang ngamuk!"),
    ("ko_m", "male_a", "Aduh, sakit banget badan saya."),
    ("ko_f", "female_a", "Aduh, sakit banget, tolong dong."),
    ("bike_hit_m", "male_b", "Woy! Lihat jalan dong! Aduh sakit banget!"),
    ("bike_hit_f", "female_b", "Aduh! Lihat orang jalan dong! Sakit banget!"),
]


async def synth_one(
    sem: asyncio.Semaphore,
    clip_id: str,
    profile: str,
    text: str,
    force: bool,
    stale_before_ts: float | None = None,
) -> None:
    voice, pitch, rate = PROFILES[profile]
    out_path = OUT_DIR / f"{clip_id}.mp3"
    if out_path.exists() and out_path.stat().st_size > 1200:
        if not force and (stale_before_ts is None or out_path.stat().st_mtime >= stale_before_ts):
            return
    async with sem:
        last_err: Exception | None = None
        for attempt in range(6):
            try:
                comm = edge_tts.Communicate(text=text, voice=voice, pitch=pitch, rate=rate)
                await asyncio.wait_for(comm.save(str(out_path)), timeout=10.0)
                if out_path.exists() and out_path.stat().st_size > 1200:
                    return
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                await asyncio.sleep(0.6 * (attempt + 1))
        raise RuntimeError(f"Failed generating {clip_id}: {last_err}")


async def main() -> None:
    force = "--force" in sys.argv
    stale_before_ts = time.time() - 3600.0 if "--refresh-stale" in sys.argv else None
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(4)
    for pass_idx in range(3):
        results = await asyncio.gather(
            *(
                synth_one(sem, cid, prof, txt, force and pass_idx == 0, stale_before_ts)
                for cid, prof, txt in CLIPS
            ),
            return_exceptions=True,
        )
        errs = [r for r in results if isinstance(r, Exception)]
        if not errs:
            break
        if pass_idx == 2:
            raise errs[0]
        await asyncio.sleep(1.5)
    total = sum(1 for cid, _, _ in CLIPS if (OUT_DIR / f"{cid}.mp3").exists())
    total_kb = sum((OUT_DIR / f"{cid}.mp3").stat().st_size for cid, _, _ in CLIPS) / 1024.0
    print(f"Generated {total}/{len(CLIPS)} realistic NPC voice clips ({total_kb:.1f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
