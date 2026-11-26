/** Tiroir « Outils pour ce sujet » : chaque outil s'ouvre avec le contexte passé en paramètres d'URL. */
import { useEffect, useRef, useState } from 'react';
import { svc } from '../adaptateurs';
import { sujet } from '../config/sujets.config';
import { libellePerimetre } from '../domaine/perimetre';
import { useStore } from '../etat/store';
import type { Outil, TypeOutil } from '../ports/CataloguePort';
import { Icone } from './Icone';
import { cascade } from './mouvement';

const ETIQUETTE: Record<TypeOutil, { lib: string; jeton: string; icone: string }> = {
  consultation: { lib: 'Consultation', jeton: 'taupe', icone: 'oeil' },
  saisie: { lib: 'Saisie', jeton: 'vert', icone: 'crayon' },
  robot: { lib: 'Robot', jeton: 'ambre', icone: 'robot' },
  agent: { lib: 'Agent IA', jeton: 'ia', icone: 'etincelle' },
};

export function TiroirOutils() {
  const ouvert = useStore((s) => s.tiroir);
  const ctx = useStore((s) => s.ctx);
  const ref = useStore((s) => s.ref);
  const [outils, setOutils] = useState<Outil[]>([]);
  const liste = useRef<HTMLUListElement>(null);
  const fermer = useRef<HTMLButtonElement>(null);
  const st = useStore.getState;

  useEffect(() => { svc().catalogue.outils(ctx.sujet).then(setOutils); }, [ctx.sujet]);
  useEffect(() => {
    if (!ouvert) return;
    fermer.current?.focus();
    if (liste.current) cascade([...liste.current.children], 40);
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') st().ouvrirTiroir(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ouvert, st]);

  return (
    <>
      <div className={`voile${ouvert ? ' visible' : ''}`} onClick={() => st().ouvrirTiroir(false)} aria-hidden="true" />
      <aside className={`tiroir tiroir-outils${ouvert ? ' ouvert' : ''}`} aria-label="Outils pour ce sujet" aria-hidden={!ouvert} inert={!ouvert}>
        <header>
          <div>
            <h3>Outils pour ce sujet</h3>
            <p>Ils s’ouvrent avec « {sujet(ctx.sujet).libelle} » sur {libellePerimetre(ref, ctx)} déjà appliqués.</p>
          </div>
          <button type="button" ref={fermer} className="fermer" aria-label="Fermer" onClick={() => st().ouvrirTiroir(false)}>×</button>
        </header>
        <ul className="liste-outils" ref={liste}>
          {outils.map((o) => {
            const e = ETIQUETTE[o.type], lien = svc().catalogue.lienOuverture(o, ctx);
            return (
              <li key={o.id}>
                <div className="nom-outil">{o.nom}<span className={`jeton ${e.jeton}`}><Icone nom={e.icone} taille={11} plein={o.type === 'agent'} />{e.lib}</span></div>
                <p>{o.description}</p>
                <div className="params-outil tech" title="Paramètres d'ouverture">{lien.split('?')[1]}</div>
                <button type="button" className="lien-interne" onClick={() => st().notifier(`Ouverture de « ${o.nom} » avec votre contexte (démonstration).`, lien)}>
                  Ouvrir avec ce contexte <Icone nom="externe" taille={12} />
                </button>
              </li>
            );
          })}
        </ul>
        <footer className="pied-tiroir">
          <button type="button" className="lien-interne" onClick={() => st().notifier('Ouvre le catalogue Bento : toutes les applications, avec leurs sujets, leurs paramètres d’ouverture et leur public.')}>Voir tout le catalogue Bento</button>
          <span>{svc().assistant.nombreBesoins()} besoins de données remontés par l’assistant</span>
        </footer>
      </aside>
    </>
  );
}
