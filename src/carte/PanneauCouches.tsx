/** Panneau des couches : fonds de plan, couches métier, référentiels externes. */
import { basemaps, referentielsExternes } from '../config/couches.config';
import { sujet } from '../config/sujets.config';
import type { CoucheId } from '../domaine/types';
import { useStore } from '../etat/store';

const METIER: { id: CoucheId; libelle: string; aide?: string; symbole: string }[] = [
  { id: 'indicateur', libelle: 'Indicateur du sujet', symbole: 'rampe' },
  { id: 'residences', libelle: 'Résidences', aide: 'taille selon le nombre de logements', symbole: 'point' },
  { id: 'agences', libelle: 'Agences et secteurs', aide: 'avec le nom du responsable', symbole: 'agences' },
  { id: 'chantiers', libelle: 'Chantiers en cours', symbole: 'losange' },
  { id: 'operations', libelle: 'Opérations en développement', symbole: 'carre' },
];
const EXTERNES: { id: CoucheId; libelle: string; aide: string; symbole: string }[] = [
  { id: 'cadastre', libelle: referentielsExternes.cadastre.label, aide: `IGN, visibles à partir du zoom ${referentielsExternes.cadastre.minzoom}`, symbole: 'cadastre' },
  { id: 'qpv', libelle: referentielsExternes.qpv.label, aide: 'ANCT 2024', symbole: 'qpv' },
];

export function PanneauCouches({ contours, fondKo }: { contours: 'chargement' | 'ok' | 'echec'; fondKo: boolean }) {
  const ctx = useStore((s) => s.ctx);
  const setFond = useStore((s) => s.setFond);
  const basculer = useStore((s) => s.basculerCouche);
  const S = sujet(ctx.sujet);
  const ligne = (c: { id: CoucheId; libelle: string; aide?: string; symbole: string }, libelle = c.libelle) => (
    <label key={c.id} className="ligne-couche">
      <input type="checkbox" checked={ctx.couches.includes(c.id)} onChange={() => basculer(c.id)} />
      <span className={`symbole ${c.symbole}`} aria-hidden="true" />
      <span className="nom-couche">{libelle}{c.aide && <small>{c.aide}</small>}</span>
    </label>
  );
  return (
    <div className="flottant panneau-couches" id="panneau-couches">
      <section>
        <h3>Fond de plan</h3>
        <div className="fonds" role="radiogroup" aria-label="Fond de plan">
          {basemaps.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={ctx.fond === b.id} onClick={() => setFond(b.id)} title={b.meta.source}>{b.label}</button>
          ))}
        </div>
        {fondKo && <p className="etat-couche">Ce fond ne répond pas : fond uni affiché.</p>}
      </section>
      <section>
        <h3>Couches métier</h3>
        {METIER.map((c) => ligne(c, c.id === 'indicateur' ? `${S.indicateur.libelle} par commune` : c.libelle))}
        {contours === 'chargement' && <p className="etat-couche">Chargement des contours communaux…</p>}
      </section>
      <section>
        <h3>Référentiels externes</h3>
        {EXTERNES.map((c) => ligne(c))}
      </section>
    </div>
  );
}
