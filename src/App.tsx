/**
 * Bento – consulter les données. Un seul écran, sans étapes : en-tête, ligne de contexte,
 * bandeau de l'assistant, puis la zone de travail (carte | curseur | statistiques).
 */
import { useEffect, useRef } from 'react';
import { svc } from './adaptateurs';
import { Bandeau } from './assistant/Bandeau';
import { Carte } from './carte/Carte';
import { sujet } from './config/sujets.config';
import { useStore } from './etat/store';
import { depuisUrl, versUrl } from './etat/url';
import { PanneauStats } from './stats/PanneauStats';
import { Curseur } from './ui/Curseur';
import { EnTete } from './ui/EnTete';
import { LigneContexte } from './ui/LigneContexte';
import { Palette } from './ui/Palette';
import { TiroirOutils } from './ui/TiroirOutils';
import { Toast } from './ui/Toast';

const s = svc();
useStore.getState().initialiser(s.ref, s.moi, depuisUrl(location.hash, s.ref));

export function App() {
  const ctx = useStore((st) => st.ctx);
  const animer = useStore((st) => st.animer);
  const zone = useRef<HTMLDivElement>(null);

  /* Le contexte est porté par l'URL : chaque changement la réécrit, sans empiler l'historique. */
  useEffect(() => {
    const h = '#' + versUrl(ctx).toString();
    if (location.hash !== h) history.replaceState(null, '', h);
  }, [ctx]);

  /* Un lien collé dans la barre d'adresse rouvre la vue. */
  useEffect(() => {
    const f = () => {
      const u = depuisUrl(location.hash, s.ref);
      if (u && '#' + versUrl(useStore.getState().ctx).toString() !== location.hash) useStore.getState().initialiser(s.ref, s.moi, u);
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
      <TiroirOutils />
      <Palette />
      <Toast />
    </div>
  );
}
