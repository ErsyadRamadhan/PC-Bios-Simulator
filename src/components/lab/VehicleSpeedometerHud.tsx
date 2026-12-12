import { useMemo } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import type { RidingMotorcycleHudState } from '../../store/useLabStore';
import { Kbd } from '../ui/Controls';

export interface VehicleSpeedometerHudProps {
  vehicle: RidingMotorcycleHudState;
  showTouchControls: boolean;
  onRepairCar: () => void;
  onDismount: () => void;
}

const DIAL_CX = 90;
const DIAL_CY = 88;
const TRACK_RADIUS = 68;
const START_ANGLE_DEG = 150; // 8 o'clock (0 km/h)
const SWEEP_DEG = 240; // 150 deg -> 390 deg (4 o'clock)
const FULL_ARC_LEN = (SWEEP_DEG / 360) * 2 * Math.PI * TRACK_RADIUS;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function computeSpeedometerMetrics(vehicle: RidingMotorcycleHudState): {
  isCar: boolean;
  maxKmh: number;
  redlineKmh: number;
  clampedKmh: number;
  speedRatio: number;
  needleDeg: number;
  inRedline: boolean;
} {
  const isCar = vehicle.vehicleKind === 'CAR';
  const maxKmh = isCar ? 120 : 90;
  const redlineKmh = isCar ? 90 : 70;
  const rawKmh = Number.isFinite(vehicle.speedKmh) ? Math.max(0, vehicle.speedKmh) : 0;
  const clampedKmh = Math.min(maxKmh, rawKmh);
  const speedRatio = clampedKmh / maxKmh;
  const needleDeg = -120 + speedRatio * SWEEP_DEG;
  const inRedline = rawKmh >= redlineKmh;
  return { isCar, maxKmh, redlineKmh, clampedKmh, speedRatio, needleDeg, inRedline };
}

interface DialTick {
  key: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  labelX: number;
  labelY: number;
  value: number;
  major: boolean;
  redline: boolean;
}

