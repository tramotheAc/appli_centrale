/** Tableau détaillé : six lignes, puis « Afficher tout ». Clavier : flèches, Entrée ou Espace. */
import { useState } from 'react';
import { cibleId, type Cible } from '../domaine/types';
import { DPE, DPE_COULEUR } from '../domaine/format';
import { useStore } from '../etat/store';
import type { ChiffresCertifies } from '../ports/RapportPort';

const meme = (a?: Cible, b?: Cible) => !!a && !!b && a.type === b.type && cibleId(a) === cibleId(b);

export function TableauDetail({ t }: { t: ChiffresCertifies['tableau'] }) {
  const [tout, setTout] = useState(false);
  const cliquer = useStore((s) => s.cliquer);
  const survoler = useStore((s) => s.survoler);
  const survol = useStore((s) => s.survol);
  const lignes = tout ? t.lignes : t.lignes.slice(0, 6);
  const actionnable = (c: Cible) => c.type !== 'poste';
  const clavier = (e: React.KeyboardEvent<HTMLTableRowElement>, c: Cible) => {
    if ((e.key === 'Enter' || e.key === ' ') && actionnable(c)) { cliquer(c); e.preventDefault(); }
    if (e.key === 'ArrowDown') { (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus(); e.preventDefault(); }
  };
  return (
    <section className="bloc tableau-bloc">
      <h3>{t.titre}<small>{t.lignes.length} {t.lignes.length > 1 ? 'lignes' : 'ligne'}</small></h3>
      <div className="cadre-table">
        <table>
          <thead><tr>{t.colonnes.map((c) => <th key={c.libelle} className={c.num ? 'num' : ''} scope="col">{c.libelle}</th>)}</tr></thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={cibleId(l.cible)} tabIndex={0} className={`${actionnable(l.cible) ? 'cliquable' : ''}${l.selectionne ? ' choisie' : ''}${meme(survol, l.cible) ? ' survolee' : ''}`}
                aria-selected={l.selectionne}
                onClick={() => actionnable(l.cible) && cliquer(l.cible)} onKeyDown={(e) => clavier(e, l.cible)}
                onMouseEnter={() => survoler(l.cible)} onMouseLeave={() => survoler(undefined)}>
                {l.cellules.map((c, i) => (
                  <td key={i} className={t.colonnes[i]?.num ? 'num' : ''}>
                    {typeof c === 'string' ? (i === 0 ? <b>{c}</b> : c) : <span className="dpe" style={{ background: DPE_COULEUR[c.dpe] }}>{DPE[c.dpe]}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {t.lignes.length > 6 && <button type="button" className="lien-interne plus" onClick={() => setTout(!tout)}>{tout ? 'Afficher moins' : `Afficher tout (${t.lignes.length} lignes)`}</button>}
    </section>
  );
}
