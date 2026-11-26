/** Petits calculs géographiques (repris de l'esprit de sig/src/geo/spatial.ts). */
import type { Feature, Geometry } from 'geojson';

export type LngLat = [number, number];

/** Distance en mètres (formule de haversine). */
export function haversine(a: LngLat, b: LngLat): number {
  const R = 6371008.8, rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad, dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const longueur = (pts: LngLat[]) => pts.slice(1).reduce((s, p, i) => s + haversine(pts[i], p), 0);

export const fmtDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km`);

export function emprise(points: LngLat[]): [LngLat, LngLat] | null {
  if (!points.length) return null;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of points) {
    if (x < x1) x1 = x;
    if (x > x2) x2 = x;
    if (y < y1) y1 = y;
    if (y > y2) y2 = y;
  }
  return [[x1, y1], [x2, y2]];
}

export function empriseGeom(g: Geometry): [LngLat, LngLat] | null {
  const pts: LngLat[] = [];
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') pts.push(c as LngLat);
    else if (Array.isArray(c)) c.forEach(walk);
  };
  walk((g as { coordinates?: unknown }).coordinates);
  return emprise(pts);
}

export const pointFeature = (lon: number, lat: number, properties: Record<string, unknown>): Feature => ({
  type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties,
});