export function VehicleSpeedometerHud({
  vehicle,
  showTouchControls,
  onRepairCar,
  onDismount,
}: VehicleSpeedometerHudProps) {
  const { isCar, maxKmh, redlineKmh, speedRatio, needleDeg, inRedline } =
    computeSpeedometerMetrics(vehicle);

  const majorStep = isCar ? 20 : 15;
  const minorStep = 5;

  const dialGeometry = useMemo(() => {
    const trackPath = describeArc(DIAL_CX, DIAL_CY, TRACK_RADIUS, START_ANGLE_DEG, START_ANGLE_DEG + SWEEP_DEG);
    const redlineStartDeg = START_ANGLE_DEG + (redlineKmh / maxKmh) * SWEEP_DEG;
    const redlinePath = describeArc(
      DIAL_CX,
      DIAL_CY,
      TRACK_RADIUS,
      redlineStartDeg,
      START_ANGLE_DEG + SWEEP_DEG
    );

    const ticks: DialTick[] = [];
    for (let v = 0; v <= maxKmh; v += minorStep) {
      const major = v % majorStep === 0;
      const angle = START_ANGLE_DEG + (v / maxKmh) * SWEEP_DEG;
      const outerR = TRACK_RADIUS - 4;
      const innerR = major ? TRACK_RADIUS - 13 : TRACK_RADIUS - 8.5;
      const labelR = TRACK_RADIUS - 22.5;
      const p1 = polarToCartesian(DIAL_CX, DIAL_CY, outerR, angle);
      const p2 = polarToCartesian(DIAL_CX, DIAL_CY, innerR, angle);
      const lp = polarToCartesian(DIAL_CX, DIAL_CY, labelR, angle);
      ticks.push({
        key: v,
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        labelX: lp.x,
        labelY: lp.y,
        value: v,
        major,
        redline: v >= redlineKmh,
      });
    }
    return { trackPath, redlinePath, ticks };
  }, [maxKmh, majorStep, minorStep, redlineKmh]);

  const integrity = isCar
    ? Math.max(0, Math.min(100, Math.round(vehicle.integrity ?? 100)))
    : 100;
  const showRepair = isCar && integrity < 100;

  const integrityBarClass =
    integrity >= 60
      ? 'bg-[#22c55e]'
      : integrity >= 30
        ? 'bg-[#f59e0b]'
        : 'bg-[#ef4444]';
  const integrityTextClass =
    integrity >= 60
      ? 'text-[#cbd5e1]'
      : integrity >= 30
        ? 'text-[#fbbf24]'
        : 'text-[#f87171]';

  const activeStrokeColor = vehicle.boosting
    ? '#f59e0b'
    : inRedline
      ? '#ef4444'
      : '#e2e8f0';

  const dashOffset = FULL_ARC_LEN * (1 - speedRatio);

  return (
    <aside
      data-testid="motorcycle-riding-hud"
      aria-label={isCar ? 'Speedometer Mobil' : 'Speedometer Motor'}
      className="pointer-events-auto fixed z-20 select-none modal-panel-enter"
      style={{
        right: showTouchControls
          ? 'max(0.75rem, env(safe-area-inset-right))'
          : '1rem',
        bottom: showTouchControls
          ? 'max(4.75rem, calc(env(safe-area-inset-bottom) + 4.35rem))'
          : '1rem',
      }}
    >
      <div
        className={`flex flex-col rounded-[2px] bg-[#090c11]/92 border border-white/14 shadow-[0_14px_34px_rgba(0,0,0,0.72)] overflow-hidden ${
          showTouchControls ? 'w-[172px]' : 'w-[208px]'
        }`}
      >
        {/* Top instrument bezel strip: vehicle nameplate + boost telltale */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-white/10 bg-[#0d1118]/90">
          <span className="app-mono text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#cbd5e1] truncate">
            {vehicle.label}
          </span>
          <span
            data-testid="vehicle-boost-telltale"
            className={`app-mono text-[8.5px] font-bold uppercase tracking-[0.12em] px-1.5 py-0.5 rounded-[1px] border transition-colors duration-100 ${
              vehicle.boosting
                ? 'bg-[#f59e0b]/20 border-[#f59e0b]/70 text-[#fbbf24]'
                : 'bg-white/[0.03] border-white/10 text-[#64748b]'
            }`}
          >
            {isCar ? 'TURBO' : 'BOOST'}
          </span>
        </div>

        {/* Analog-Digital Motorsport Gauge Face */}
        <div className="relative px-2 pt-1.5 pb-1">
          <svg
            viewBox="0 0 180 144"
            className="w-full h-auto block"
            role="img"
            aria-label={`Kecepatan ${vehicle.speedKmh} kilometer per jam`}
          >
            {/* Subtle matte dial face recess */}
            <circle
              cx={DIAL_CX}
              cy={DIAL_CY}
              r={TRACK_RADIUS + 4}
              fill="#05070b"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />

            {/* Base 240-deg track */}
            <path
              d={dialGeometry.trackPath}
              fill="none"
              stroke="rgba(255,255,255,0.11)"
              strokeWidth="6"
              strokeLinecap="butt"
            />

            {/* Redline zone indicator */}
            <path
              d={dialGeometry.redlinePath}
              fill="none"
              stroke="rgba(239,68,68,0.42)"
              strokeWidth="6"
              strokeLinecap="butt"
            />

            {/* Live speed arc */}
            <path
              d={dialGeometry.trackPath}
              fill="none"
              stroke={activeStrokeColor}
              strokeWidth="6"
              strokeLinecap="butt"
              strokeDasharray={FULL_ARC_LEN}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 95ms linear, stroke 120ms ease-out',
              }}
            />

            {/* Precision calibration ticks & numerals */}
            {dialGeometry.ticks.map((t) => (
              <g key={t.key}>
                <line
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={
                    t.redline
                      ? t.major
                        ? '#f87171'
                        : 'rgba(248,113,113,0.55)'
                      : t.major
                        ? 'rgba(241,245,249,0.88)'
                        : 'rgba(148,163,184,0.36)'
                  }
                  strokeWidth={t.major ? '1.6' : '1'}
                />
                {t.major && (
                  <text
                    x={t.labelX}
                    y={t.labelY + 3}
                    textAnchor="middle"
                    className="app-mono"
                    fontSize="8.5"
                    fontWeight="700"
                    fill={t.redline ? '#f87171' : '#94a3b8'}
                  >
                    {t.value}
                  </text>
                )}
              </g>
            ))}

            {/* Mechanical tapered gauge needle */}
            <g
              data-testid="speedometer-needle"
              style={{
                transform: `rotate(${needleDeg.toFixed(1)}deg)`,
                transformOrigin: `${DIAL_CX}px ${DIAL_CY}px`,
                transition: 'transform 95ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <polygon
                points={`${DIAL_CX - 2.4},${DIAL_CY + 10} ${DIAL_CX + 2.4},${DIAL_CY + 10} ${DIAL_CX + 0.7},${DIAL_CY - 55} ${DIAL_CX - 0.7},${DIAL_CY - 55}`}
                fill={vehicle.boosting ? '#fbbf24' : '#ef4444'}
              />
            </g>

            {/* Needle pivot cap */}
            <circle cx={DIAL_CX} cy={DIAL_CY} r="6.5" fill="#111620" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <circle cx={DIAL_CX} cy={DIAL_CY} r="2.2" fill="#e2e8f0" />
          </svg>

          {/* Recessed Digital Speed + Gear Readout seated in lower dial bay */}
          <div className="absolute inset-x-0 bottom-1.5 flex flex-col items-center pointer-events-none">
            <div className="flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-[2px] bg-[#0a0e15]/95 border border-white/12">
              <span
                data-testid="motorcycle-speed-readout"
                className={`inline-flex items-baseline gap-1 app-mono font-extrabold tabular-nums ${
                  vehicle.boosting
                    ? 'text-[#fbbf24]'
                    : inRedline
                      ? 'text-[#f87171]'
                      : 'text-[#f8fafc]'
                }`}
              >
                <span className={showTouchControls ? 'text-[19px] leading-none tracking-tight' : 'text-[22px] leading-none tracking-tight'}>
                  {vehicle.speedKmh}
                </span>
                <span className="text-[8.5px] font-bold text-[#94a3b8] uppercase tracking-[0.06em]">
                  km/h
                </span>
              </span>

              {isCar && vehicle.gear && (
                <span
                  data-testid="car-gear-readout"
                  className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-[1px] bg-[#141a24] border border-white/20 app-mono text-[11px] font-extrabold text-[#fbbf24]"
                >
                  {vehicle.gear}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Car Body Integrity Strip (shown only for cars) */}
        {isCar && (
          <div className="px-2.5 pb-1.5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                data-testid="car-integrity-readout"
                className={`app-mono text-[9.5px] font-bold uppercase tracking-[0.06em] tabular-nums ${integrityTextClass}`}
              >
                Bodi {integrity}%
              </span>
              {integrity < 60 && (
                <span className="app-mono text-[8.5px] font-bold uppercase tracking-[0.08em] text-[#f87171]">
                  {integrity < 30 ? 'KRITIS' : 'PENYOK'}
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-[1px] bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-[width,background-color] duration-150 ${integrityBarClass}`}
                style={{ width: `${integrity}%` }}
              />
            </div>
          </div>
        )}

        {/* Tactile Instrument Switch Row */}
        <div className="flex items-center gap-1 px-2 py-1.5 border-t border-white/10 bg-[#0c1017]/95">
          {showRepair && (
            <button
              type="button"
              onClick={onRepairCar}
              data-testid="car-repair-btn"
              title="Perbaiki bodi & roda mobil (R)"
              className="flex-1 min-h-[30px] px-1.5 rounded-[2px] bg-[#f59e0b]/18 hover:bg-[#f59e0b]/28 active:bg-[#f59e0b]/35 border border-[#f59e0b]/45 text-[#fde68a] app-mono text-[10px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <span>Perbaiki</span>
              {!showTouchControls && (
                <Kbd className="!bg-white/15 !border-white/30 !text-white !text-[9px] !px-1 !py-0">R</Kbd>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              isCar ? soundEngine.playCarHorn() : soundEngine.playBikeHorn()
            }
            data-testid="motorcycle-horn-btn"
            title="Bunyikan klakson (H)"
            className="flex-1 min-h-[30px] px-1.5 rounded-[2px] bg-white/[0.06] hover:bg-white/[0.12] active:bg-white/[0.18] border border-white/14 text-[#e2e8f0] app-mono text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <span>Klakson</span>
            {!showTouchControls && !showRepair && (
              <Kbd className="!bg-white/10 !border-white/25 !text-[#cbd5e1] !text-[9px] !px-1 !py-0">H</Kbd>
            )}
          </button>
          <button
            type="button"
            onClick={onDismount}
            data-testid="motorcycle-dismount-btn"
            title={isCar ? 'Keluar dari mobil (E)' : 'Turun dari motor (E)'}
            className="flex-1 min-h-[30px] px-1.5 rounded-[2px] bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] border border-[#60a5fa]/40 text-white app-mono text-[10px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <span>{isCar ? 'Keluar' : 'Turun'}</span>
            {!showTouchControls && (
              <Kbd className="!bg-white/15 !border-white/30 !text-white !text-[9px] !px-1 !py-0">E</Kbd>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
