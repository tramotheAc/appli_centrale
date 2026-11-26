/** En-tête : marque Bento, barre de question en langage naturel (assistant), utilisateur connecté. */
import { useEffect, useRef, useState } from 'react';
import { svc } from '../adaptateurs';
import { appConfig } from '../config/app.config';
import { poser } from '../assistant/orchestrateur';
import { useStore } from '../etat/store';
import { BoutonTheme } from './BoutonTheme';
import { Icone } from './Icone';

export function EnTete() {
  const moi = useStore((s) => s.moi);
  const [q, setQ] = useState('');
  const champ = useRef<HTMLInputElement>(null);
  const occupe = useStore((s) => s.notice?.type === 'reflexion');

  useEffect(() => {
    const f = (e: Event) => setQ((e as CustomEvent<string>).detail);
    window.addEventListener('bento:question', f);
    return () => window.removeEventListener('bento:question', f);
  }, []);

  return (
    <header className="entete-appli">
      <button type="button" className="marque-appli" onClick={() => useStore.getState().allerAccueil()} title="Accueil : tous les univers">
        <span className="pastille" aria-hidden="true">B</span>
        <span className="nom-appli"><b>{appConfig.appName}</b><span>{appConfig.sousTitre}</span></span>
        {svc().demo && <span className="demo" title="Démonstration : toutes les données sont fictives">données fictives</span>}
      </button>
      <form className="question" role="search" autoComplete="off" onSubmit={(e) => { e.preventDefault(); if (q.trim() && !occupe) void poser(q.trim()); }}>
        <span className="etincelle" aria-hidden="true"><Icone nom="etincelle" taille={17} plein /></span>
        <label className="sr" htmlFor="question">Votre question</label>
        <input id="question" ref={champ} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Posez une question : un sujet, un lieu, une liste à extraire…" />
        <kbd className="raccourci" title="Ouvrir la palette de commandes">Ctrl K</kbd>
        <button type="submit" className="demander" disabled={occupe}>Demander</button>
      </form>
      <div className="utilisateur">
        <BoutonTheme />
        <div className="qui"><b>{moi.nom}</b><span>{moi.fonction}</span></div>
        <span className="avatar" aria-hidden="true">{moi.initiales}</span>
      </div>
    </header>
  );
}
