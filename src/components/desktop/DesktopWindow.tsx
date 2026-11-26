import { useRef, useState, type ReactNode } from 'react';
import { Minus, Square, X } from 'lucide-react';

export type DesktopAppId =
  | 'explorer'
  | 'diskmgmt'
  | 'taskmgr'
  | 'msinfo'
  | 'devmgmt'
  | 'settings'
  | 'control'
  | 'edge'
  | 'store'
  | 'mail'
  | 'recycle';

export interface WindowInstance {
  id: DesktopAppId;
  title: string;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DesktopWindowProps {
  win: WindowInstance;
  active: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onMove: (x: number, y: number) => void;
  children: ReactNode;
}

export function DesktopWindow({
  win,
  active,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}: DesktopWindowProps) {
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; winX: number; winY: number } | null>(
    null
  );
  const [dragging, setDragging] = useState(false);

  if (win.minimized) return null;

  const handleTitleMouseDown = (e: React.MouseEvent) => {
    if (win.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus();
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      winX: win.x,
      winY: win.y,
    };
    setDragging(true);

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragStartRef.current) return;
      const dx = ev.clientX - dragStartRef.current.mouseX;
      const dy = ev.clientY - dragStartRef.current.mouseY;
      onMove(Math.max(0, dragStartRef.current.winX + dx), Math.max(0, dragStartRef.current.winY + dy));
    };

    const onMouseUp = () => {
      dragStartRef.current = null;
      setDragging(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div
      onMouseDown={onFocus}
      data-testid={`desktop-window-${win.id}`}
      style={
        win.maximized
          ? { inset: '0 0 40px 0', zIndex: win.zIndex }
          : {
              left: win.x,
              top: win.y,
              width: win.width,
              height: win.height,
              maxWidth: 'calc(100% - 12px)',
              maxHeight: 'calc(100% - 52px)',
              zIndex: win.zIndex,
            }
      }
      className={`absolute bg-white text-[#1a1a1a] flex flex-col win-ui shadow-[0_10px_30px_rgba(0,0,0,0.45)] border ${
        active ? 'border-[#0078d7]' : 'border-[#7a7a7a]'
      } ${dragging ? 'select-none' : ''}`}
    >
      {/* Windows 10 Title Bar */}
      <div
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={onToggleMaximize}
        className={`h-8 flex items-center justify-between pl-3 shrink-0 border-b border-[#e5e5e5] ${
          active ? 'bg-white text-black' : 'bg-[#f3f3f3] text-[#666666]'
        }`}
      >
        <span className="text-[12px] font-normal truncate pr-2">{win.title}</span>
        <div className="flex items-center h-full shrink-0">
          <button
            type="button"
            onClick={onMinimize}
            aria-label={`Minimize ${win.title}`}
            className="w-10 h-full flex items-center justify-center hover:bg-[#e5e5e5] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            aria-label={`Maximize ${win.title}`}
            className="w-10 h-full flex items-center justify-center hover:bg-[#e5e5e5] cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${win.title}`}
            className="w-10 h-full flex items-center justify-center hover:bg-[#e81123] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* App Content */}
      <div
        className={`flex-1 min-h-0 flex flex-col overflow-hidden bg-white ${
          dragging ? 'pointer-events-none' : ''
        }`}
      >
        {children}
      </div>
    </div>
  );
}
