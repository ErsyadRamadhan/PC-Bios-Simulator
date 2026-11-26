export function Win10RecycleBinIcon({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="shrink-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rbRimGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#d7ecfb" />
          <stop offset="50%" stopColor="#9ccdf2" />
          <stop offset="100%" stopColor="#72addc" />
        </linearGradient>
        <linearGradient id="rbBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cce8fc" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#85c1ee" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#4f94ce" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      {/* Crumpled papers peeking out */}
      <polygon points="15,12 20,7 25,11 21,15" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.7" />
      <polygon points="24,10 30,6 34,12 28,15" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.7" />
      {/* Bin Body */}
      <path
        d="M11 13 L37 13 L34.2 40.5 C34 42.3 29.5 43.5 24 43.5 C18.5 43.5 14 42.3 13.8 40.5 Z"
        fill="url(#rbBodyGrad)"
        stroke="#4f88ba"
        strokeWidth="1.2"
      />
      {/* Vertical glass ribs */}
      <line x1="17" y1="16" x2="18.2" y2="41" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
      <line x1="24" y1="16" x2="24" y2="42" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1" />
      <line x1="31" y1="16" x2="29.8" y2="41" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />
      {/* Recycle symbol subtle triangle */}
      <path
        d="M21 26 L24 21 L27 26 M27 29 L24 33 L21 29"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.8"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Top Elliptical Rim */}
      <ellipse cx="24" cy="13" rx="13.5" ry="3.6" fill="url(#rbRimGrad)" stroke="#4c84b6" strokeWidth="1.2" />
      <ellipse cx="24" cy="13" rx="10.8" ry="2.2" fill="#4f8cc2" fillOpacity="0.35" />
    </svg>
  );
}

export function Win10EdgeIcon({
  size = 38,
  showShortcutArrow = false,
}: {
  size?: number;
  showShortcutArrow?: boolean;
}) {
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.4)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="edgeWaveTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6ce68d" />
            <stop offset="48%" stopColor="#26c4b8" />
            <stop offset="100%" stopColor="#0e7ad8" />
          </linearGradient>
          <linearGradient id="edgeWaveBottom" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0a4a9e" />
            <stop offset="55%" stopColor="#0f78d4" />
            <stop offset="100%" stopColor="#32d2ce" />
          </linearGradient>
          <radialGradient id="edgeCore" cx="55%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#083a82" />
            <stop offset="100%" stopColor="#1268c4" />
          </radialGradient>
        </defs>
        {/* Outer swirl lower curl */}
        <path
          d="M42.5 29.8 C39.5 39.2 30.8 44 21.8 44 C11.4 44 4 36.3 4 25.8 C4 16 11 7.6 20.6 5.4 C27.2 3.9 35.6 5.7 40.7 12.2 C43.2 15.4 44.3 19.6 43.8 23.6 C43.4 26.8 40.3 29 36.8 29 L21.8 29 C19.5 29 18.6 31.3 20.2 33.1 C22.8 36 27.6 36.6 31.8 34.9 C35.5 33.4 38.7 31.4 42.5 29.8 Z"
          fill="url(#edgeWaveBottom)"
        />
        {/* Upper green-teal crest wave */}
        <path
          d="M8.5 14.5 C12.5 7.2 21.4 3.8 29.8 5.1 C38.6 6.5 44.2 13.7 44 22.3 C43.9 26 41.2 28.6 37.3 28.6 L26.4 28.6 C29.8 26.2 31.6 22.8 30.6 19.4 C29.4 15.2 24.4 13.5 19.4 15.2 C15.2 16.6 11.7 19.8 9.8 24.2 C7.8 21.2 7.2 17.6 8.5 14.5 Z"
          fill="url(#edgeWaveTop)"
        />
        {/* Inner deep-blue crescent shadow */}
        <path
          d="M17.2 22.5 C17.6 19.4 20.6 17.5 24 18.1 C21.2 20.2 20.3 24.1 22.2 27.2 C24.3 30.7 29.3 32.1 34.4 30.6 C30.4 36.1 21.5 37.9 15.5 33.6 C11.2 30.5 10.6 24.4 17.2 22.5 Z"
          fill="url(#edgeCore)"
          fillOpacity="0.92"
        />
      </svg>
      {showShortcutArrow && (
        <span className="absolute bottom-0 left-0 w-3.5 h-3.5 bg-white border border-[#777777] rounded-[1px] flex items-center justify-center shadow-sm">
          <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 8 C2 4.5 4.2 3 7.5 3 L6 1.5 M7.5 3 L5.8 4.8" fill="none" stroke="#0066cc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </div>
  );
}

