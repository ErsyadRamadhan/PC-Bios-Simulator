import { ArrowLeft, Eraser, PenTool, RotateCcw, Trash2 } from 'lucide-react';
import {
  useLabStore,
  type WhiteboardBrushSize,
  type WhiteboardColor,
} from '../../store';
import { Button, Kbd } from '../ui';

const MARKER_COLORS: Array<{
  color: WhiteboardColor;
  label: string;
  testId: string;
  keyHint: string;
}> = [
  { color: '#111827', label: 'Spidol Hitam', testId: 'wb-color-black', keyHint: '1' },
  { color: '#1d4ed8', label: 'Spidol Biru', testId: 'wb-color-blue', keyHint: '2' },
  { color: '#dc2626', label: 'Spidol Merah', testId: 'wb-color-red', keyHint: '3' },
  { color: '#15803d', label: 'Spidol Hijau', testId: 'wb-color-green', keyHint: '4' },
];

const BRUSH_SIZES: Array<{ size: WhiteboardBrushSize; label: string }> = [
  { size: 'SM', label: 'S' },
  { size: 'MD', label: 'M' },
  { size: 'LG', label: 'L' },
];

export interface WhiteboardToolbarProps {
  onClear: () => void;
  onResetNotes: () => void;
}

export function WhiteboardToolbar({ onClear, onResetNotes }: WhiteboardToolbarProps) {
  const whiteboardTool = useLabStore((s) => s.whiteboardTool);
  const whiteboardColor = useLabStore((s) => s.whiteboardColor);
  const whiteboardBrushSize = useLabStore((s) => s.whiteboardBrushSize);

  const setWhiteboardTool = useLabStore((s) => s.setWhiteboardTool);
  const setWhiteboardColor = useLabStore((s) => s.setWhiteboardColor);
  const setWhiteboardBrushSize = useLabStore((s) => s.setWhiteboardBrushSize);
  const leaveWhiteboard = useLabStore((s) => s.leaveWhiteboard);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 app-ui">
      {/* Top Status Strip */}
      <div className="flex justify-center">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-[4px] bg-[#161614] border border-[#353530] px-3.5 py-1.5 text-[12px] text-[#f2f1ec] shadow-[var(--shadow-sm)]">
          <PenTool className="w-3.5 h-3.5 text-[#b5b3a8]" aria-hidden="true" />
          <span className="font-medium">Papan Tulis Lab</span>
          <span className="text-[#484840]">/</span>
          <span className="text-[#b5b3a8] text-[11.5px]">
            Drag kiri untuk mencoret / menghapus · Klik kanan drag untuk hapus cepat
          </span>
        </div>
      </div>

      {/* Bottom Floating Marker & Eraser Tray */}
      <div className="flex justify-center">
        <div
          data-testid="whiteboard-toolbar"
          className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-[4px] bg-[#161614] border border-[#353530] px-3 py-2 shadow-[var(--shadow-lg)]"
        >
          {/* Seated Physical Marker Color Tray */}
          <div className="flex items-center gap-1.5 p-1 rounded-[2px] bg-[#10100f] border border-[#2d2d28]">
            {MARKER_COLORS.map((item) => {
              const active = whiteboardTool === 'MARKER' && whiteboardColor === item.color;
              return (
                <button
                  key={item.color}
                  type="button"
                  title={`${item.label} (${item.keyHint})`}
                  aria-label={item.label}
                  data-testid={item.testId}
                  onClick={() => setWhiteboardColor(item.color)}
                  className={`size-6 rounded-[2px] flex items-center justify-center border transition-[transform,border-color] duration-120 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07b3f] ${
                    active
                      ? 'border-2 border-[#f2f1ec] ring-1 ring-[#f07b3f] scale-105'
                      : 'border-[#484840] hover:border-[#b5b3a8]'
                  }`}
                  style={{ backgroundColor: item.color }}
                >
                  <span className="text-[10px] font-bold app-mono text-[#f2f1ec]">{item.keyHint}</span>
                </button>
              );
            })}
          </div>

          {/* Eraser Toggle */}
          <Button
            variant={whiteboardTool === 'ERASER' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setWhiteboardTool('ERASER')}
            data-testid="wb-tool-eraser"
          >
            <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Penghapus</span>
            <Kbd>5</Kbd>
          </Button>

          {/* Brush Size */}
          <div className="flex items-center gap-1 px-2 border-l border-r border-[#272723]">
            {BRUSH_SIZES.map((b) => {
              const active = whiteboardBrushSize === b.size;
              return (
                <button
                  key={b.size}
                  type="button"
                  onClick={() => setWhiteboardBrushSize(b.size)}
                  data-testid={`wb-size-${b.size.toLowerCase()}`}
                  className={`w-7 h-7 rounded-[2px] text-[11px] font-semibold app-mono transition-colors duration-120 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07b3f] ${
                    active
                      ? 'bg-[#b8400c] text-white'
                      : 'bg-[#21211e] border border-[#353530] text-[#b5b3a8] hover:text-[#f2f1ec] hover:bg-[#2a2a26]'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>

          {/* Clear All & Reset Notes */}
          <Button
            variant="destructive"
            size="sm"
            onClick={onClear}
            data-testid="wb-clear-btn"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hapus Semua</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onResetNotes}
            data-testid="wb-reset-notes-btn"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Catatan</span>
          </Button>

          {/* Exit */}
          <Button
            variant="ghost"
            size="sm"
            onClick={leaveWhiteboard}
            data-testid="wb-exit-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali</span>
            <Kbd>ESC</Kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}
