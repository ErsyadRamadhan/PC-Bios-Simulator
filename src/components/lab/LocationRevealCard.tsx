import { useEffect, useState, type MutableRefObject } from 'react';

/** Time a new zone must stay stable before it is announced (filters boundary flicker). */
export const LOCATION_REVEAL_SETTLE_MS = 650;
/** Total on-screen time; matches the `.location-reveal` CSS animation. */
export const LOCATION_REVEAL_HOLD_MS = 3600;

export interface LocationRevealCardProps {
  /** Live zone label from the minimap, e.g. "WARMINDO BETUAH · L1". */
  zoneLabel: string;
  /** Hide (and do not queue) while other full-screen UI is up. */
  suppressed: boolean;
  /**
   * Last announced label, owned by the parent so closing a modal
   * does not re-announce the area the player is already in.
   */
  lastRevealedRef: MutableRefObject<string | null>;
  /** Elevates above the bottom-right vehicle speedometer when driving a car or riding a motorcycle. */
  elevatedForVehicle?: boolean;
}

interface RevealState {
  title: string;
  detail: string | null;
  seq: number;
}

export function splitZoneLabel(label: string): { title: string; detail: string | null } {
  const [title, ...rest] = label.split(' · ');
  return { title: title.trim(), detail: rest.length ? rest.join(' · ').trim() : null };
}

/**
 * Bottom-right area name announcement shown when the player enters a new zone.
 * Purely presentational: driven by the minimap's zone label.
 */
export function LocationRevealCard({
  zoneLabel,
  suppressed,
  lastRevealedRef,
  elevatedForVehicle = false,
}: LocationRevealCardProps) {
  const [reveal, setReveal] = useState<RevealState | null>(null);

  useEffect(() => {
    if (suppressed || !zoneLabel || zoneLabel === lastRevealedRef.current) return;
    const id = window.setTimeout(() => {
      lastRevealedRef.current = zoneLabel;
      setReveal((prev) => ({ ...splitZoneLabel(zoneLabel), seq: (prev?.seq ?? 0) + 1 }));
    }, LOCATION_REVEAL_SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [zoneLabel, suppressed, lastRevealedRef]);

  useEffect(() => {
    if (!reveal) return;
    const id = window.setTimeout(() => setReveal(null), LOCATION_REVEAL_HOLD_MS);
    return () => window.clearTimeout(id);
  }, [reveal]);

  if (!reveal || suppressed) return null;

  return (
    <div
      key={reveal.seq}
      data-testid="location-reveal"
      role="status"
      aria-live="polite"
      className={`location-reveal pointer-events-none fixed right-6 z-15 max-w-[min(440px,calc(100vw-320px))] app-ui select-none text-right [text-shadow:0_1px_2px_rgba(0,0,0,0.9),0_0_14px_rgba(0,0,0,0.55)] transition-[bottom] duration-150 ${
        elevatedForVehicle ? 'bottom-[264px]' : 'bottom-6'
      }`}
    >
      <div
        data-testid="location-reveal-title"
        className="app-display text-[clamp(18px,1.6vw,26px)] font-semibold leading-[1.1] tracking-[0.06em] uppercase text-[#f1f3f5] break-words"
      >
        {reveal.title}
      </div>
      <div className="mt-1.5 flex items-center justify-end gap-2">
        <span aria-hidden="true" className="location-reveal-rule block h-[2px] w-7 bg-[#3fd0e6]" />
        <span className="app-mono text-[11px] font-medium tracking-[0.16em] uppercase text-[#c3cad3]">
          {reveal.detail ? `${reveal.detail} · Bandung` : 'Bandung'}
        </span>
      </div>
    </div>
  );
}
