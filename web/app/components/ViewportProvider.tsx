'use client';

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';

export type MobilePane = 'all' | 'settle' | 'ledger' | 'compare';

type ViewportSnapshot = {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouch: boolean;
  device: 'mobile' | 'desktop';
  width: number;
};

const SERVER_VIEWPORT: ViewportSnapshot = {
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  isTouch: false,
  device: 'desktop',
  width: 1280,
};

let currentSnapshot: ViewportSnapshot = SERVER_VIEWPORT;
const listeners = new Set<() => void>();
let bound = false;

function computeViewport(): ViewportSnapshot {
  if (typeof window === 'undefined') return SERVER_VIEWPORT;
  const w = window.innerWidth;
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isMobile = w < 768 || (uaMobile && w < 900);
  const isTablet = w >= 768 && w < 1280;
  const isDesktop = w >= 1280;
  return {
    isMobile,
    isTablet,
    isDesktop,
    isTouch: coarse || uaMobile,
    device: isMobile ? 'mobile' : 'desktop',
    width: w,
  };
}

function sameSnapshot(a: ViewportSnapshot, b: ViewportSnapshot) {
  return (
    a.isMobile === b.isMobile &&
    a.isTablet === b.isTablet &&
    a.isDesktop === b.isDesktop &&
    a.isTouch === b.isTouch &&
    a.width === b.width
  );
}

function syncViewport() {
  const next = computeViewport();
  if (!sameSnapshot(currentSnapshot, next)) {
    currentSnapshot = next;
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.device = next.device;
      document.documentElement.dataset.coarse = String(next.isTouch);
    }
    listeners.forEach((cb) => cb());
  }
}

function subscribe(cb: () => void) {
  if (!bound && typeof window !== 'undefined') {
    bound = true;
    currentSnapshot = computeViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('orientationchange', syncViewport, { passive: true });
    window.matchMedia('(max-width: 767px)').addEventListener('change', syncViewport);
    window.matchMedia('(pointer: coarse)').addEventListener('change', syncViewport);
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot() {
  if (typeof window !== 'undefined' && currentSnapshot === SERVER_VIEWPORT) {
    currentSnapshot = computeViewport();
  }
  return currentSnapshot;
}

function getServerSnapshot() {
  return SERVER_VIEWPORT;
}

type ViewportCtx = ViewportSnapshot & {
  mobilePane: MobilePane;
  setMobilePane: (pane: MobilePane) => void;
};

const Ctx = createContext<ViewportCtx>({
  ...SERVER_VIEWPORT,
  mobilePane: 'all',
  setMobilePane: () => {},
});

/** Detects mobile/tablet/desktop geometry and pointer capability, exposing active mobile pane controls. */
export function ViewportProvider({ children }: { children: React.ReactNode }) {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [mobilePane, setMobilePaneState] = useState<MobilePane>('all');

  useEffect(() => {
    document.documentElement.dataset.device = snap.device;
    document.documentElement.dataset.coarse = String(snap.isTouch);
  }, [snap.device, snap.isTouch]);

  const setMobilePane = useCallback((pane: MobilePane) => {
    setMobilePaneState(pane);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <Ctx.Provider value={{ ...snap, mobilePane, setMobilePane }}>
      {children}
    </Ctx.Provider>
  );
}

export function useViewport() {
  return useContext(Ctx);
}
