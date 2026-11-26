/**
 * Moteur cartographique (MapLibre GL, comme OùKilEst). Il ne connaît ni React ni le store :
 * il reçoit un état, l'affiche, et signale les clics, survols et sélections par des rappels.
 *
 * Les couleurs sont lues dans les jetons de la charte au moment du rendu, et relues après un
 * changement de thème clair / sombre (MapLibre ne comprend pas var(--…)).
 */
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { type ExpressionSpecification, type FeatureIdentifier, type GeoJSONSource, type MapGeoJSONFeature, type Map as MlMap, type MapMouseEvent } from 'maplibre-gl';
import type { Feature, FeatureCollection } from 'geojson';
import { appConfig } from '../config/app.config';
import { referentielsExternes } from '../config/couches.config';
import type { Portee } from '../domaine/perimetre';
import type { Cible, CoucheId, Contexte, OutilCarte, Referentiel } from '../domaine/types';
import type { IndicateurCarte } from '../ports/RapportPort';
import { jeton, rampe, serie } from '../ui/jetons';
import { reducedMotion } from '../ui/mouvement';
import { applyBasemap, refreshUni } from './oukilest/basemap';
import { emprise, empriseGeom, fmtDistance, longueur, pointFeature, type LngLat } from './geometrie';

/**
 * Version « fichier unique » (npm run build:html) : le worker et les QPV sont embarqués dans
 * la page et exposés ici, car un fichier ouvert en file:// ne peut rien charger à côté de lui.
 */
const embarque = (globalThis as { __BENTO_EMBARQUE__?: { worker?: string; qpv?: FeatureCollection } }).__BENTO_EMBARQUE__;

// Worker MapLibre empaqueté explicitement (compatible dev + build), comme dans OùKilEst.
maplibregl.setWorkerUrl(embarque?.worker ?? maplibreWorkerUrl);

const VIDE: FeatureCollection = { type: 'FeatureCollection', features: [] };
const INTERACTIVES = ['chantiers', 'operations', 'residences', 'centres', 'communes-fond'];

export interface RappelsCarte {
  cliquer(c: Cible | null, lngLat: LngLat, objet?: { type: 'chantier' | 'operation'; id: string }): void;
  survoler(c?: Cible): void;
  selectionner(codes: string[]): void;
  coordonnees(ll?: LngLat): void;
  mesure(texte?: string): void;
}

export interface EtatCarte {
  ref: Referentiel;
  ctx: Contexte;
  portee: Portee;
  indicateur?: IndicateurCarte;
  outil: OutilCarte;
}

export class MoteurCarte {
  readonly map: MlMap;
  private pret: Promise<void>;
  private etat?: EtatCarte;
  private survolActuel?: FeatureIdentifier;
  private contoursCharges = false;
  private communesConnues = new Set<string>();
  private boite?: { depart: maplibregl.Point; debutLL: maplibregl.LngLat };
  private points: LngLat[] = [];
  private mesureFinie = false;
  private derniereCle = '';
  private bougeParUtilisateur = false;
  private popup?: maplibregl.Popup;
  /** Le panneau des couches est-il ouvert (pour cadrer à côté) ? */
  panneauOuvert = true;

