import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Laptop,
  Lightbulb,
  Megaphone,
  Projector,
  Send,
  Snowflake,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { generateRandomPartitionQuestion } from '../../engine/partitionChallenge';
import { MIDASFORCE_CAPACITY_MB } from '../../engine/diskEngine';
import { multiplayerService } from '../../multiplayer/multiplayerService';
import { useMultiplayerStore } from '../../multiplayer/useMultiplayerStore';
import {
  WORKSTATION_IDS,
  getWorkstationStateLabel,
  getWorkstationStore,
  useLabStore,
} from '../../store';
import { Button, Kbd, StatusBadge } from '../ui';

function broadcastEnvSnapshot(): void {
  const s = useLabStore.getState();
  multiplayerService.broadcastRoomEnvironment({
    mainPowerOn: s.mainPowerOn,
    ceilingLightsOn: s.ceilingLightsOn,
    acPoweredOn: s.acPoweredOn,
    acTemperature: s.acTemperature,
    acSwingOn: s.acSwingOn,
    glassDoorOpen: s.glassDoorOpen,
    glassDoorLocked: s.glassDoorLocked,
    serverRackDoorOpen: s.serverRackDoorOpen,
    labNetworkOnline: s.labNetworkOnline,
    cabinetDoorOpen: s.cabinetDoorOpen,
    cabinetItemsTaken: { ...s.cabinetItemsTaken },
  });
}

export function LecturerSeatBar() {
  const interactionMode = useLabStore((s) => s.interactionMode);
  const hoveredTarget = useLabStore((s) => s.hoveredTarget);
  const lecturerModal = useLabStore((s) => s.lecturerModal);
  const leaveLecturerSeat = useLabStore((s) => s.leaveLecturerSeat);
  const setLecturerModal = useLabStore((s) => s.setLecturerModal);

  if (interactionMode !== 'LECTURER_SEAT' || lecturerModal !== null) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 app-ui"
      data-testid="lecturer-seat-bar"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-[3px] bg-white/95 border border-[#8EB6E8] px-2.5 py-1.5 shadow-[var(--shadow-md)]">
          <Button
            variant="secondary"
            size="sm"
            onClick={leaveLecturerSeat}
            data-testid="leave-lecturer-seat-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#0046A8]" aria-hidden="true" />
            <span>Berdiri dari Kursi</span>
            <Kbd>ESC</Kbd>
          </Button>
          <span className="h-4 w-px bg-[#C5D9F2]" aria-hidden="true" />
          <span className="app-display text-[12px] font-bold px-2 py-0.5 rounded-[2px] bg-[#0046A8] text-white">
            MEJA DOSEN
          </span>
          <span className="app-mono text-[11px] text-[#334E73] hidden sm:inline">
            Klik Laptop atau Buku Absen di meja
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-[3px] bg-white/95 border border-[#8EB6E8] p-1 shadow-[var(--shadow-md)]">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              soundEngine.playKeyPress();
              setLecturerModal('LAPTOP');
            }}
            data-testid="open-lecturer-laptop-btn"
          >
            <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Laptop Dosen</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              soundEngine.playKeyPress();
              setLecturerModal('ATTENDANCE');
            }}
            data-testid="open-attendance-book-btn"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0046A8]" aria-hidden="true" />
            <span>Buku Absen</span>
          </Button>
        </div>
      </div>

      {hoveredTarget && (
        <div className="flex justify-center">
          <div className="px-3 py-1 rounded-[2px] bg-white/95 border border-[#0046A8] text-[11.5px] font-semibold text-[#0B1D3A] app-mono shadow-[var(--shadow-md)]">
            {hoveredTarget.actionHint}
          </div>
        </div>
      )}
    </div>
  );
}

