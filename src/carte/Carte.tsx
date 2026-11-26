/**
 * Panneau SIG : un vrai SIG, pas une carte décorative. Fonds IGN / OSM, couches métier,
 * référentiels externes, outils Interroger / Sélectionner / Mesurer / Rechercher, légende,
 * échelle, coordonnées, cadrage automatique sur le périmètre.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Feature, FeatureCollection } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import { svc } from '../adaptateurs';
import { portee } from '../domaine/perimetre';
import type { OutilCarte } from '../domaine/types';
import { useStore } from '../etat/store';
import type { IndicateurCarte } from '../ports/RapportPort';
import { useThemeEffectif } from '../ui/BoutonTheme';
import { Icone } from '../ui/Icone';
import { ficheChantier, ficheCommune, ficheOperation, ficheResidence } from './fiches';
import { Legende } from './Legende';
import { MoteurCarte } from './moteur';
import { fetchCommuneContours } from './oukilest/referentielsApi';
import { PanneauCouches } from './PanneauCouches';
import { Recherche } from './Recherche';

const OUTILS: { id: OutilCarte; libelle: string; icone: string; aide: string }[] = [
  { id: 'interroger', libelle: 'Interroger', icone: 'info', aide: 'Interroger : cliquer un objet pour voir sa fiche et filtrer les statistiques' },
  { id: 'selectionner', libelle: 'Sélectionner', icone: 'rectangle', aide: 'Sélectionner : tracer un rectangle, les résidences contenues deviennent le périmètre' },
  { id: 'mesurer', libelle: 'Mesurer', icone: 'regle', aide: 'Mesurer : cliquer plusieurs points, double-clic pour terminer, Échap pour effacer' },
];

type EtatContours = 'chargement' | 'ok' | 'echec';

export function Carte() {
  const el = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLElement>(null);
  const moteur = useRef<MoteurCarte | null>(null);
  const ref = useStore((s) => s.ref);
  const ctx = useStore((s) => s.ctx);
  const outil = useStore((s) => s.outil);
  const survol = useStore((s) => s.survol);
  const theme = useThemeEffectif();
  const [indicateur, setIndicateur] = useState<IndicateurCarte>();
  const [contours, setContours] = useState<FeatureCollection | null>(null);
  const [etatContours, setEtatContours] = useState<EtatContours>('chargement');
  const [fondKo, setFondKo] = useState(false);
  const [coord, setCoord] = useState<[number, number]>();
  const [mesure, setMesure] = useState<string>();
  const [couchesOuvert, setCouchesOuvert] = useState(true);
  const [etroit, setEtroit] = useState(false);
  const deps = useRef(new Map<string, Feature[]>());
  const pt = useMemo(() => portee(ref, ctx), [ref, ctx]);
  const indRef = useRef<IndicateurCarte | undefined>(undefined);
  indRef.current = indicateur;
  const nomsRef = useRef(new Map<string, string>());

  /* Montage du moteur */
  useEffect(() => {
    if (!el.current) return;
    const st = useStore.getState;
    const m = new MoteurCarte(el.current, {
      cliquer: (c, ll, objet) => {
        const { ref: r } = st();
        if (objet?.type === 'chantier') return m.ouvrirFiche(ll, ficheChantier(r, r.chantiers.find((x) => x.id === objet.id)!));
        if (objet?.type === 'operation') return m.ouvrirFiche(ll, ficheOperation(r, r.operations.find((x) => x.id === objet.id)!));
        if (!c) return;
        const ind = indRef.current;
        if (c.type === 'residence') {
          const res = r.residence.get(c.code);
          if (res) m.ouvrirFiche(ll, ficheResidence(r, res, ind));
        } else if (c.type === 'commune') {
          const nom = r.commune.get(c.insee)?.nom ?? nomsRef.current.get(c.insee) ?? c.insee;
          m.ouvrirFiche(ll, ficheCommune(r, c.insee, nom, r.commune.get(c.insee), ind));
          if (!r.commune.has(c.insee)) return; // commune sans patrimoine : fiche seule
        }
        st().cliquer(c);
      },
      survoler: (c) => { if (st().survol !== c) useStore.setState({ survol: c }); },
      selectionner: (codes) => {
        st().setSelection(codes);
        st().notifier(codes.length ? `${codes.length} résidences sélectionnées : elles deviennent le périmètre des statistiques.` : 'Aucune résidence dans ce rectangle.');
      },
      coordonnees: setCoord,
      mesure: setMesure,
    });
    moteur.current = m;
    void m.setReferentiel(useStore.getState().ref);
    return () => { m.detruire(); moteur.current = null; };
  }, []);

  /* Contours communaux réels (geo.api.gouv.fr), chargés par département au besoin */
  const depsVoulus = useMemo(() => {
    const d = new Set(pt.communes.map((c) => c.dep));
    if (ctx.commune) d.add(ctx.commune.slice(0, 2));
    return [...d].sort();
  }, [pt.communes, ctx.commune]);

  useEffect(() => {
    let annule = false;
    const manquants = depsVoulus.filter((d) => !deps.current.has(d));
    if (!manquants.length) return;
    setEtatContours((e) => (e === 'ok' ? 'ok' : 'chargement'));
    Promise.allSettled(manquants.map((d) => fetchCommuneContours(d).then((fc) => deps.current.set(d, fc.features)))).then((res) => {
      if (annule) return;
      const ok = res.some((r) => r.status === 'fulfilled') || deps.current.size > 0;
      if (!ok) { setEtatContours('echec'); setContours(null); return; }
      const features = [...deps.current.values()].flat();
      for (const f of features) nomsRef.current.set(String(f.properties?.code), String(f.properties?.nom));
      setContours({ type: 'FeatureCollection', features });
      setEtatContours('ok');
    });
    return () => { annule = true; };
  }, [depsVoulus]);

  useEffect(() => { void moteur.current?.setContours(contours); }, [contours]);

  /* Indicateur du sujet, recalculé quand le sujet ou les communes connues changent */
  useEffect(() => {
    let annule = false;
    const autres = (contours?.features ?? []).map((f) => ({ insee: String(f.properties?.code), population: f.properties?.population as number | undefined }));
    svc().rapport.indicateurCarte(ctx.sujet, ctx, autres).then((i) => { if (!annule) setIndicateur(i); });
    return () => { annule = true; };
  }, [ctx.sujet, contours]);

  /* Application de l'état */
  useEffect(() => { void moteur.current?.appliquer({ ref, ctx, portee: pt, indicateur, outil }); }, [ref, ctx, pt, indicateur, outil]);
  useEffect(() => { moteur.current?.setFond(ctx.fond).then((ok) => setFondKo(!ok)); }, [ctx.fond]);
  useEffect(() => { void moteur.current?.quandPret().then(() => moteur.current?.appliquerCouleurs()); }, [theme]);
  useEffect(() => { moteur.current?.surligner(survol); }, [survol]);
  useEffect(() => { if (!ctx.selection?.length) moteur.current?.effacerRectangle(); }, [ctx.selection]);

  /* Redimensionnement du volet (curseur) */
  useEffect(() => {
    if (!zone.current) return;
    let t: ReturnType<typeof setTimeout>;
    let ferme = false;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      setEtroit(w < 150);
      if (w < 560 && !ferme) { setCouchesOuvert(false); ferme = true; }
      clearTimeout(t);
      t = setTimeout(() => moteur.current?.redimensionner(), 120);
    });
    ro.observe(zone.current);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, []);

  /* Échap : efface la mesure ; ferme la fiche */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || useStore.getState().palette || useStore.getState().tiroir) return;
      moteur.current?.effacerMesure();
      moteur.current?.fermerFiche();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  /* Boutons d'action des fiches */
  const surClic = (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');
    if (!b) return;
    const st = useStore.getState(), code = b.dataset.code!;
    switch (b.dataset.action) {
      case 'oukilest': st.notifier('Ouverture de la résidence dans OùKilEst (démonstration).', `https://bento.interne/app/oukilest?res=${code}`); break;
      case 'outils': st.ouvrirTiroir(true); break;
      case 'zoom': st.cliquer({ type: 'commune', insee: code }); break;
      case 'residence': st.cliquer({ type: 'residence', code }); break;
      case 'commune': st.cliquer({ type: 'commune', insee: code }); break;
    }
    moteur.current?.fermerFiche();
  };

  const setOutil = useStore((s) => s.setOutil);
  if (moteur.current) moteur.current.panneauOuvert = couchesOuvert;

  return (
    <section className="volet volet-carte" aria-label="Carte" ref={zone} onClick={surClic} style={{ flexBasis: `calc((100% - 12px) * ${ctx.carte / 100})` }}>
      <div className="cadre-carte"><div ref={el} className="toile-carte" /></div>
      <div className="pile-carte">
        <div className="flottant barre-carte" role="toolbar" aria-label="Outils de la carte">
          <Recherche moteur={moteur} />
          <div className="groupe-outils" role="group" aria-label="Outil actif">
            {OUTILS.map((o) => (
              <button key={o.id} type="button" aria-pressed={outil === o.id} title={o.aide} onClick={() => setOutil(o.id)}>
                <Icone nom={o.icone} taille={14} /><span className="lib">{o.libelle}</span>
              </button>
            ))}
          </div>
          <button type="button" className="bouton-couches" aria-expanded={couchesOuvert} aria-controls="panneau-couches" onClick={() => setCouchesOuvert(!couchesOuvert)}>
            <Icone nom="couches" taille={14} />Couches
          </button>
        </div>
        {couchesOuvert && <PanneauCouches contours={etatContours} fondKo={fondKo} />}
      </div>
      <Legende indicateur={indicateur} contours={etatContours === 'ok'} />
      {(coord || mesure) && (
        <div className="flottant coordonnees" aria-live="polite">
          {mesure ? <b>{mesure}</b> : coord && <span className="tech">{coord[1].toFixed(5)}, {coord[0].toFixed(5)}</span>}
        </div>
      )}
      {etatContours === 'echec' && (
        <div className="flottant avis-carte" role="status">
          <Icone nom="alerte" taille={14} />Contours communaux indisponibles (geo.api.gouv.fr ne répond pas) : chaque commune est représentée par son centre.
        </div>
      )}
      {etroit && <div className="note-etroite" aria-hidden="true">Carte</div>}
    </section>
  );
}