  constructor(el: HTMLElement, private readonly rappels: RappelsCarte) {
    this.map = new maplibregl.Map({
      container: el,
      style: { version: 8, glyphs: appConfig.glyphs, sources: {}, layers: [] },
      bounds: appConfig.initialBounds,
      maxBounds: appConfig.maxBounds,
      attributionControl: { compact: true },
      doubleClickZoom: true,
      fadeDuration: reducedMotion() ? 0 : 200,
    });
    this.map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    this.map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 100 }), 'bottom-left');
    this.pret = new Promise((ok) => this.map.once('load', () => { this.installer(); ok(); }));
    this.map.on('dragstart', () => { this.bougeParUtilisateur = true; });
    this.map.on('zoomstart', (e) => { if ((e as unknown as { originalEvent?: Event }).originalEvent) this.bougeParUtilisateur = true; });
  }

  quandPret() {
    return this.pret;
  }

  /* ------------------------------------------------------------ installation */
  private installer() {
    const m = this.map;
    this.creerImages();
    m.addSource('cadastre', { type: 'raster', tiles: [...referentielsExternes.cadastre.tiles], tileSize: 256, minzoom: 0, maxzoom: 20 });
    m.addLayer({ id: 'cadastre', type: 'raster', source: 'cadastre', minzoom: referentielsExternes.cadastre.minzoom, layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.85 } });

    m.addSource('communes', { type: 'geojson', data: VIDE, promoteId: 'code' });
    m.addLayer({ id: 'communes-fond', type: 'fill', source: 'communes', paint: {} });
    m.addLayer({ id: 'communes-hachures', type: 'fill', source: 'communes', paint: { 'fill-pattern': 'hachure' } });
    m.addLayer({ id: 'communes-agences', type: 'fill', source: 'communes', layout: { visibility: 'none' }, paint: {} });
    m.addLayer({ id: 'communes-contour', type: 'line', source: 'communes', paint: {} });

    m.addSource('qpv', { type: 'geojson', data: embarque?.qpv ?? referentielsExternes.qpv.url });
    m.addLayer({ id: 'qpv-fond', type: 'fill', source: 'qpv', layout: { visibility: 'none' }, paint: {} });
    m.addLayer({ id: 'qpv-contour', type: 'line', source: 'qpv', layout: { visibility: 'none' }, paint: { 'line-dasharray': [2, 1.5], 'line-width': 1.4 } });

    m.addLayer({ id: 'communes-focus', type: 'line', source: 'communes', paint: {} });

    // Repli : une commune = son centre, quand geo.api.gouv.fr ne répond pas.
    m.addSource('centres', { type: 'geojson', data: VIDE, promoteId: 'insee' });
    m.addLayer({ id: 'centres', type: 'circle', source: 'centres', layout: { visibility: 'none' }, paint: {} });

    m.addSource('selection-rect', { type: 'geojson', data: VIDE });
    m.addLayer({ id: 'selection-rect-fond', type: 'fill', source: 'selection-rect', paint: {} });
    m.addLayer({ id: 'selection-rect-trait', type: 'line', source: 'selection-rect', paint: { 'line-width': 1.6, 'line-dasharray': [3, 2] } });

    m.addSource('residences', { type: 'geojson', data: VIDE, promoteId: 'code' });
    m.addLayer({ id: 'residences', type: 'circle', source: 'residences', paint: {} });

    m.addSource('chantiers', { type: 'geojson', data: VIDE, promoteId: 'id' });
    m.addLayer({ id: 'chantiers', type: 'symbol', source: 'chantiers', layout: { 'icon-image': 'losange', 'icon-allow-overlap': true, visibility: 'none' } });
    m.addSource('operations', { type: 'geojson', data: VIDE, promoteId: 'id' });
    m.addLayer({ id: 'operations', type: 'symbol', source: 'operations', layout: { 'icon-image': 'carre', 'icon-allow-overlap': true, visibility: 'none' } });

    m.addSource('secteurs', { type: 'geojson', data: VIDE });
    m.addLayer({
      id: 'secteurs-libelles', type: 'symbol', source: 'secteurs',
      layout: {
        visibility: 'none', 'text-font': [...appConfig.fonts.bold], 'text-size': 12, 'text-allow-overlap': false,
        'text-field': ['format', ['get', 'nom'], {}, '\n', {}, ['get', 'responsable'], { 'font-scale': 0.85, 'text-font': ['literal', [...appConfig.fonts.regular]] }],
      },
      paint: { 'text-halo-width': 1.6 },
    });

    m.addSource('mesure', { type: 'geojson', data: VIDE });
    m.addLayer({ id: 'mesure-trait', type: 'line', source: 'mesure', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-width': 2.2, 'line-dasharray': [2, 1.2] } });
    m.addLayer({ id: 'mesure-points', type: 'circle', source: 'mesure', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 4, 'circle-stroke-width': 2 } });

    m.addSource('recherche', { type: 'geojson', data: VIDE });
    m.addLayer({ id: 'recherche', type: 'circle', source: 'recherche', paint: { 'circle-radius': 8, 'circle-stroke-width': 3 } });

    this.appliquerCouleurs();
    this.brancherEvenements();
  }

  /** Pictogrammes dessinés à la volée dans les couleurs de la charte. */
  private creerImages() {
    const dessiner = (taille: number, f: (c: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas');
      c.width = c.height = taille * 2;
      const ctx = c.getContext('2d')!;
      ctx.scale(2, 2);
      f(ctx);
      return { width: taille * 2, height: taille * 2, data: new Uint8Array(ctx.getImageData(0, 0, taille * 2, taille * 2).data.buffer) };
    };
    const hachure = dessiner(8, (c) => {
      c.strokeStyle = jeton('--encre-tres-doux');
      c.globalAlpha = 0.7;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, 8); c.lineTo(8, 0); c.moveTo(-2, 2); c.lineTo(2, -2); c.moveTo(6, 10); c.lineTo(10, 6);
      c.stroke();
    });
    const losange = dessiner(16, (c) => {
      c.translate(8, 8); c.rotate(Math.PI / 4);
      c.fillStyle = jeton('--surface'); c.fillRect(-6, -6, 12, 12);
      c.fillStyle = jeton('--serie-6'); c.fillRect(-4.5, -4.5, 9, 9);
    });
    const carre = dessiner(16, (c) => {
      c.fillStyle = jeton('--surface'); c.fillRect(1.5, 1.5, 13, 13);
      c.fillStyle = jeton('--serie-9'); c.fillRect(3.5, 3.5, 9, 9);
    });
    for (const [nom, img] of [['hachure', hachure], ['losange', losange], ['carre', carre]] as const) {
      if (this.map.hasImage(nom)) this.map.updateImage(nom, img);
      else this.map.addImage(nom, img, { pixelRatio: 2 });
    }
  }

  /** Relit les jetons de la charte et repeint toutes les couches. */
  appliquerCouleurs() {
    const m = this.map;
    if (!m.getLayer('residences')) return;
    this.creerImages();
    refreshUni(m);
    const r = rampe(), gris = jeton('--bord-fort'), ambre = jeton('--ambre'), encre = jeton('--encre'), surface = jeton('--surface');
    const op = 0.66;
    const etat = (k: string, d = 0) => ['coalesce', ['feature-state', k], d] as ExpressionSpecification;
    m.setPaintProperty('communes-fond', 'fill-color', ['case',
      ['==', etat('scope'), 0], gris,
      ['<', etat('v', -1), 0], gris,
      ['interpolate', ['linear'], etat('v'), 0, r[0], 0.25, r[1], 0.5, r[2], 0.75, r[3], 1, r[4]]]);
    m.setPaintProperty('communes-fond', 'fill-opacity', ['case',
      ['<', etat('v', -1), 0], 0.08,
      ['==', etat('scope'), 0], 0.22, op]);
    m.setPaintProperty('communes-hachures', 'fill-opacity', ['case', ['==', etat('pat', 1), 0], 0.55, 0]);
    m.setPaintProperty('communes-agences', 'fill-color', ['match', ['to-number', etat('ag', -1)],
      ...Array.from({ length: 10 }, (_, i) => [i, serie(i)]).flat(), 'rgba(0,0,0,0)'] as unknown as ExpressionSpecification);
    m.setPaintProperty('communes-agences', 'fill-opacity', 0.32);
    m.setPaintProperty('communes-contour', 'line-color', ['case', ['boolean', ['feature-state', 'survol'], false], jeton('--chiffre'), jeton('--encre-tres-doux')]);
    m.setPaintProperty('communes-contour', 'line-width', ['case', ['boolean', ['feature-state', 'survol'], false], 2.2, 0.6]);
    m.setPaintProperty('communes-contour', 'line-opacity', ['case', ['boolean', ['feature-state', 'survol'], false], 1, 0.55]);
    m.setPaintProperty('communes-focus', 'line-color', ambre);
    m.setPaintProperty('communes-focus', 'line-width', 3);
    m.setPaintProperty('communes-focus', 'line-opacity', ['case', ['==', etat('focus'), 1], 1, 0]);

    m.setPaintProperty('qpv-fond', 'fill-color', jeton('--rouge'));
    m.setPaintProperty('qpv-fond', 'fill-opacity', 0.14);
    m.setPaintProperty('qpv-contour', 'line-color', jeton('--rouge'));

    m.setPaintProperty('centres', 'circle-color', m.getPaintProperty('communes-fond', 'fill-color') as ExpressionSpecification);
    m.setPaintProperty('centres', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 6, 6, 11, 16]);
    m.setPaintProperty('centres', 'circle-opacity', ['case', ['==', etat('scope'), 0], 0.35, 0.8]);
    m.setPaintProperty('centres', 'circle-stroke-color', ['case', ['==', etat('focus'), 1], ambre, surface]);
    m.setPaintProperty('centres', 'circle-stroke-width', ['case', ['==', etat('focus'), 1], 3, 1]);

    m.setPaintProperty('residences', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 6, ['*', ['get', 'r'], 0.4], 11, ['get', 'r'], 16, ['*', ['get', 'r'], 1.7]]);
    m.setPaintProperty('residences', 'circle-color', ['case', ['==', etat('sel'), 1], ambre, ['==', etat('scope'), 1], jeton('--chiffre'), jeton('--encre-tres-doux')]);
    m.setPaintProperty('residences', 'circle-opacity', ['case', ['==', etat('scope'), 1], 0.9, 0.3]);
    m.setPaintProperty('residences', 'circle-stroke-color', ['case', ['boolean', ['feature-state', 'survol'], false], ambre, surface]);
    m.setPaintProperty('residences', 'circle-stroke-width', ['case', ['boolean', ['feature-state', 'survol'], false], 3, ['==', etat('sel'), 1], 2, 1]);
    m.setPaintProperty('residences', 'circle-stroke-opacity', ['case', ['==', etat('scope'), 1], 1, 0.4]);

    m.setPaintProperty('secteurs-libelles', 'text-color', encre);
    m.setPaintProperty('secteurs-libelles', 'text-halo-color', surface);
    m.setPaintProperty('selection-rect-fond', 'fill-color', ambre);
    m.setPaintProperty('selection-rect-fond', 'fill-opacity', 0.08);
    m.setPaintProperty('selection-rect-trait', 'line-color', ambre);
    m.setPaintProperty('mesure-trait', 'line-color', encre);
    m.setPaintProperty('mesure-points', 'circle-color', surface);
    m.setPaintProperty('mesure-points', 'circle-stroke-color', encre);
    m.setPaintProperty('recherche', 'circle-color', jeton('--accent'));
    m.setPaintProperty('recherche', 'circle-stroke-color', surface);
  }

  /* ------------------------------------------------------------ données */
  async setFond(id: string) {
    await this.pret;
    return applyBasemap(this.map, id);
  }

  async setContours(fc: FeatureCollection | null) {
    await this.pret;
    this.contoursCharges = !!fc;
    (this.map.getSource('communes') as GeoJSONSource).setData(fc ?? VIDE);
    this.communesConnues = new Set((fc?.features ?? []).map((f) => String(f.properties?.code)));
    if (this.etat) this.appliquer(this.etat);
  }

  /** Données fixes du référentiel : résidences, chantiers, opérations, centres de communes. */
  async setReferentiel(ref: Referentiel) {
    await this.pret;
    const maxL = Math.max(...ref.residences.map((r) => r.logements));
    const rayon = (n: number) => 3 + 11 * Math.sqrt(n / maxL);
    (this.map.getSource('residences') as GeoJSONSource).setData({ type: 'FeatureCollection', features: ref.residences.map((r) => pointFeature(r.lon, r.lat, { code: r.code, nom: r.nom, r: rayon(r.logements) })) });
    (this.map.getSource('chantiers') as GeoJSONSource).setData({ type: 'FeatureCollection', features: ref.chantiers.map((c) => pointFeature(c.lon, c.lat, { id: c.id })) });
    (this.map.getSource('operations') as GeoJSONSource).setData({ type: 'FeatureCollection', features: ref.operations.map((o) => pointFeature(o.lon, o.lat, { id: o.id })) });
    (this.map.getSource('centres') as GeoJSONSource).setData({ type: 'FeatureCollection', features: ref.communes.map((c) => pointFeature(c.lon, c.lat, { insee: c.insee, nom: c.nom })) });
    const libelles: Feature[] = ref.secteurs.map((s) => {
      const rs = ref.residences.filter((r) => r.secteur === s.id);
      if (!rs.length) return null;
      const lon = rs.reduce((a, r) => a + r.lon, 0) / rs.length, lat = rs.reduce((a, r) => a + r.lat, 0) / rs.length;
      return pointFeature(lon, lat, { nom: `Secteur ${s.nom}`, responsable: s.responsable });
    }).filter((f): f is Feature => !!f);
    (this.map.getSource('secteurs') as GeoJSONSource).setData({ type: 'FeatureCollection', features: libelles });
  }

  /** Applique un contexte : visibilités, états des objets (périmètre, sélection, indicateur). */
  async appliquer(e: EtatCarte) {
    await this.pret;
    this.etat = e;
    const m = this.map, { ref, ctx, portee: pt, indicateur } = e;
    const vis = (id: string, on: boolean) => m.getLayer(id) && m.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    const a = (c: CoucheId) => ctx.couches.includes(c);
    vis('communes-fond', a('indicateur') && this.contoursCharges);
    vis('communes-hachures', a('indicateur') && this.contoursCharges);
    vis('communes-contour', this.contoursCharges);
    vis('communes-focus', this.contoursCharges);
    vis('centres', !this.contoursCharges && a('indicateur'));
    vis('communes-agences', a('agences') && this.contoursCharges);
    vis('secteurs-libelles', a('agences'));
    vis('residences', a('residences'));
    vis('chantiers', a('chantiers'));
    vis('operations', a('operations'));
    vis('cadastre', a('cadastre'));
    vis('qpv-fond', a('qpv'));
    vis('qpv-contour', a('qpv'));

    // Indicateur normalisé sur les valeurs connues.
    const vals = indicateur ? [...indicateur.communes.values()] : [];
    const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
    const scope = new Set(pt.communes.map((c) => c.insee));
    const focus = new Set(ctx.commune ? [ctx.commune] : ctx.selection?.length ? pt.communesFocus.map((c) => c.insee) : []);
    const toutes = new Set([...this.communesConnues, ...ref.communes.map((c) => c.insee)]);
    const tout = !ctx.perimetre.agence && !ctx.perimetre.dept && !ctx.perimetre.secteur && !ctx.perimetre.collab;
    for (const insee of toutes) {
      const v = indicateur?.communes.get(insee);
      const c = ref.commune.get(insee);
      const ag = c ? ref.agence.get(c.agences[0])?.rang ?? -1 : -1;
      const enScope = scope.has(insee) || (tout && !c) || (!!ctx.perimetre.dept && !ctx.perimetre.agence && insee.startsWith(ctx.perimetre.dept));
      const st = { v: v == null ? -1 : (v - lo) / (hi - lo || 1), scope: enScope ? 1 : 0, pat: c ? 1 : 0, ag: c && scope.has(insee) ? ag : -1, focus: focus.has(insee) ? 1 : 0 };
      if (this.communesConnues.has(insee)) m.setFeatureState({ source: 'communes', id: insee }, st);
      if (c) m.setFeatureState({ source: 'centres', id: insee }, st);
    }
    const resScope = new Set(pt.residences.map((r) => r.code));
    const sel = new Set(ctx.selection ?? (ctx.residence ? [ctx.residence] : []));
    for (const r of ref.residences) m.setFeatureState({ source: 'residences', id: r.code }, { scope: resScope.has(r.code) ? 1 : 0, sel: sel.has(r.code) ? 1 : 0 });

    m.getCanvas().style.cursor = e.outil === 'interroger' ? '' : 'crosshair';
    if (e.outil !== 'mesurer') this.effacerMesure();
    if (e.outil !== 'selectionner' && !ctx.selection?.length) (m.getSource('selection-rect') as GeoJSONSource).setData(VIDE);
    m.doubleClickZoom[e.outil === 'mesurer' ? 'disable' : 'enable']();
    this.cadrer(e);
  }

  /** Cadre la carte sur le périmètre quand il change (pas à chaque rendu). */
  private cadrer(e: EtatCarte, force = false) {
    const { ctx, portee: pt, ref } = e;
    const cle = JSON.stringify([ctx.perimetre, ctx.commune, ctx.residence, ctx.selection]);
    if (cle === this.derniereCle && !force) return;
    this.derniereCle = cle;
    this.bougeParUtilisateur = false;
    const duration = reducedMotion() ? 0 : 700;
    if (ctx.residence) {
      const r = ref.residence.get(ctx.residence);
      if (r) this.map.easeTo({ center: [r.lon, r.lat], zoom: Math.max(this.map.getZoom(), 14.5), duration });
      return;
    }
    let b: [LngLat, LngLat] | null = null;
    if (ctx.commune && !ctx.selection?.length) {
      const f = (this.map.querySourceFeatures('communes', { filter: ['==', ['get', 'code'], ctx.commune] }) as MapGeoJSONFeature[])[0];
      b = f ? empriseGeom(f.geometry) : null;
    }
    if (!b) {
      const pts: LngLat[] = pt.residencesFocus.length ? pt.residencesFocus.map((r) => [r.lon, r.lat]) : pt.communesFocus.map((c) => [c.lon, c.lat]);
      b = emprise(pts);
    }
    if (!b) return;
    const w = this.map.getContainer().clientWidth, pad = Math.min(60, Math.max(16, w / 12));
    // Le panneau des couches et la légende flottent sur la carte : on cadre à côté d'eux.
    const gauche = this.panneauOuvert && w > 760 ? 310 : pad, droite = w > 760 ? 200 : pad;
    this.map.fitBounds(b, { padding: { top: pad + 46, bottom: pad, left: gauche, right: droite }, maxZoom: 14, duration });
  }

  /** Après un redimensionnement du volet : on recadre si l'utilisateur n'a pas déplacé la carte. */
  redimensionner() {
    this.map.resize();
    if (this.etat && !this.bougeParUtilisateur) this.cadrer(this.etat, true);
  }

  /** Survol venu des statistiques (barre ou ligne) : on fait ressortir l'objet sur la carte. */
  surligner(c?: Cible) {
    if (!this.map.isStyleLoaded()) return;
    const id: FeatureIdentifier | undefined = !c ? undefined
      : c.type === 'residence' ? { source: 'residences', id: c.code }
      : c.type === 'commune' ? { source: this.contoursCharges ? 'communes' : 'centres', id: c.insee } : undefined;
    if (this.survolActuel) this.map.setFeatureState(this.survolActuel, { survol: false });
    this.survolActuel = id;
    if (id) this.map.setFeatureState(id, { survol: true });
  }

  positionner(lon: number, lat: number, zoom = 16) {
    (this.map.getSource('recherche') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [pointFeature(lon, lat, {})] });
    this.map.flyTo({ center: [lon, lat], zoom, duration: reducedMotion() ? 0 : 900 });
  }

  ouvrirFiche(lngLat: LngLat, html: string) {
    this.popup?.remove();
    this.popup = new maplibregl.Popup({ maxWidth: '320px', closeButton: true, focusAfterOpen: false, className: 'fiche-popup' })
      .setLngLat(lngLat).setHTML(html).addTo(this.map);
  }

  fermerFiche() {
    this.popup?.remove();
  }

  /* ------------------------------------------------------------ outils */
  private brancherEvenements() {
    const m = this.map;
    m.on('mousemove', (ev) => {
      this.rappels.coordonnees([ev.lngLat.lng, ev.lngLat.lat]);
      if (this.boite) return this.etirerBoite(ev);
      if (this.etat?.outil === 'mesurer' && this.points.length && !this.mesureFinie) return this.dessinerMesure([ev.lngLat.lng, ev.lngLat.lat]);
      if (this.etat?.outil !== 'interroger') return;
      const f = this.objetSous(ev);
      m.getCanvas().style.cursor = f ? 'pointer' : '';
      const cible = f ? this.cibleDe(f) : undefined;
      this.surligner(cible);
      this.rappels.survoler(cible);
    });
    m.on('mouseout', () => { this.rappels.coordonnees(undefined); this.surligner(undefined); this.rappels.survoler(undefined); });
    m.on('click', (ev) => {
      if (!this.etat) return;
      if (this.etat.outil === 'mesurer') return this.ajouterPoint([ev.lngLat.lng, ev.lngLat.lat]);
      if (this.etat.outil !== 'interroger') return;
      const f = this.objetSous(ev);
      if (!f) return this.fermerFiche();
      const ll: LngLat = [ev.lngLat.lng, ev.lngLat.lat];
      if (f.layer.id === 'chantiers') return this.rappels.cliquer(null, ll, { type: 'chantier', id: String(f.properties.id) });
      if (f.layer.id === 'operations') return this.rappels.cliquer(null, ll, { type: 'operation', id: String(f.properties.id) });
      const c = this.cibleDe(f);
      if (c) this.rappels.cliquer(c, ll);
    });
    m.on('dblclick', (ev) => {
      if (this.etat?.outil !== 'mesurer') return;
      ev.preventDefault();
      this.mesureFinie = true;
      this.dessinerMesure();
    });
    m.on('mousedown', (ev) => {
      if (this.etat?.outil !== 'selectionner' || ev.originalEvent.button !== 0) return;
      ev.preventDefault();
      m.dragPan.disable();
      this.boite = { depart: ev.point, debutLL: ev.lngLat };
    });
    m.on('mouseup', (ev) => {
      if (!this.boite) return;
      const debut = this.boite.debutLL;
      this.boite = undefined;
      m.dragPan.enable();
      this.finirBoite(debut, ev.lngLat);
    });
    // Le toucher n'a pas de bouton : un appui maintenu-glissé trace aussi le rectangle.
    m.on('touchstart', (ev) => {
      if (this.etat?.outil !== 'selectionner' || ev.points.length !== 1) return;
      m.dragPan.disable();
      this.boite = { depart: ev.point, debutLL: ev.lngLat };
    });
    m.on('touchmove', (ev) => { if (this.boite) this.etirerBoite(ev as unknown as MapMouseEvent); });
    m.on('touchend', (ev) => {
      if (!this.boite) return;
      const debut = this.boite.debutLL;
      this.boite = undefined;
      m.dragPan.enable();
      this.finirBoite(debut, ev.lngLat);
    });
  }

  private objetSous(ev: MapMouseEvent): MapGeoJSONFeature | undefined {
    const couches = INTERACTIVES.filter((id) => this.map.getLayer(id) && this.map.getLayoutProperty(id, 'visibility') !== 'none');
    const tol = 4;
    const fs = this.map.queryRenderedFeatures([[ev.point.x - tol, ev.point.y - tol], [ev.point.x + tol, ev.point.y + tol]], { layers: couches });
    return fs.find((f) => f.layer.id !== 'communes-fond') ?? fs[0];
  }

  private cibleDe(f: MapGeoJSONFeature): Cible | undefined {
    if (f.layer.id === 'residences') return { type: 'residence', code: String(f.properties.code) };
    if (f.layer.id === 'centres') return { type: 'commune', insee: String(f.properties.insee) };
    if (f.layer.id === 'communes-fond') return { type: 'commune', insee: String(f.properties.code) };
    return undefined;
  }

  private etirerBoite(ev: MapMouseEvent) {
    if (!this.boite) return;
    const a = this.boite.debutLL, b = ev.lngLat;
    const ring: LngLat[] = [[a.lng, a.lat], [b.lng, a.lat], [b.lng, b.lat], [a.lng, b.lat], [a.lng, a.lat]];
    (this.map.getSource('selection-rect') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }] });
  }

  private finirBoite(a: maplibregl.LngLat, b: maplibregl.LngLat) {
    if (!this.etat) return;
    const x1 = Math.min(a.lng, b.lng), x2 = Math.max(a.lng, b.lng), y1 = Math.min(a.lat, b.lat), y2 = Math.max(a.lat, b.lat);
    const dedans = (r: { lon: number; lat: number }) => r.lon >= x1 && r.lon <= x2 && r.lat >= y1 && r.lat <= y2;
    // On garde le périmètre : les résidences hors périmètre ne rejoignent la sélection que si rien d'autre n'est dedans.
    let rs = this.etat.portee.residences.filter(dedans);
    if (!rs.length) rs = this.etat.ref.residences.filter(dedans);
    if (!rs.length) (this.map.getSource('selection-rect') as GeoJSONSource).setData(VIDE);
    this.rappels.selectionner(rs.map((r) => r.code));
  }

  private ajouterPoint(p: LngLat) {
    if (this.mesureFinie) { this.points = []; this.mesureFinie = false; }
    this.points.push(p);
    this.dessinerMesure();
  }

  private dessinerMesure(curseur?: LngLat) {
    const pts = curseur ? [...this.points, curseur] : this.points;
    const features: Feature[] = this.points.map((p) => pointFeature(p[0], p[1], {}));
    if (pts.length > 1) features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } });
    (this.map.getSource('mesure') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
    if (pts.length > 1) this.rappels.mesure(`${fmtDistance(longueur(pts))}${this.mesureFinie ? ' · mesure terminée' : ' · double-clic pour terminer'}`);
  }

  effacerMesure() {
    if (!this.map.getSource('mesure')) return;
    this.points = [];
    this.mesureFinie = false;
    (this.map.getSource('mesure') as GeoJSONSource).setData(VIDE);
    this.rappels.mesure(undefined);
  }

  effacerRectangle() {
    (this.map.getSource('selection-rect') as GeoJSONSource | undefined)?.setData(VIDE);
  }

  detruire() {
    this.map.remove();
  }
}