export function AttendanceBookModal() {
  const lecturerModal = useLabStore((s) => s.lecturerModal);
  const partitionCompletedByPc = useLabStore((s) => s.partitionCompletedByPc);
  const setLecturerModal = useLabStore((s) => s.setLecturerModal);
  const requestApproachWorkstation = useLabStore((s) => s.requestApproachWorkstation);

  const players = useMultiplayerStore((s) => s.players);
  const myUsername = useMultiplayerStore((s) => s.username);

  if (lecturerModal !== 'ATTENDANCE') return null;

  const onlinePlayers = players.filter((p) => p.connection_status === 'online');

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0A1628]/78 flex items-center justify-center p-4 app-ui backdrop-fade-enter"
      data-testid="attendance-book-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attendance-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setLecturerModal(null);
      }}
    >
      <div className="w-full max-w-3xl max-h-[88dvh] rounded-[4px] bg-white border border-[#8EB6E8] shadow-[var(--shadow-lg)] modal-panel-enter flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0046A8] text-white border-b border-[#0B66E4] shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#DBEAFE]" aria-hidden="true" />
            <div>
              <h2 id="attendance-modal-title" className="app-display text-[15px] font-bold text-white">
                Buku Absen &amp; Monitor Praktikum Lab UNIKOM
              </h2>
              <p className="text-[11px] text-[#DBEAFE]">
                Daftar hadir praktikan online serta status 16 meja PC (PC-01 s/d PC-16)
              </p>
            </div>
          </div>
          <Button
            variant="icon"
            size="sm"
            onClick={() => setLecturerModal(null)}
            aria-label="Tutup buku absen"
            className="text-white hover:bg-white/15 hover:text-white border-transparent hover:border-white/30"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 overflow-y-auto app-scroll space-y-4 bg-[#F4F8FF]">
          <div className="rounded-[3px] bg-white border border-[#C5D9F2] p-3 space-y-2">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#0046A8]">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                Daftar Hadir Praktikan Online ({onlinePlayers.length || (myUsername ? 1 : 0)})
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {onlinePlayers.length === 0 ? (
                <span className="px-2.5 py-1 rounded-[2px] bg-[#EAF2FF] border border-[#C5D9F2] app-mono text-[11px] text-[#0046A8]">
                  {myUsername || 'Dosen / Lokal'} (Hadir)
                </span>
              ) : (
                onlinePlayers.map((p) => (
                  <span
                    key={p.player_id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#EAF2FF] border border-[#C5D9F2] app-mono text-[11px] text-[#0B1D3A]"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: p.avatar_color }}
                    />
                    <span className="font-semibold">{p.username}</span>
                    <span className="text-[#0046A8]">
                      ({p.seated_pc_id ?? p.animation_state})
                    </span>
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="rounded-[3px] bg-white border border-[#C5D9F2] overflow-hidden">
            <table className="w-full text-left border-collapse text-[11.5px]">
              <thead className="bg-[#0A1D3D] text-white app-mono text-[10.5px]">
                <tr>
                  <th className="py-2 px-3">PC</th>
                  <th className="py-2 px-3">Operator</th>
                  <th className="py-2 px-3">Status OS / BIOS</th>
                  <th className="py-2 px-3">Tugas Partisi</th>
                  <th className="py-2 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECF9]">
                {WORKSTATION_IDS.map((pcId) => {
                  const snap = getWorkstationStore(pcId).getState();
                  const statusLabel = getWorkstationStateLabel(snap.state, snap.installer);
                  const occupant = onlinePlayers.find((p) => p.seated_pc_id === pcId);
                  const completed = Boolean(partitionCompletedByPc[pcId]);
                  return (
                    <tr key={pcId} className="hover:bg-[#F4F8FF]">
                      <td className="py-1.5 px-3 app-display font-bold text-[#0046A8]">{pcId}</td>
                      <td className="py-1.5 px-3 app-mono text-[#0B1D3A]">
                        {occupant ? occupant.username : <span className="text-[#526C91]">Kosong</span>}
                      </td>
                      <td className="py-1.5 px-3">
                        <StatusBadge tone={snap.state === 'OFF' ? 'neutral' : 'info'}>
                          {statusLabel}
                        </StatusBadge>
                      </td>
                      <td className="py-1.5 px-3">
                        {completed ? (
                          <span className="inline-flex items-center gap-1 text-[#047857] font-semibold app-mono">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Selesai
                          </span>
                        ) : (
                          <span className="text-[#526C91] app-mono">Belum selesai</span>
                        )}
                      </td>
                      <td className="py-1.5 px-3 text-right">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => requestApproachWorkstation(pcId)}
                        >
                          Hampiri
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LecturerLaptopModal() {
  const lecturerModal = useLabStore((s) => s.lecturerModal);
  const mainPowerOn = useLabStore((s) => s.mainPowerOn);
  const ceilingLightsOn = useLabStore((s) => s.ceilingLightsOn);
  const acPoweredOn = useLabStore((s) => s.acPoweredOn);
  const acTemperature = useLabStore((s) => s.acTemperature);
  const projectorPoweredOn = useLabStore((s) => s.projectorPoweredOn);
  const sharedPartitionChallenge = useLabStore((s) => s.sharedPartitionChallenge);

  const setLecturerModal = useLabStore((s) => s.setLecturerModal);
  const setCeilingLightsOn = useLabStore((s) => s.setCeilingLightsOn);
  const setAcModalOpen = useLabStore((s) => s.setAcModalOpen);
  const setProjectorModalOpen = useLabStore((s) => s.setProjectorModalOpen);
  const setActiveAnnouncement = useLabStore((s) => s.setActiveAnnouncement);
  const setSharedPartitionChallenge = useLabStore((s) => s.setSharedPartitionChallenge);

  const username = useMultiplayerStore((s) => s.username);
  const [announcementDraft, setAnnouncementDraft] = useState('');

  if (lecturerModal !== 'LAPTOP') return null;

  const handleSendAnnouncement = (e: FormEvent) => {
    e.preventDefault();
    const text = announcementDraft.trim();
    if (!text) return;
    const ann = {
      id: `ann-${Date.now().toString(36)}`,
      text,
      sender: username || 'Dosen Lab',
      sentAt: Date.now(),
    };
    soundEngine.playAnnouncementChime();
    setActiveAnnouncement(ann);
    multiplayerService.broadcastClassAnnouncement(ann);
    setAnnouncementDraft('');
  };

  const handleBroadcastPartitionTask = () => {
    soundEngine.playAnnouncementChime();
    const question = generateRandomPartitionQuestion(MIDASFORCE_CAPACITY_MB, Math.random);
    const challenge = {
      id: `chal-${Date.now().toString(36)}`,
      question,
      issuedBy: username || 'Dosen Lab',
      issuedAt: Date.now(),
    };
    setSharedPartitionChallenge(challenge);
    multiplayerService.broadcastPartitionChallenge(challenge);
    const ann = {
      id: `ann-task-${Date.now().toString(36)}`,
      text: `Soal Partisi Kelas Baru dimulai (${question.targets.map((t) => `${t.targetGB} GB`).join(' / ')})`,
      sender: username || 'Dosen Lab',
      sentAt: Date.now(),
    };
    setActiveAnnouncement(ann);
    multiplayerService.broadcastClassAnnouncement(ann);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0A1628]/78 flex items-center justify-center p-4 app-ui backdrop-fade-enter"
      data-testid="lecturer-laptop-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lecturer-laptop-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setLecturerModal(null);
      }}
    >
      <div className="w-full max-w-[520px] rounded-[4px] bg-white border border-[#8EB6E8] text-[#0B1D3A] shadow-[var(--shadow-lg)] modal-panel-enter overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0046A8] text-white border-b border-[#0B66E4]">
          <div className="flex items-center gap-2.5">
            <Laptop className="w-4 h-4 text-[#DBEAFE]" aria-hidden="true" />
            <h2 id="lecturer-laptop-title" className="app-display text-[15px] font-bold text-white">
              Laptop Dosen · Kontrol Kelas
            </h2>
          </div>
          <Button
            variant="icon"
            size="sm"
            onClick={() => setLecturerModal(null)}
            aria-label="Tutup laptop dosen"
            className="text-white hover:bg-white/15 hover:text-white border-transparent hover:border-white/30"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-5 space-y-4">
          {!mainPowerOn && (
            <div className="rounded-[2px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-[11.5px] font-medium text-[#B91C1C]">
              Listrik Lab sedang padam (MCB OFF). Kontrol fasilitas menunggu daya utama kembali menyala.
            </div>
          )}

          {/* Quick Room Facility Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Button
              variant={ceilingLightsOn ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                const next = !ceilingLightsOn;
                soundEngine.playLightSwitchClick(next);
                setCeilingLightsOn(next);
                multiplayerService.broadcastRoomLights(next);
                broadcastEnvSnapshot();
              }}
              data-testid="lecturer-toggle-lights-btn"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Lampu: {ceilingLightsOn ? 'ON' : 'OFF'}</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLecturerModal(null);
                setAcModalOpen(true);
              }}
              data-testid="lecturer-open-ac-btn"
            >
              <Snowflake className="w-3.5 h-3.5 text-[#0046A8]" />
              <span>AC: {acPoweredOn ? `${acTemperature}°C` : 'OFF'}</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLecturerModal(null);
                setProjectorModalOpen(true);
              }}
              data-testid="lecturer-open-projector-btn"
            >
              <Projector className="w-3.5 h-3.5 text-[#0046A8]" />
              <span>Proyektor: {projectorPoweredOn ? 'ON' : 'OFF'}</span>
            </Button>
          </div>

          {/* Broadcast Live Class Announcement */}
          <form onSubmit={handleSendAnnouncement} className="space-y-2 border-t border-[#D6E4F7] pt-3.5">
            <label
              htmlFor="lecturer-announcement-input"
              className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0B1D3A]"
            >
              <Megaphone className="w-4 h-4 text-[#0046A8]" />
              <span>Kirim Pengumuman ke Semua Pemain</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="lecturer-announcement-input"
                type="text"
                maxLength={120}
                value={announcementDraft}
                onChange={(e) => setAnnouncementDraft(e.target.value)}
                placeholder="Contoh: Silakan partisi 3 drive lalu install Windows 10..."
                data-testid="lecturer-announcement-input"
                className="flex-1 rounded-[2px] border border-[#9BBCE8] bg-[#F4F8FF] px-3 py-1.5 text-[12px] text-[#0B1D3A] focus:bg-white focus:border-[#0046A8] focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                data-testid="lecturer-send-announcement-btn"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim</span>
              </Button>
            </div>
          </form>

          {/* Class-Wide Partition Practical Challenge */}
          <div className="rounded-[3px] border border-[#C5D9F2] bg-[#F4F8FF] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#0046A8]">
                <ClipboardCheck className="w-4 h-4" />
                <span>Tantangan Praktikum Partisi (1 Kelas)</span>
              </div>
              {sharedPartitionChallenge && (
                <StatusBadge tone="info">Aktif</StatusBadge>
              )}
            </div>
            <p className="text-[11.5px] text-[#334E73] leading-relaxed">
              Kirim 1 soal pembagian 3 partisi (toleransi +/-5 GB) secara serentak ke popup seluruh
              workstation mahasiswa.
            </p>
            {sharedPartitionChallenge && (
              <div className="rounded-[2px] bg-white border border-[#BDD3F0] px-2.5 py-1.5 app-mono text-[11px] text-[#0B1D3A]">
                Target aktif:{' '}
                {sharedPartitionChallenge.question.targets
                  .map((t) => `${t.label}: ${t.targetGB} GB`)
                  .join(' · ')}
              </div>
            )}
            <Button
              variant="primary"
              size="md"
              onClick={handleBroadcastPartitionTask}
              data-testid="lecturer-broadcast-challenge-btn"
              className="w-full"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Mulai Soal Praktikum ke Semua PC</span>
            </Button>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#F4F8FF] border-t border-[#D6E4F7] flex items-center justify-between text-[11px] text-[#526C91]">
          <span>Kontrol dosen tersinkronisasi real-time ke seluruh ruangan</span>
          <span className="inline-flex items-center gap-1">
            <Kbd>ESC</Kbd> Tutup
          </span>
        </div>
      </div>
    </div>
  );
}
