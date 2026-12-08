"""Generate realistic Indonesian neural human voice clips for UNIKOM & Jl. Dipati Ukur NPCs.

Uses Microsoft Edge Neural TTS (`id-ID-ArdiNeural` and `id-ID-GadisNeural`) with 5 distinct
vocal profiles so students, Pak Satpam, Warung SPG cashier, and Bandung pedestrians sound
natural, expressive, and conversational without any floating text overlay.
"""

from __future__ import annotations

import asyncio
from pathlib import Path
import edge_tts

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "audio" / "npc"

PROFILES: dict[str, tuple[str, str, str]] = {
    "satpam": ("id-ID-ArdiNeural", "-8Hz", "-4%"),
    "male_a": ("id-ID-ArdiNeural", "+2Hz", "+4%"),
    "male_b": ("id-ID-ArdiNeural", "+7Hz", "+8%"),
    "female_a": ("id-ID-GadisNeural", "+0Hz", "+2%"),
    "female_b": ("id-ID-GadisNeural", "+6Hz", "+7%"),
}

CLIPS: list[tuple[str, str, str]] = [
    # Satpam UNIKOM (Pak Dadang)
    ("satpam_talk_0", "satpam", "Pagi! Parkir motor yang rapi ya, jangan nutupin jalur keluar Lab."),
    ("satpam_talk_1", "satpam", "Kalau mau ke Warmindo Betuah, lurus aja ke arah utara Jalan Dipati Ukur."),
    ("satpam_talk_2", "satpam", "Hati-hati nyebrang depan Smart Building, angkot Dago suka kenceng."),
    ("satpam_talk_3", "satpam", "Praktikum BIOS lancar? Jangan lupa absen di meja dosen ya!"),
    ("satpam_greet_0", "satpam", "Halo! Selamat datang di area Lab UNIKOM."),
    ("satpam_greet_1", "satpam", "Hati-hati di jalan ya!"),
    ("satpam_horn", "satpam", "Heh! Jangan klakson keras-keras di depan Pos Satpam!"),
    ("satpam_wave", "satpam", "Siap! Halo juga, semangat praktikumnya!"),
    ("satpam_dance", "satpam", "Waduh, asik bener jogetnya, kayak di Club Betuah aja!"),
    ("satpam_help", "satpam", "Ada yang bisa dibantu? Lab BIOS ada di sebelah situ."),
    ("satpam_lowhp", "satpam", "Waduh, kamu kelihatan babak belur! Istirahat dulu atau makan di Betuah ya."),
    ("satpam_bike", "satpam", "Pelan-pelan naik motornya ya, banyak mahasiswa jalan kaki!"),
    ("satpam_witness", "satpam", "Woy! Jangan ribut di area kampus! Saya awasi ya!"),
    ("satpam_counter", "satpam", "Heh! Berani mukul Satpam UNIKOM? Mundur sana!"),

    # Warung Nasi SPG Cashier (Teh Sari)
    ("cashier_talk_0", "female_a", "Mangga Aa, Teteh, mau tambah sambel hejo atau teh tawar hangat?"),
    ("cashier_talk_1", "female_a", "Ayam goreng SPG baru mateng nih, cocok buat habis praktikum!"),
    ("cashier_talk_2", "female_a", "Kalau capek keliling kampus, mampir sini dulu ya, biar seger lagi."),
    ("cashier_heal", "female_a", "Mangga, ini teh tawar sama gorengan anget dulu, biar tenaganya balik lagi!"),
    ("cashier_greet", "female_a", "Mangga mampir, Aa, Teteh!"),

    # Male Mahasiswa & Pedestrians
    ("student_courtyard_m_0", "male_a", "Baru beres install Windows sepuluh di Lab BIOS? Tadi partisi gue sempet error, haha."),
    ("student_courtyard_m_1", "male_b", "Si Oyen betah banget tidur di bangku pohon situ, udah kayak pemilik kampus."),
    ("student_courtyard_m_2", "male_a", "Habis ini gas ke Warmindo Betuah yuk, pengen Indomie telor kornet!"),
    ("student_courtyard_m_3", "male_b", "Enak ya, adem banget halaman kampus hari ini, cocok buat nongkrong."),
    ("student_campus_m_0", "male_a", "Antrian kopi dingin Unikommart lumayan rame hari ini, tapi seger banget."),
    ("student_campus_m_1", "male_b", "Lift Smart Building jam segini rame banget, harus sabar nunggu."),
    ("student_campus_m_2", "male_a", "Katanya tugas jaringan minggu ini suruh setting router Cisco juga ya?"),
    ("student_campus_m_3", "male_b", "Abis ngopi di Tomoro Coffee nih, lanjut jajan ke Indomaret Dipati Ukur."),
    ("ped_m_0", "male_a", "Bandung hari ini adem banget ya, enak buat jalan kaki di Jalan Dipati Ukur."),
    ("ped_m_1", "male_b", "Permisi mas, rame banget ya mahasiswa UNIKOM jam segini."),
    ("ped_m_2", "male_a", "Hati-hati nyebrang ya, angkot hijau Dago lewat terus tiap menit di sini."),
    ("greet_m_0", "male_a", "Eh bro, udah kelar praktikum?"),
    ("greet_m_1", "male_b", "Semangat kuliahnya bro!"),
    ("greet_ped_m", "male_a", "Permisi, mari mas!"),
    ("ctx_lowhp_m", "male_a", "Eh bro, kamu kelihatan lemes! Makan dulu di Betuah biar seger lagi!"),
    ("ctx_usb_m", "male_b", "Bawa flashdisk Windows sepuluh tuh? Semangat praktikum BIOS di Lab!"),
    ("ctx_food_m", "male_a", "Wah, wangi banget makanannya! Baru beli dari Warmindo Betuah ya?"),
    ("ctx_bike_m", "male_b", "Keren motornya! Hati-hati ngebut di Jalan Dipati Ukur ya!"),
    ("wave_m", "male_a", "Halo bro! Apa kabar?"),
    ("dance_m", "male_b", "Wih, gokil jogetnya! Gas terus bro!"),
    ("help_m", "male_a", "Kenapa bro? Butuh bantuan praktikum?"),
    ("sit_m", "male_b", "Asik juga santai-santai di sini ya."),
    ("horn_m", "male_b", "Woy kaget! Santai dong klaksonnya!"),
    ("flee_m", "male_b", "Aduh! Apaan sih mukul-mukul?! Lapor Pak Satpam nih!"),
    ("ko_m", "male_a", "Aduh... pusing banget... ampun bro..."),
    ("bike_hit_m", "male_b", "Woy liat jalan! Aduh sakit banget!"),

    # Female Mahasiswa & Pedestrians
    ("student_courtyard_f_0", "female_b", "Baru beres praktikum di Lab BIOS ya? Tadi kelompok aku juga sempet ngulang partisi."),
    ("student_courtyard_f_1", "female_a", "Lucu banget si Oyen tidur di bangku pohon, udah kayak penjaga UNIKOM."),
    ("student_courtyard_f_2", "female_b", "Habis kuliah ini mau ke Warmindo Betuah atau nongkrong di Tomoro Coffee nih?"),
    ("student_courtyard_f_3", "female_a", "Adem banget ya angin Bandung hari ini, betah nongkrong di halaman kampus."),
    ("student_campus_f_0", "female_b", "Lagi nunggu temen fotokopi modul praktikum dulu nih."),
    ("student_campus_f_1", "female_a", "Anak-anak UTV lagi pada siap-siap liputan di dalam Gedung Miracle tuh."),
    ("student_campus_f_2", "female_b", "Kuliah di Smart Building pemandangannya keren banget ke arah Dago."),
    ("student_campus_f_3", "female_a", "Sambel Warung Nasi SPG emang gak pernah gagal, pedesnya nagih banget!"),
    ("ped_f_0", "female_a", "Bandung hari ini sejuk banget ya, nyaman buat jalan kaki di Dipati Ukur."),
    ("ped_f_1", "female_b", "Permisi, rame banget ya mahasiswa UNIKOM hari ini."),
    ("ped_f_2", "female_a", "Hati-hati di jalan ya, Jalan Dipati Ukur lagi padat merayap."),
    ("greet_f_0", "female_b", "Halo! Baru dari Lab ya?"),
    ("greet_f_1", "female_a", "Santai dulu di sini yuk!"),
    ("greet_ped_f", "female_a", "Permisi, mari ya!"),
    ("ctx_lowhp_f", "female_b", "Eh, kamu kelihatan capek banget! Istirahat dulu atau makan di Betuah ya."),
    ("ctx_usb_f", "female_a", "Bawa flashdisk Windows sepuluh nih? Semangat praktikum BIOS-nya ya!"),
    ("ctx_food_f", "female_b", "Wah, wangi banget makanannya! Baru beli dari Warmindo Betuah ya?"),
    ("ctx_bike_f", "female_a", "Keren motornya! Hati-hati ya kalau lewat Jalan Dipati Ukur."),
    ("wave_f", "female_b", "Halo! Apa kabar?"),
    ("dance_f", "female_b", "Wih, seru banget jogetnya! Keren!"),
    ("help_f", "female_a", "Kenapa? Ada yang bisa dibantu buat praktikum?"),
    ("sit_f", "female_a", "Enak juga ya duduk santai di sini."),
    ("horn_f", "female_b", "Ih kaget! Pelan-pelan dong klaksonnya!"),
    ("flee_f", "female_b", "Aduh! Tolong, ada yang ngamuk di kampus!"),
    ("ko_f", "female_a", "Aduh... pusing banget... tolong..."),
    ("bike_hit_f", "female_b", "Woy liat jalan dong! Aduh sakit banget!"),
]


async def synth_one(sem: asyncio.Semaphore, clip_id: str, profile: str, text: str) -> None:
    voice, pitch, rate = PROFILES[profile]
    out_path = OUT_DIR / f"{clip_id}.mp3"
    if out_path.exists() and out_path.stat().st_size > 2000:
        return
    async with sem:
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text=text, voice=voice, pitch=pitch, rate=rate)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 2000:
                    return
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                await asyncio.sleep(0.6 * (attempt + 1))
        raise RuntimeError(f"Failed generating {clip_id}: {last_err}")


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*(synth_one(sem, cid, prof, txt) for cid, prof, txt in CLIPS))
    total = sum(1 for cid, _, _ in CLIPS if (OUT_DIR / f"{cid}.mp3").exists())
    total_kb = sum((OUT_DIR / f"{cid}.mp3").stat().st_size for cid, _, _ in CLIPS) / 1024.0
    print(f"Generated {total}/{len(CLIPS)} NPC voice clips ({total_kb:.1f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
