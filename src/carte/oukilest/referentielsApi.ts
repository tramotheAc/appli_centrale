// Repris d'OùKilEst (tramotheAc/sig@5bf3167, src/data/referentiels/geoApi.ts et geocodage.ts).
// Adapté : types locaux, contours par EPCI en plus du département.
import type { FeatureCollection } from 'geojson';
import { appConfig } from '../../config/app.config';
import { fetchCached } from './http';

const API = appConfig.services.geoApi;

/** Contours des communes d'un département (nom, code INSEE, population). */
export function fetchCommuneContours(dep: string): Promise<FeatureCollection> {
  return fetchCached<FeatureCollection>(`${API}/departements/${dep}/communes?format=geojson&geometry=contour&fields=nom,code,population,codeEpci`);
}

/** Contours des communes d'un EPCI : l'adresse type du cahier des charges. */
export function fetchCommuneContoursEpci(codeEpci: string): Promise<FeatureCollection> {
  return fetchCached<FeatureCollection>(`${API}/communes?codeEpci=${encodeURIComponent(codeEpci)}&format=geojson&geometry=contour&fields=nom,code,population`);
}

export interface AdresseTrouvee {
  id: string;
  label: string;
  context?: string;
  lon: number;
  lat: number;
}

interface BanFeature {
  geometry: { coordinates: [number, number] };
  properties: { id: string; label: string; context?: string; citycode?: string };
}

const territoire = new Set(['22', '29', '35', '44', '56']);

/** Géocodage BAN (Géoplateforme IGN), adresses du territoire du bailleur en premier. */
export async function geocode(query: string): Promise<AdresseTrouvee[]> {
  if (query.trim().length < 3) return [];
  const url = `${appConfig.services.geocodage}/search?q=${encodeURIComponent(query)}&limit=8&index=address`;
  const res = await fetchCached<{ features: BanFeature[] }>(url);
  const feats = [...res.features].sort(
    (a, b) => Number(territoire.has(b.properties.citycode?.slice(0, 2) ?? '')) - Number(territoire.has(a.properties.citycode?.slice(0, 2) ?? '')),
  );
  return feats.slice(0, 6).map((f) => ({
    id: f.properties.id,
    label: f.properties.label,
    context: f.properties.context,
    lon: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
  }));
}
