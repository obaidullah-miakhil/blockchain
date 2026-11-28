'use client';

import { useSyncExternalStore } from 'react';

const PR = (n: number) => `https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/${n}`;
const KEY = 'pactflow.guide.hidden';

const STEPS = [
  {
    n: '01',
    t: 'Unlock with Face ID',
    d: 'Tap “Create my passkey” in Client. No crypto wallet, seed phrase, or sign-up password needed — your device handles security.',
  },
  {
    n: '02',
    t: 'Lock free test dollars',
    d: 'Pick $200 or $5,000 of play-money test USDC and lock it with your project checklist. Zero gas fees.',
  },
  {
    n: '03',
    t: 'Let AI inspect the code',
    d: 'Switch to Freelancer, tap “PR #1”, and submit. AI grades every requirement and pays automatically under $1,000.',
  },
  {
    n: '04',
    t: 'Watch safety guards work',
    d: 'For $1,000+, confirm payment in the Ledger with Face ID — or test “PR #3” to watch AI block a sneaky cheat attempt.',
  },
];

const listeners = new Set<() => void>();

function getGuideHidden(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function subscribeGuide(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function setGuideHidden(next: boolean) {
  try {
    localStorage.setItem(KEY, next ? '1' : '0');
  } catch {
    /* ignore blocked storage */
  }
  listeners.forEach((cb) => cb());
}

/** Architectural 4-step walkthrough banner with smooth collapse persistence. */
export function JudgeGuide() {
  const hidden = useSyncExternalStore(subscribeGuide, getGuideHidden, () => true);

  if (hidden) {
    return (
      <div className="mx-auto mt-3 w-full max-w-7xl px-4">
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setGuideHidden(false)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
        >
          <span>Show “Try it in 90 seconds”</span>
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Try it in 90 seconds guide" className="pf-enter mx-auto mt-4 w-full max-w-7xl px-4">
      <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 p-3.5 shadow-xs sm:p-4 dark:border-emerald-400/20 dark:from-emerald-950/35 dark:via-[#0d1513] dark:to-[#0d1513]">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white dark:bg-emerald-500 dark:text-zinc-950">
            Beginner Guide
          </span>
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">Try it in 90 seconds — no wallet required</h2>
          <span className="text-xs text-zinc-600 dark:text-zinc-400">Free test USDC play money · works on phone or laptop</span>
          <button
            type="button"
            aria-expanded={true}
            onClick={() => setGuideHidden(true)}
            className="ml-auto cursor-pointer rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/10"
          >
            Hide
          </button>
        </div>

        <ol className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li
              key={s.t}
              className="flex w-[80%] shrink-0 snap-start flex-col rounded-xl border border-zinc-200/80 bg-white/90 p-3 shadow-2xs sm:w-auto dark:border-white/10 dark:bg-white/[0.04]"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {s.n}
                </span>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{s.t}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{s.d}</p>
            </li>
          ))}
        </ol>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300">
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">Demo PRs:</span>
          <a className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 dark:text-emerald-400" href={PR(1)} target="_blank" rel="noreferrer">
            #1 meets the spec
          </a>
          <a className="font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950 dark:text-zinc-300" href={PR(2)} target="_blank" rel="noreferrer">
            #2 no tests
          </a>
          <a className="font-medium text-amber-700 underline underline-offset-2 hover:text-amber-800 dark:text-amber-300" href={PR(3)} target="_blank" rel="noreferrer">
            #3 hidden injection
          </a>
          <span className="text-zinc-500 dark:text-zinc-400">Every on-chain step links to Snowtrace.</span>
        </div>

        <details className="mt-3 rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-2 text-xs text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
          <summary className="cursor-pointer font-semibold text-zinc-900 dark:text-zinc-100">New to Web3? What do these words mean?</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <div>
              <b>Test USDC (tUSDC):</b> Practice dollars ($1 = 1 tUSDC) with zero real-world cost.
            </div>
            <div>
              <b>Passkey / Face ID:</b> Your device fingerprint or face acts as your signature — no passwords or wallets.
            </div>
            <div>
              <b>Escrow &amp; AI Check:</b> Funds stay safely locked until requirements pass; if code fails, money never leaves.
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
