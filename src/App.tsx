/**
 * Bento – consulter les données. Deux pages :
 *  - l'accueil : les univers métier regroupés par famille (URL sans contexte) ;
 *  - la consultation : un seul écran, sans étapes (en-tête, ligne de contexte, bandeau de
 *    l'assistant, carte | curseur | statistiques), avec le volet « Univers » pour changer.
 */
import { useEffect, useRef } from 'react';
import { svc } from './adaptateurs';
import { Bandeau } from './assistant/Bandeau';
import { Carte } from './carte/Carte';
import { sujet } from './config/sujets.config';
import { useStore } from './etat/store';
import { depuisUrl, versUrl } from './etat/url';
import { PanneauStats } from './stats/PanneauStats';
import { Accueil } from './ui/Accueil';
import { Curseur } from './ui/Curseur';
import { EnTete } from './ui/EnTete';
import { LigneContexte } from './ui/LigneContexte';
import { Palette } from './ui/Palette';
import { TiroirOutils } from './ui/TiroirOutils';
import { Toast } from './ui/Toast';
import { VoletUnivers } from './ui/VoletUnivers';
import { ecrireDerniereVue } from './etat/preferences';

const s = svc();
useStore.getState().initialiser(s.ref, s.moi, depuisUrl(location.hash, s.ref));

export function App() {
  const ctx = useStore((st) => st.ctx);
  const animer = useStore((st) => st.animer);
  const page = useStore((st) => st.page);
  const zone = useRef<HTMLDivElement>(null);

  /* Le contexte est porté par l'URL : chaque changement la réécrit, sans empiler l'historique.
     L'accueil n'a pas de contexte : son URL n'a pas de fragment. */
  useEffect(() => {
    if (page === 'accueil') {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    const h = '#' + versUrl(ctx).toString();
    if (location.hash !== h) history.replaceState(null, '', h);
    ecrireDerniereVue(h);
  }, [ctx, page]);

  /* Un lien collé dans la barre d'adresse rouvre la vue ; un fragment vide ramène à l'accueil. */
  useEffect(() => {
    const f = () => {
      const st = useStore.getState();
      if (!location.hash || location.hash === '#') { if (st.page !== 'accueil') st.allerAccueil(); return; }
      const u = depuisUrl(location.hash, s.ref);
      if (u && (st.page !== 'consultation' || '#' + versUrl(st.ctx).toString() !== location.hash)) st.initialiser(s.ref, s.moi, u);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  /* Ctrl+K : palette de commandes ; « / » : barre de question. */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const champ = (e.target as HTMLElement).closest('input, textarea, select');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); useStore.getState().ouvrirPalette(!useStore.getState().palette); }
      else if (e.key === '/' && !champ) { e.preventDefault(); document.getElementById('question')?.focus(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const S = sujet(ctx.sujet);
  if (page === 'accueil') {
    return (
      <div className="appli page-accueil">
        <a className="evitement" href="#zone-travail">Aller aux univers</a>
        <EnTete />
        <Accueil />
        <Palette />
        <Toast />
      </div>
    );
  }
  return (
    <div className="appli">
      <a className="evitement" href="#zone-travail">Aller à la zone de travail</a>
      <EnTete />
      <LigneContexte />
      <Bandeau />
      <main id="zone-travail" className={`zone-travail${animer ? ' anime' : ''}${S.niveau === 'none' ? ' sans-carte' : ''}`} ref={zone}>
        <Carte />
        <Curseur zone={zone} />
        <PanneauStats />
      </main>
      <VoletUnivers />
      <TiroirOutils />
      <Palette />
      <Toast />
    </div>
  );
}
