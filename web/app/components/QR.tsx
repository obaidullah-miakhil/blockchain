'use client';
// Footer QR code (playbook P8) so judges can open the production URL on their phones.
import QRCode from 'qrcode';

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://pactflow-pk.vercel.app';

export function QR({ url = APP_URL, size = 112 }: { url?: string; size?: number }) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const n = modules.size;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules.get(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return (
    <svg viewBox={`0 0 ${n + 4} ${n + 4}`} width={size} height={size} role="img" aria-label={`QR code for ${url}`} className="rounded bg-white" shapeRendering="crispEdges">
      <path d={d} fill="#000" />
    </svg>
  );
}