export function Win10FileExplorerIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
      <path d="M2 5.5 C2 4.7 2.7 4 3.5 4 L9.2 4 L11 6 L20.5 6 C21.3 6 22 6.7 22 7.5 L22 18.5 C22 19.3 21.3 20 20.5 20 L3.5 20 C2.7 20 2 19.3 2 18.5 Z" fill="#eab308" stroke="#ca8a04" strokeWidth="0.9" />
      <rect x="2" y="7.5" width="20" height="12.5" rx="1.2" fill="#facc15" />
      <rect x="5" y="16.5" width="14" height="3.2" rx="0.6" fill="#2563eb" />
      <rect x="7" y="17.5" width="10" height="1.2" fill="#60a5fa" />
    </svg>
  );
}

export function Win10StoreIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
      <path d="M8.5 7 C8.5 4.8 10.1 3.2 12 3.2 C13.9 3.2 15.5 4.8 15.5 7" fill="none" stroke="#d1d5db" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="3.5" y="7" width="17" height="14" rx="1.2" fill="#f3f4f6" stroke="#9ca3af" strokeWidth="0.8" />
      <rect x="8.2" y="10.2" width="3.4" height="3.4" fill="#f25022" />
      <rect x="12.4" y="10.2" width="3.4" height="3.4" fill="#7fba00" />
      <rect x="8.2" y="14.4" width="3.4" height="3.4" fill="#00a4ef" />
      <rect x="12.4" y="14.4" width="3.4" height="3.4" fill="#ffb900" />
    </svg>
  );
}

export function Win10MailIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="1.2" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.8" />
      <polygon points="3,6 12,13 21,6" fill="#dbeafe" />
      <polyline points="3,6 12,13.2 21,6" fill="none" stroke="#3b82f6" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function Win10CortanaIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" className="shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="6.4" fill="none" stroke="#ffffff" strokeWidth="2.1" />
    </svg>
  );
}

export function Win10TaskViewIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" className="shrink-0" aria-hidden="true">
      <rect x="2.5" y="4" width="9" height="9" fill="none" stroke="#ffffff" strokeWidth="1.3" />
      <rect x="13" y="4" width="4.5" height="9" fill="none" stroke="#ffffff" strokeWidth="1.3" />
      <line x1="2.5" y1="15.8" x2="17.5" y2="15.8" stroke="#ffffff" strokeWidth="1.4" />
    </svg>
  );
}

