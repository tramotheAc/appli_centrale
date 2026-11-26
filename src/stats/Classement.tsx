/** « Où ça se concentre » : six lignes, puis « Afficher tout ». Un clic sélectionne l'objet sur la carte. */
import { useState } from 'react';
import { formater, type FormatId } from '../domaine/format';
import { cibleId, type Cible } from '../domaine/types';
import { useStore } from '../etat/store';
import type { ChiffresCertifies } from '../ports/RapportPort';

const meme = (a?: Cible, b?: Cible) => !!a && !!b && a.type === b.type && cibleId(a) === cibleId(b);

export function Classement({ c }: { c: ChiffresCertifies['classement'] }) {
  const [tout, setTout] = useState(false);
  const cliquer = useStore((s) => s.cliquer);
  const survoler = useStore((s) => s.survoler);
  const survol = useStore((s) => s.survol);
  const max = Math.max(...c.lignes.map((l) => l.valeur), 0) || 1;
  const lignes = tout ? c.lignes : c.lignes.slice(0, 6);
  const fmt = (v: number) => formater(v, c.format as FormatId);
  return (
    <section className="bloc">
      <h3>{c.titre}{c.sousTitre && <small>{c.sousTitre}</small>}</h3>
      <div className="barres-cliquables">
        {lignes.map((l) => (
          <button key={cibleId(l.cible)} type="button" className={`barre-c${l.selectionne ? ' choisie' : ''}${meme(survol, l.cible) ? ' survolee' : ''}`}
            aria-pressed={l.selectionne} title={`${l.libelle} : ${fmt(l.valeur)}`}
            onClick={() => cliquer(l.cible)} onMouseEnter={() => survoler(l.cible)} onMouseLeave={() => survoler(undefined)}
            onFocus={() => survoler(l.cible)} onBlur={() => survoler(undefined)}>
            <span className="libelle">{l.libelle}</span>
            <span className="piste"><span className="remplissage" style={{ width: `${Math.max(1, (l.valeur / max) * 100)}%` }} /></span>
            <span className="nombre">{fmt(l.valeur)}</span>
          </button>
        ))}
      </div>
      {c.lignes.length > 6 && <button type="button" className="lien-interne plus" onClick={() => setTout(!tout)}>{tout ? 'Afficher moins' : `Afficher tout (${c.lignes.length})`}</button>}
    </section>
  );
}
