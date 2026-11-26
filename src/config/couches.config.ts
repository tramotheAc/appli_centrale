/**
 * Fonds de plan et référentiels externes — repris d'OùKilEst (tramotheAc/sig, src/config/layers.config.ts).
 * On ne réinvente rien : mêmes services, mêmes couches IGN, mêmes fiches sources.
 */
export interface SourceMeta {
  source: string;
  endpoint: string;
  licence?: string;
  note?: string;
}

const IGN_WMTS = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
export const ign = (layer: string, format = 'image/png', style = 'normal') =>
  `${IGN_WMTS}&LAYER=${layer}&STYLE=${encodeURIComponent(style)}&FORMAT=${format}`;
const IGN_ATTR = '© IGN – Géoplateforme';
const OFM_ATTR = '© OpenFreeMap © OpenMapTiles © contributeurs OpenStreetMap';

export interface BasemapDef {
  id: string;
  label: string;
  tiles: string[];
  attribution: string;
  maxzoom: number;
  paint?: Record<string, number>;
  /** Fond uni : la couleur est lue dans la charte (--surface-2) au moment de l'affichage. */
  uni?: boolean;
  /** Style vectoriel MapLibre (OpenFreeMap) à la place des tuiles raster. */
  style?: string;
  meta: SourceMeta;
}

export const basemaps: BasemapDef[] = [
  {
    id: 'plan',
    label: 'Plan IGN',
    tiles: [ign('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2')],
    attribution: IGN_ATTR,
    maxzoom: 19,
    meta: { source: 'IGN – Plan IGN v2', endpoint: 'data.geopf.fr/wmts — GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', licence: 'Licence Ouverte Etalab 2.0' },
  },
  {
    id: 'plan-nb',
    label: 'Plan IGN gris',
    tiles: [ign('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2')],
    attribution: IGN_ATTR,
    maxzoom: 19,
    paint: { 'raster-saturation': -1, 'raster-contrast': 0.05 },
    meta: { source: 'IGN – Plan IGN v2 (désaturé côté client)', endpoint: 'data.geopf.fr/wmts — GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', licence: 'Licence Ouverte Etalab 2.0' },
  },
  {
    id: 'ortho',
    label: 'Photographies aériennes',
    tiles: [ign('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg')],
    attribution: IGN_ATTR,
    maxzoom: 20,
    meta: { source: 'IGN – BD ORTHO®', endpoint: 'data.geopf.fr/wmts — ORTHOIMAGERY.ORTHOPHOTOS', licence: 'Licence Ouverte Etalab 2.0' },
  },
  {
    id: 'osm',
    label: 'OpenStreetMap',
    tiles: [],
    style: 'https://tiles.openfreemap.org/styles/bright',
    attribution: OFM_ATTR,
    maxzoom: 22,
    meta: { source: 'OpenFreeMap – style OSM Bright', endpoint: 'tiles.openfreemap.org/styles/bright', licence: 'ODbL (données OSM)' },
  },
  {
    id: 'positron',
    label: 'Positron',
    tiles: [],
    style: 'https://tiles.openfreemap.org/styles/positron',
    attribution: OFM_ATTR,
    maxzoom: 22,
    meta: { source: 'OpenFreeMap – style Positron', endpoint: 'tiles.openfreemap.org/styles/positron', licence: 'ODbL (données OSM)' },
  },
  {
    id: 'sombre',
    label: 'Sombre',
    tiles: [],
    style: 'https://tiles.openfreemap.org/styles/dark',
    attribution: OFM_ATTR,
    maxzoom: 22,
    meta: { source: 'OpenFreeMap – style Dark Matter', endpoint: 'tiles.openfreemap.org/styles/dark', licence: 'ODbL (données OSM)' },
  },
  {
    id: 'aucun',
    label: 'Aucun fond',
    tiles: [],
    uni: true,
    attribution: '',
    maxzoom: 22,
    meta: { source: 'Aucun (fond uni de la charte)', endpoint: '—' },
  },
];

/** Référentiels externes (mêmes définitions qu'OùKilEst). */
export const referentielsExternes = {
  cadastre: {
    label: 'Parcelles cadastrales',
    tiles: [ign('CADASTRALPARCELS.PARCELLAIRE_EXPRESS', 'image/png', 'PCI vecteur')],
    minzoom: 15,
    meta: { source: 'IGN / DGFiP – Parcellaire Express (PCI)', endpoint: 'data.geopf.fr/wmts — CADASTRALPARCELS.PARCELLAIRE_EXPRESS', licence: 'Licence Ouverte Etalab 2.0' },
  },
  qpv: {
    label: 'Quartiers prioritaires (QPV)',
    url: `${import.meta.env.BASE_URL}referentiels/qpv.geojson`,
    meta: {
      source: 'ANCT – QPV 2024 (décret n° 2023-1314), fichier d’OùKilEst reprojeté en WGS84',
      endpoint: '/referentiels/qpv.geojson',
      licence: 'Licence Ouverte Etalab 2.0',
      note: 'Flux ANCT direct à brancher (adresse à confirmer) : remplacer uniquement cette entrée.',
    },
  },
} as const;
