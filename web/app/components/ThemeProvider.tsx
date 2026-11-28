'use client';

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'pactflow.theme';

type ThemeSnapshot = {
  mode: ThemeMode;
  systemDark: boolean;
  mounted: boolean;
};

const SERVER_SNAPSHOT: ThemeSnapshot = { mode: 'system', systemDark: false, mounted: false };
const listeners = new Set<() => void>();
let cachedMode: ThemeMode = 'system';
let cachedSystemDark = false;
let cachedMounted = false;
let cachedSnapshot: ThemeSnapshot = SERVER_SNAPSHOT;

function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system';
  } catch {
    return 'system';
  }
}

function readSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyThemeToDom(resolved: ResolvedTheme, mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.dataset.theme = resolved;
  root.dataset.themeMode = mode;
  root.style.colorScheme = resolved;
}

function refreshSnapshot() {
  cachedMode = readStoredMode();
  cachedSystemDark = readSystemDark();
  cachedMounted = true;
  cachedSnapshot = { mode: cachedMode, systemDark: cachedSystemDark, mounted: true };
  applyThemeToDom(resolve(cachedMode, cachedSystemDark), cachedMode);
}

function resolve(mode: ThemeMode, systemDark: boolean): ResolvedTheme {
  return mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
}

function subscribe(cb: () => void) {
  if (listeners.size === 0 && typeof window !== 'undefined') {
    refreshSnapshot();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMq = () => {
      refreshSnapshot();
      listeners.forEach((l) => l());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        refreshSnapshot();
        listeners.forEach((l) => l());
      }
    };
    mq.addEventListener('change', onMq);
    window.addEventListener('storage', onStorage);
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): ThemeSnapshot {
  if (typeof window !== 'undefined' && !cachedMounted) {
    refreshSnapshot();
  }
  return cachedSnapshot;
}

function getServerSnapshot(): ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

type ThemeCtx = {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  mounted: boolean;
  setMode: (mode: ThemeMode) => void;
};

const Ctx = createContext<ThemeCtx>({
  mode: 'system',
  resolved: 'light',
  mounted: false,
  setMode: () => {},
});

/** Provides reactive System / Light / Dark theme state synced with OS preferences and localStorage. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const resolved = resolve(snap.mode, snap.systemDark);

  useEffect(() => {
    applyThemeToDom(resolved, snap.mode);
    document.documentElement.classList.add('pf-theme-ready');
  }, [resolved, snap.mode]);

  const setMode = useCallback((next: ThemeMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore blocked storage */
    }
    cachedMode = next;
    cachedSystemDark = readSystemDark();
    cachedMounted = true;
    cachedSnapshot = { mode: next, systemDark: cachedSystemDark, mounted: true };
    applyThemeToDom(resolve(next, cachedSystemDark), next);
    listeners.forEach((l) => l());
  }, []);

  return <Ctx.Provider value={{ mode: snap.mode, resolved, mounted: snap.mounted, setMode }}>{children}</Ctx.Provider>;
}

export function useTheme() {
  return useContext(Ctx);
}

const OPTIONS: { id: ThemeMode; label: string; short: string }[] = [
  { id: 'system', label: 'System theme (automatic)', short: 'Auto' },
  { id: 'light', label: 'Light theme', short: 'Light' },
  { id: 'dark', label: 'Dark theme', short: 'Dark' },
];

function ThemeIcon({ id }: { id: ThemeMode }) {
  if (id === 'system') {
    return (
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <rect x="2.5" y="3.5" width="15" height="10" rx="2" />
        <path d="M7 16.5h6M10 13.5v3" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'light') {
    return (
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <circle cx="10" cy="10" r="3.5" />
        <path d="M10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1.1 1.1M14.2 14.2l1.1 1.1M15.3 4.7l-1.1 1.1M5.8 14.2l-1.1 1.1" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="M16.2 12.6A6.8 6.8 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8z" strokeLinejoin="round" />
    </svg>
  );
}

/** Accessible 3-way segmented pill allowing Auto (System), Light, and Dark theme selection. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { mode, mounted, setMode } = useTheme();
  const active = mounted ? mode : 'system';

  return (
    <div
      role="group"
      aria-label="Theme mode"
      className="inline-flex items-center rounded-xl border border-zinc-200/90 bg-zinc-100/90 p-0.5 shadow-2xs dark:border-white/10 dark:bg-white/[0.06]"
    >
      {OPTIONS.map((opt) => {
        const selected = active === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            aria-label={opt.label}
            aria-pressed={selected}
            title={opt.label}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg font-medium transition-all ${
              compact ? 'px-2 py-1.5 text-xs' : 'px-2.5 py-1 text-xs'
            } ${
              selected
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-1 dark:ring-emerald-400/35'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <ThemeIcon id={opt.id} />
            {!compact && <span>{opt.short}</span>}
          </button>
        );
      })}
    </div>
  );
}
