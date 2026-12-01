import { useEffect, useState } from 'react';
import { useLabStore, type TouchControlsMode } from '../store';

export interface MobileLayoutSnapshot {
  viewportWidth: number;
  viewportHeight: number;
  isTouchDevice: boolean;
  isCompactViewport: boolean;
  isPortrait: boolean;
  isLandscapePhone: boolean;
}

export interface MobileLayoutState extends MobileLayoutSnapshot {
  isMobilePhone: boolean;
  showTouchControls: boolean;
  touchControlsMode: TouchControlsMode;
}

const MOBILE_PHONE_UA_RE =
  /Android.*Mobile|iPhone|iPod|Windows Phone|IEMobile|Opera Mini|BlackBerry|Mobile Safari/i;

export function isMobilePhoneDevice(
  snapshot: Pick<
    MobileLayoutSnapshot,
    'viewportWidth' | 'viewportHeight' | 'isCompactViewport' | 'isLandscapePhone'
  >,
  userAgent?: string
): boolean {
  const ua =
    userAgent !== undefined
      ? userAgent
      : typeof navigator !== 'undefined'
        ? navigator.userAgent
        : '';
  return MOBILE_PHONE_UA_RE.test(ua) || snapshot.isCompactViewport || snapshot.isLandscapePhone;
}

export function detectMobileLayoutSnapshot(): MobileLayoutSnapshot {
  if (typeof window === 'undefined') {
    return {
      viewportWidth: 1280,
      viewportHeight: 720,
      isTouchDevice: false,
      isCompactViewport: false,
      isPortrait: false,
      isLandscapePhone: false,
    };
  }

  const viewportWidth = window.innerWidth || 1280;
  const viewportHeight = window.innerHeight || 720;
  const coarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
  const maxTouchPoints =
    typeof navigator !== 'undefined' && typeof navigator.maxTouchPoints === 'number'
      ? navigator.maxTouchPoints
      : 0;
  const isTouchDevice = coarsePointer || maxTouchPoints > 0;
  const isPortrait = viewportHeight > viewportWidth;
  const isLandscapePhone = viewportWidth > viewportHeight && viewportHeight < 540;
  const isCompactViewport = viewportWidth < 768 || viewportHeight < 520;

  return {
    viewportWidth,
    viewportHeight,
    isTouchDevice,
    isCompactViewport,
    isPortrait,
    isLandscapePhone,
  };
}

export function resolveShowTouchControls(
  snapshot: MobileLayoutSnapshot,
  mode: TouchControlsMode
): boolean {
  if (mode === 'ON') return true;
  if (mode === 'OFF') return false;
  return (
    snapshot.isTouchDevice ||
    snapshot.viewportWidth <= 640 ||
    (snapshot.viewportWidth <= 920 && snapshot.viewportHeight <= 500)
  );
}

export function useMobileLayout(): MobileLayoutState {
  const touchControlsMode = useLabStore((s) => s.touchControlsMode);
  const [snapshot, setSnapshot] = useState<MobileLayoutSnapshot>(() =>
    detectMobileLayoutSnapshot()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const refresh = () => {
      setSnapshot((prev) => {
        const next = detectMobileLayoutSnapshot();
        if (
          prev.viewportWidth === next.viewportWidth &&
          prev.viewportHeight === next.viewportHeight &&
          prev.isTouchDevice === next.isTouchDevice &&
          prev.isCompactViewport === next.isCompactViewport &&
          prev.isPortrait === next.isPortrait &&
          prev.isLandscapePhone === next.isLandscapePhone
        ) {
          return prev;
        }
        return next;
      });
    };

    window.addEventListener('resize', refresh);
    window.addEventListener('orientationchange', refresh);

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', refresh);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(refresh);
      }
    }

    refresh();

    return () => {
      window.removeEventListener('resize', refresh);
      window.removeEventListener('orientationchange', refresh);
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', refresh);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(refresh);
        }
      }
    };
  }, []);

  return {
    ...snapshot,
    isMobilePhone: isMobilePhoneDevice(snapshot),
    touchControlsMode,
    showTouchControls: resolveShowTouchControls(snapshot, touchControlsMode),
  };
}
