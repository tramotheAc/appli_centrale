/** Légende : elle suit les couches visibles et explique les styles particuliers. */
import { sujet } from '../config/sujets.config';
import { formater } from '../domaine/format';
import { portee } from '../domaine/perimetre';
import { useStore } from '../etat/store';
import type { IndicateurCarte } from '../ports/RapportPort';

export function Legende({ indicateur, contours }: { indicateur?: IndicateurCarte; contours: boolean }) {
  const ctx = useStore((s) => s.ctx);
  const ref = useStore((s) => s.ref);
  const a = (c: string) => ctx.couches.includes(c as never);
  const S = sujet(ctx.sujet);
  const vals = indicateur ? [...indicateur.communes.values()] : [];
  const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 0;
  const agences = a('agences') ? [...new Set(portee(ref, ctx).communes.map((c) => c.agences[0]))].map((code) => ref.agence.get(code)!).sort((x, y) => x.rang - y.rang) : [];
  if (!a('indicateur') && !a('residences') && !a('agences') && !a('chantiers') && !a('operations') && !a('qpv') && !a('cadastre')) return null;
  return (
    <div className="flottant legende-carte" aria-label="Légende">
      {a('indicateur') && indicateur && (
        <div className="bloc-legende">
          <div className="titre-legende">{S.indicateur.libelle}</div>
          <div className="rampe-legende" aria-hidden="true" />
          <div className="bornes"><span>{formater(lo, indicateur.format)}</span><span>{formater(hi, indicateur.format)}</span></div>
          {contours && <div className="item-legende"><span className="symbole hachure" aria-hidden="true" />Commune sans patrimoine</div>}
          <div className="item-legende"><span className="symbole hors" aria-hidden="true" />Hors périmètre</div>
        </div>
      )}
      {a('residences') && <div className="item-legende"><span className="symbole point" aria-hidden="true" />Résidence (taille selon les logements)</div>}
      {(ctx.residence || ctx.selection?.length || ctx.commune) && <div className="item-legende"><span className="symbole selection" aria-hidden="true" />Sélection</div>}
      {agences.length > 0 && (
        <div className="bloc-legende">
          {agences.map((ag) => <div key={ag.code} className="item-legende"><span className="symbole aplat" style={{ background: `var(--serie-${(ag.rang % 10) + 1})` }} aria-hidden="true" />{ag.nom}</div>)}
        </div>
      )}
      {a('chantiers') && <div className="item-legende"><span className="symbole losange" aria-hidden="true" />Chantier en cours</div>}
      {a('operations') && <div className="item-legende"><span className="symbole carre" aria-hidden="true" />Opération en développement</div>}
      {a('qpv') && <div className="item-legende"><span className="symbole qpv" aria-hidden="true" />Quartier prioritaire</div>}
      {a('cadastre') && <div className="item-legende"><span className="symbole cadastre" aria-hidden="true" />Parcelles (zoom 15 et plus)</div>}
    </div>
  );
}
