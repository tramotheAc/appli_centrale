// Repris d'OùKilEst (tramotheAc/sig@5bf3167, src/map/basemap.ts). Adapté : fond uni lu dans la charte.
import type { LayerSpecification, Map as MlMap, SourceSpecification, StyleSpecification } from 'maplibre-gl';
import { appConfig } from '../../config/app.config';
import { basemaps } from '../../config/couches.config';
import { jeton } from '../../ui/jetons';

export const BASEMAP_LAYER = 'basemap';
/** Préfixe des sources / couches / sprite issus d'un style vectoriel. */
const VT = 'bm-';

const styleCache = new Map<string, Promise<StyleSpecification>>();
/** Jeton : seul le dernier fond demandé est appliqué (chargements asynchrones). */
const tokens = new WeakMap<MlMap, number>();

function isBasemapLayer(id: string) {
  return id === BASEMAP_LAYER || id.startsWith(VT);
}

function clear(map: MlMap) {
  for (const l of [...map.getStyle().layers]) if (isBasemapLayer(l.id)) map.removeLayer(l.id);
  for (const s of Object.keys(map.getStyle().sources)) if (isBasemapLayer(s)) map.removeSource(s);
  try {
    if (map.getSprite().some((s) => s.id === 'bm')) map.removeSprite('bm');
  } catch {
    /* sprite absent */
  }
}

function addUni(map: MlMap, before: string | undefined) {
  map.addLayer({ id: BASEMAP_LAYER, type: 'background', paint: { 'background-color': jeton('--surface-2') } }, before);
}

/** Applique un fond ; renvoie false si le service n'a pas répondu (un fond uni est alors posé). */
export async function applyBasemap(map: MlMap, id: string): Promise<boolean> {
  const def = basemaps.find((b) => b.id === id) ?? basemaps[0];
  const token = (tokens.get(map) ?? 0) + 1;
  tokens.set(map, token);
  const firstLayer = () => map.getStyle().layers.find((l) => !isBasemapLayer(l.id))?.id;

  if (def.style) {
    let style: StyleSpecification;
    try {
      if (!styleCache.has(def.style)) {
        styleCache.set(
          def.style,
          fetch(def.style).then((r) => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.json();
          }),
        );
      }
      style = await styleCache.get(def.style)!;
    } catch (e) {
      styleCache.delete(def.style);
      console.warn('Style vectoriel indisponible', def.style, e);
      if (tokens.get(map) !== token) return false;
      clear(map);
      addUni(map, firstLayer());
      return false;
    }
    if (tokens.get(map) !== token) return true;
    clear(map);
    addVectorStyle(map, style, def.attribution, firstLayer());
    return true;
  }

  clear(map);
  if (def.uni || !def.tiles.length) {
    addUni(map, firstLayer());
    return true;
  }
  map.addSource(BASEMAP_LAYER, { type: 'raster', tiles: def.tiles, tileSize: 256, maxzoom: def.maxzoom, attribution: def.attribution });
  map.addLayer({ id: BASEMAP_LAYER, type: 'raster', source: BASEMAP_LAYER, paint: { 'raster-fade-duration': 150, ...(def.paint ?? {}) } }, firstLayer());
  return true;
}

/** Recolore le fond uni après un changement de thème clair / sombre. */
export function refreshUni(map: MlMap) {
  if (map.getLayer(BASEMAP_LAYER)?.type === 'background') map.setPaintProperty(BASEMAP_LAYER, 'background-color', jeton('--surface-2'));
}

/**
 * Insère un style MapLibre complet SOUS les couches métier : sources et couches préfixées,
 * sprite nommé « bm », polices remplacées par celles de l'application (un seul serveur de glyphes).
 */
function addVectorStyle(map: MlMap, style: StyleSpecification, attribution: string, before: string | undefined) {
  for (const [sid, src] of Object.entries(style.sources)) {
    const s = { ...src } as SourceSpecification & { attribution?: string };
    if (!s.attribution && attribution) s.attribution = attribution;
    map.addSource(VT + sid, s);
  }
  const sprite = typeof style.sprite === 'string' ? style.sprite : Array.isArray(style.sprite) ? style.sprite[0]?.url : undefined;
  if (sprite) {
    try {
      map.addSprite('bm', sprite);
    } catch {
      /* sprite déjà présent */
    }
  }
  for (const layer of style.layers) {
    const l = structuredClone(layer) as LayerSpecification & { source?: string; layout?: Record<string, unknown>; paint?: Record<string, unknown> };
    l.id = VT + l.id;
    if (l.source) l.source = VT + l.source;
    if (l.layout) {
      const font = l.layout['text-font'];
      if (Array.isArray(font) && font.every((f) => typeof f === 'string')) {
        l.layout['text-font'] = [...(font.some((f) => /bold/i.test(f)) ? appConfig.fonts.bold : appConfig.fonts.regular)];
      }
      if (l.layout['icon-image'] !== undefined) l.layout['icon-image'] = spriteRef(l.layout['icon-image']);
    }
    if (l.paint) {
      for (const k of ['fill-pattern', 'line-pattern', 'fill-extrusion-pattern', 'background-pattern']) {
        if (l.paint[k] !== undefined) l.paint[k] = spriteRef(l.paint[k]);
      }
    }
    try {
      map.addLayer(l, before);
    } catch (e) {
      console.warn('Couche de fond ignorée', l.id, e);
    }
  }
}

/** Référence d'image vers le sprite nommé « bm » (chaînes, jetons {champ} ou expressions). */
function spriteRef(v: unknown): unknown {
  if (typeof v === 'string') return v ? `bm:${v}` : v;
  if (Array.isArray(v)) return ['concat', 'bm:', ['to-string', v]];
  return v;
}
