import { formater, fmtDec } from '../domaine/format';
import type { Kpi } from '../ports/RapportPort';
import { useAnimatedNumber } from '../ui/mouvement';

function Valeur({ k }: { k: Kpi }) {
  const v = useAnimatedNumber(k.valeur);
  return <>{formater(v ?? k.valeur, k.format)}</>;
}

/** Quatre indicateurs, le premier mis en avant avec son évolution sur un an. */
export function Indicateurs({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="indicateurs">
      {kpis.map((k, i) => (
        <div key={k.libelle} className={`indicateur${i === 0 ? ' principal' : ''}`}>
          <div className="libelle">{k.libelle}</div>
          <div className="valeur"><Valeur k={k} /></div>
          {k.evolution ? (
            <div className={`evolution ${k.evolution.favorable ? 'favorable' : 'defavorable'}`} title={k.evolution.favorable ? 'Évolution favorable' : 'Évolution défavorable'}>
              <span aria-hidden="true">{k.evolution.valeur > 0 ? '▲' : '▼'}</span> {k.evolution.valeur > 0 ? '+' : '−'}{fmtDec(Math.abs(k.evolution.valeur))}{k.evolution.unite ? ` ${k.evolution.unite}` : ''} sur un an
            </div>
          ) : (
            <div className="note">{k.note ?? ' '}</div>
          )}
        </div>
      ))}
    </div>
  );
}
