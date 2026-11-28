import { ImageResponse } from 'next/og';
import { BRAND_LOGO_DATA_URI } from '../lib/brand-logo';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

/** Renders the 32x32 PNG app icon using the official PactFlow PK shield-ribbon mark. */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img src={BRAND_LOGO_DATA_URI} width={32} height={32} alt="" style={{ width: 32, height: 32 }} />
      </div>
    ),
    { ...size },
  );
}
