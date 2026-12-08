/**
 * Resolves static assets under `public/` relative to Vite's configured `base`
 * so the app runs cleanly both at `/` (local dev) and `/Casino/` (GitHub Pages).
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${path.replace(/^\/+/, '')}`;
}

export const DRACO_DECODER_PATH = assetUrl('draco/');
