import { Coffee, CupSoda, Droplets, Snowflake, X } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  BETUAH_FRIDGE_ITEMS,
  getBetuahMenuItem,
  useLabStore,
  type BetuahFoodItemId,
} from '../../store/useLabStore';
import { Button, Kbd } from '../ui';

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function BetuahFridgeModal() {
  const open = useLabStore((s) => s.betuahFridgeModalOpen);
  const heldFood = useLabStore((s) => s.heldBetuahFood);
  const setBetuahFridgeModalOpen = useLabStore((s) => s.setBetuahFridgeModalOpen);
  const takeFridgeDrink = useLabStore((s) => s.takeFridgeDrink);

  if (!open) return null;

  const heldSpec = getBetuahMenuItem(heldFood);

  const handleTake = (itemId: BetuahFoodItemId) => {
    soundEngine.playFridgeOpen();
    takeFridgeDrink(itemId);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0A1D3D]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 app-ui backdrop-fade-enter"
      data-testid="betuah-fridge-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="betuah-fridge-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setBetuahFridgeModalOpen(false);
        }
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] rounded-[4px] bg-white border border-[#8EB6E8] text-[#0B1D3A] shadow-[var(--shadow-lg)] overflow-hidden flex flex-col modal-panel-enter">
        <div className="bg-[#0046A8] px-4 py-3 text-white border-b-2 border-[#38BDF8] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Snowflake className="w-5 h-5 text-[#BAE6FD] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="betuah-fridge-title"
                className="app-display text-[15px] sm:text-[16px] font-bold leading-tight truncate"
              >
                Kulkas Minuman Dingin Betuah (4°C)
              </h2>
              <p className="text-[11px] text-[#DBEAFE] truncate">
                Ambil botol minuman dingin langsung dari showcase chiller Lantai 1
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBetuahFridgeModalOpen(false)}
            data-testid="close-betuah-fridge-btn"
            aria-label="Tutup kulkas minuman"
            className="p-1.5 rounded-[2px] hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto app-scroll flex-1 min-h-0">
          {heldSpec && (
            <div className="rounded-[3px] bg-[#FFFBEB] border border-[#FCD34D] px-3 py-2 text-[11.5px] text-[#92400E]">
              Sedang memegang <strong>{heldSpec.name}</strong>. Mengambil botol baru akan mengganti item di tangan.
            </div>
          )}

          <div className="space-y-2.5">
            {BETUAH_FRIDGE_ITEMS.map((item) => {
              const Icon =
                item.id === 'AIR_MINERAL'
                  ? Droplets
                  : item.id === 'KOPI_BOTOL'
                    ? Coffee
                    : CupSoda;
              const isHeld = heldFood === item.id;
              return (
                <div
                  key={item.id}
                  data-testid={`betuah-fridge-card-${item.id}`}
                  className={`rounded-[3px] border p-3 flex items-center justify-between gap-3 transition-colors ${
                    isHeld
                      ? 'bg-[#EAF2FF] border-[#0046A8]'
                      : 'bg-[#F8FAFC] border-[#CBD5E1] hover:border-[#0B66E4]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="size-10 rounded-[3px] bg-[#0046A8] text-[#BAE6FD] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-bold text-[#0B1D3A]">
                          {item.name}
                        </span>
                        <span className="app-mono text-[11px] font-bold text-[#0046A8] bg-[#EAF2FF] border border-[#BDD3F0] px-1.5 py-0.5 rounded-[2px]">
                          {formatRupiah(item.priceRp)}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#475569] leading-snug mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleTake(item.id)}
                    data-testid={`fridge-take-${item.id}-btn`}
                    className="shrink-0"
                  >
                    Ambil
                  </Button>
                </div>
              );
            })}
          </div>

          <div className="rounded-[3px] bg-[#F4F8FF] border border-[#D6E4F7] px-3 py-2.5 text-[11.5px] text-[#334E73] space-y-1">
            <div className="font-semibold text-[#0046A8]">Tips Minuman Kulkas:</div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Kbd>F</Kbd> Minum Dingin
              </span>
              <span className="inline-flex items-center gap-1">
                <Kbd>Klik Meja</Kbd> Taruh di Meja (bisa diminum di meja!)
              </span>
              <span className="inline-flex items-center gap-1">
                <Kbd>Q</Kbd> Lempar
              </span>
            </div>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-[#526C91] app-mono">
            Tekan ESC untuk menutup pintu kulkas
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setBetuahFridgeModalOpen(false)}
          >
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
