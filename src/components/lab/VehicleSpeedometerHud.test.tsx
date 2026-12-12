import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  VehicleSpeedometerHud,
  computeSpeedometerMetrics,
} from './VehicleSpeedometerHud';

describe('VehicleSpeedometerHud', () => {
  it('computes exact 240-degree needle sweep and redline thresholds for car and motorcycle', () => {
    const carZero = computeSpeedometerMetrics({
      variant: 'SEDAN',
      vehicleKind: 'CAR',
      label: 'BMW M3 E30 Sedan',
      speedKmh: 0,
      boosting: false,
      gear: 'N',
      integrity: 100,
    });
    expect(carZero.maxKmh).toBe(120);
    expect(carZero.needleDeg).toBeCloseTo(-120, 4);
    expect(carZero.inRedline).toBe(false);

    const carMid = computeSpeedometerMetrics({
      variant: 'SEDAN',
      vehicleKind: 'CAR',
      label: 'BMW M3 E30 Sedan',
      speedKmh: 60,
      boosting: false,
      gear: '3',
      integrity: 100,
    });
    expect(carMid.needleDeg).toBeCloseTo(0, 4);
    expect(carMid.inRedline).toBe(false);

    const carRedline = computeSpeedometerMetrics({
      variant: 'SEDAN',
      vehicleKind: 'CAR',
      label: 'BMW M3 E30 Sedan',
      speedKmh: 108,
      boosting: true,
      gear: '5',
      integrity: 74,
    });
    expect(carRedline.inRedline).toBe(true);
    expect(carRedline.needleDeg).toBeGreaterThan(80);

    const bikeMax = computeSpeedometerMetrics({
      variant: 'MATIC',
      label: 'Skutik Matic',
      speedKmh: 90,
      boosting: true,
    });
    expect(bikeMax.maxKmh).toBe(90);
    expect(bikeMax.needleDeg).toBeCloseTo(120, 4);
    expect(bikeMax.inRedline).toBe(true);
  });

  it('renders right-anchored car speedometer with gear, integrity, and conditional repair trigger', () => {
    const onRepairCar = vi.fn();
    const onDismount = vi.fn();

    render(
      <VehicleSpeedometerHud
        vehicle={{
          variant: 'SEDAN',
          vehicleKind: 'CAR',
          label: 'BMW M3 E30 Sedan',
          speedKmh: 72,
          boosting: true,
          gear: '4',
          integrity: 54,
        }}
        showTouchControls={false}
        onRepairCar={onRepairCar}
        onDismount={onDismount}
      />
    );

    const hud = screen.getByTestId('motorcycle-riding-hud');
    expect(hud.style.right).toBe('1rem');
    expect(hud.style.bottom).toBe('1rem');
    expect(screen.getByTestId('motorcycle-speed-readout').textContent).toContain('72');
    expect(screen.getByTestId('car-gear-readout').textContent).toBe('4');
    expect(screen.getByTestId('car-integrity-readout').textContent).toContain('54%');
    expect(screen.getByTestId('vehicle-boost-telltale').textContent).toBe('TURBO');

    fireEvent.click(screen.getByTestId('car-repair-btn'));
    expect(onRepairCar).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('motorcycle-dismount-btn'));
    expect(onDismount).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('motorcycle-dismount-btn').textContent).toContain('Keluar');

    // Transparent smoked cluster check: radial scrim gradient inside SVG dial, zero solid black disk or blur bloat
    expect(hud.firstElementChild?.className).toContain('bg-transparent');
    expect(hud.innerHTML).not.toContain('backdrop-blur');
    const radialGrad = hud.querySelector('radialGradient');
    expect(radialGrad).toBeTruthy();

    // Car integrity progressbar semantics
    const integrityBar = screen.getByRole('progressbar', { name: 'Integritas bodi mobil' });
    expect(integrityBar.getAttribute('aria-valuenow')).toBe('54');
  });

  it('renders motorcycle speedometer without car-only gear or body integrity bars and shifts cleanly on touch devices', () => {
    const onRepairCar = vi.fn();
    const onDismount = vi.fn();

    render(
      <VehicleSpeedometerHud
        vehicle={{
          variant: 'SPORT',
          vehicleKind: 'MOTORCYCLE',
          label: 'Motor Sport',
          speedKmh: 45,
          boosting: false,
        }}
        showTouchControls={true}
        onRepairCar={onRepairCar}
        onDismount={onDismount}
      />
    );

    const hud = screen.getByTestId('motorcycle-riding-hud');
    expect(hud.style.bottom).toContain('4.75rem');
    expect(screen.getByTestId('motorcycle-speed-readout').textContent).toContain('45');
    expect(screen.getByTestId('vehicle-boost-telltale').textContent).toBe('BOOST');
    expect(screen.queryByTestId('car-gear-readout')).toBeNull();
    expect(screen.queryByTestId('car-integrity-readout')).toBeNull();
    expect(screen.queryByTestId('car-repair-btn')).toBeNull();
    const dismountBtn = screen.getByTestId('motorcycle-dismount-btn');
    expect(dismountBtn.textContent).toContain('Turun');
    expect(dismountBtn.className).toContain('min-h-[40px]');
    expect(dismountBtn.querySelector('kbd')).toBeNull();
  });
});