export function Win10EthernetIcon({ connected }: { connected: boolean }) {
  if (!connected) {
    return (
      <svg width="15" height="15" viewBox="0 0 18 18" className="shrink-0" aria-hidden="true">
        <circle cx="9" cy="9" r="6.5" fill="none" stroke="#f87171" strokeWidth="1.4" />
        <ellipse cx="9" cy="9" rx="3" ry="6.5" fill="none" stroke="#f87171" strokeWidth="1.1" />
        <line x1="3" y1="9" x2="15" y2="9" stroke="#f87171" strokeWidth="1.1" />
        <line x1="3.5" y1="3.5" x2="14.5" y2="14.5" stroke="#fca5a5" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" className="shrink-0" aria-hidden="true">
      <rect x="2" y="3" width="10.5" height="8" rx="0.8" fill="none" stroke="#ffffff" strokeWidth="1.3" />
      <line x1="7.2" y1="11" x2="7.2" y2="14" stroke="#ffffff" strokeWidth="1.3" />
      <line x1="4.5" y1="14" x2="10" y2="14" stroke="#ffffff" strokeWidth="1.3" />
      <path d="M14.2 5 L14.2 14.5 M12.2 14.5 L16.2 14.5" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function Win10WeatherSunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" className="shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="6.8" fill="#f59e0b" />
      <circle cx="9.2" cy="9.2" r="4.6" fill="#fbbf24" />
    </svg>
  );
}

export function Win10ActionCenterIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" className="shrink-0" aria-hidden="true">
      <path
        d="M2.5 3.5 L15.5 3.5 L15.5 12.5 L8 12.5 L5 15.5 L5 12.5 L2.5 12.5 Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <line x1="5" y1="6.8" x2="13" y2="6.8" stroke="#ffffff" strokeWidth="1.2" />
      <line x1="5" y1="9.4" x2="10.5" y2="9.4" stroke="#ffffff" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * Bright Sky-Blue Windows 10 (1903-22H2) Hero Light Wallpaper matching real Windows 10 Desktop.
 */
export function Win10HeroWallpaper() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 w-full h-full"
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="w10SkyBase" x1="0%" y1="15%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#12b6f8" />
          <stop offset="38%" stopColor="#0c8fe6" />
          <stop offset="72%" stopColor="#0c5ec9" />
          <stop offset="100%" stopColor="#093c9c" />
        </linearGradient>
        <radialGradient id="w10LeftGlow" cx="12%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#43d5ff" stopOpacity="0.65" />
          <stop offset="60%" stopColor="#129be8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0c5ec9" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="w10WindowGlow" cx="76%" cy="46%" r="36%">
          <stop offset="0%" stopColor="#5cd6ff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#1b83e8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0a46b2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="w10BeamTop" x1="100%" y1="50%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#5ed7ff" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#26b8f5" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#12b6f8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="w10BeamBottom" x1="100%" y1="30%" x2="0%" y2="95%">
          <stop offset="0%" stopColor="#4ecbff" stopOpacity="0.32" />
          <stop offset="70%" stopColor="#1998ea" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#0c8fe6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="w10PaneGlass" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9ce9ff" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#35a9f2" stopOpacity="0.24" />
        </linearGradient>
      </defs>

      <rect width="1280" height="720" fill="url(#w10SkyBase)" />
      <rect width="1280" height="720" fill="url(#w10LeftGlow)" />
      <rect width="1280" height="720" fill="url(#w10WindowGlow)" />

      {/* Left-sweeping Hero light rays */}
      <polygon points="1032,238 110,0 0,0 0,165 790,342" fill="url(#w10BeamTop)" />
      <polygon points="1032,482 790,378 0,565 0,720 175,720" fill="url(#w10BeamBottom)" />

      {/* Perspective 4-Pane Luminous Windows 10 Glass Window */}
      <g>
        {/* Top-left pane */}
        <polygon
          points="795,274 897,258 897,355 795,356"
          fill="url(#w10PaneGlass)"
          stroke="#95ebff"
          strokeOpacity="0.72"
          strokeWidth="1.5"
        />
        {/* Top-right pane */}
        <polygon
          points="904,257 1030,238 1030,354 904,355"
          fill="url(#w10PaneGlass)"
          stroke="#b8f3ff"
          strokeOpacity="0.82"
          strokeWidth="1.5"
        />
        {/* Bottom-left pane */}
        <polygon
          points="795,363 897,364 897,461 795,445"
          fill="url(#w10PaneGlass)"
          stroke="#95ebff"
          strokeOpacity="0.68"
          strokeWidth="1.5"
        />
        {/* Bottom-right pane */}
        <polygon
          points="904,364 1030,365 1030,481 904,462"
          fill="url(#w10PaneGlass)"
          stroke="#b8f3ff"
          strokeOpacity="0.78"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}
