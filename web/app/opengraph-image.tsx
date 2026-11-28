import { ImageResponse } from 'next/og';
import { SocialCard } from './components/SocialCard';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'PactFlow PK — AI-verified milestone escrow on Avalanche Fuji';

/** Generates the 1200x630 PNG OpenGraph link preview image. */
export default function OpenGraphImage() {
  return new ImageResponse(<SocialCard />, { ...size });
}
