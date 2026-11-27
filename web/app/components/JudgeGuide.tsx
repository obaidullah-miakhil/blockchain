'use client';
// Judge self-serve mode (playbook P9 step 2): "Try it in 90 seconds".
import { useEffect, useState } from 'react';

const PR = (n: number) => `https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/${n}`;
const KEY = 'pactflow.guide.hidden';

const STEPS = [
  { t: 'Fund an escrow with Face ID', d: 'Client tab → create your passkey, then fund any amount from $10 to $10,000 of test USDC. No wallet, no gas: we sponsor it.' },
  { t: 'Audit the freelancer’s work', d: 'Freelancer tab → pick “PR #1” → Submit. Gemini scores each acceptance criterion and the verdict is written on Avalanche.' },
  { t: 'Release with Face ID', d: 'Under $1,000 an AI pass pays out automatically. From $1,000 up, tap “Release payment with Face ID” in the ledger.' },
  { t: 'Try to fool it', d: 'Fund another escrow and submit “PR #3”: its hidden instruction to the AI is caught, and the money stays in escrow.' },
];

export function JudgeGuide() {
  const [hidden, setHidden] = useState(true);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { setHidden(localStorage.getItem(KEY) === '1'); } catch { setHidden(false); } }, []);
  const hide = (v: boolean) => { setHidden(v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* ignore */ } };

  if (hidden) {
    return (
      <div className="mx-auto mt-4 w-full max-w-7xl px-4">
        <button type="button" aria-expanded={false} onClick={() => hide(false)} className="cursor-pointer text-xs text-emerald-700 underline dark:text-emerald-400">Show “Try it in 90 seconds”</button>
      </div>
    );
  }
  return (
    <section aria-label="Try it in 90 seconds guide" className="mx-auto mt-3 w-full max-w-7xl px-4">
      <div className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-3 shadow-xs dark:border-emerald-800 dark:bg-emerald-950/35">
        <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Try it in 90 seconds</h2>
          <span className="text-xs text-zinc-700 dark:text-zinc-300">Avalanche Fuji testnet · test USDC only · works on your phone</span>
          <button type="button" aria-expanded={true} onClick={() => hide(true)} className="ml-auto cursor-pointer text-xs font-medium text-zinc-700 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">Hide</button>
        </div>
        <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-xl border border-emerald-200/70 bg-white p-2.5 text-sm shadow-2xs dark:border-emerald-900/60 dark:bg-zinc-900">
              <div className="font-semibold text-zinc-900 dark:text-zinc-100"><span className="mr-1 text-emerald-700 dark:text-emerald-400">{i + 1}.</span>{s.t}</div>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{s.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300">
          Demo PRs: <a className="underline hover:text-zinc-950 dark:hover:text-white" href={PR(1)} target="_blank" rel="noreferrer">#1 meets the spec</a> ·{' '}
          <a className="underline hover:text-zinc-950 dark:hover:text-white" href={PR(2)} target="_blank" rel="noreferrer">#2 no tests</a> ·{' '}
          <a className="underline hover:text-zinc-950 dark:hover:text-white" href={PR(3)} target="_blank" rel="noreferrer">#3 hidden injection</a>. Every on-chain step links to Snowtrace.
        </p>
      </div>
    </section>
  );
}
