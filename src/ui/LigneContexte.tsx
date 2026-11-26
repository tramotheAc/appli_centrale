/**
 * Ligne de contexte, sur une seule ligne : univers (ouvre le volet), « sur [périmètre] », pastilles de sélection
 * (orange, effaçables), puis à droite l'affichage, le partage et les outils.
 */
import { useEffect, useState } from 'react';
import { svc } from '../adaptateurs';
import { appConfig } from '../config/app.config';
import { famille, sujet } from '../config/sujets.config';
import { filtreActif } from '../domaine/perimetre';
import { useStore } from '../etat/store';
import { versUrl } from '../etat/url';
import { Icone } from './Icone';
import { SelecteurPerimetre } from './SelecteurPerimetre';

export function LigneContexte() {
  const ctx = useStore((s) => s.ctx);
  const ref = useStore((s) => s.ref);
  const prefs = useStore((s) => s.prefs);
  const st = useStore.getState;
  const [nbOutils, setNbOutils] = useState(0);
  const S = sujet(ctx.sujet);

  useEffect(() => { svc().catalogue.outils(ctx.sujet).then((o) => setNbOutils(o.length)); }, [ctx.sujet]);

  const mode = ctx.carte >= 97 ? 'carte' : ctx.carte <= 3 ? 'stats' : 'deux';
  const versMode = (m: 'carte' | 'deux' | 'stats') => {
    const p = prefs[S.id];
    st().setCarte(m === 'carte' ? 100 : m === 'stats' ? 0 : p != null && p > 3 && p < 97 ? p : S.carte > 3 && S.carte < 97 ? S.carte : 50, { memoriser: true, animer: true });
  };
  const partager = () => {
    const url = `${appConfig.urlPublique}#${versUrl(ctx).toString()}`;
    const ok = () => st().notifier('Lien copié : il rouvre exactement cette vue.', url);
    try { navigator.clipboard.writeText(url).then(ok, ok); } catch { ok(); }
  };
  const ecart = prefs[S.id] != null && prefs[S.id] !== S.carte;

  return (
    <div className="ligne-contexte">
      <button type="button" id="bouton-univers" className="bouton-univers" aria-haspopup="dialog" aria-expanded={useStore.getState().volet}
        onClick={() => st().ouvrirVolet(true)} title="Changer d’univers">
        <span className="icone-univers"><Icone nom={S.icone} taille={16} /></span>
        <span className="famille-courante">{famille(S.famille).libelle}</span>
        <b>{S.libelle}</b>
        <Icone nom="fleche" taille={12} />
      </button>
      <span className="mot-sur">sur</span>
      <SelecteurPerimetre />
      {ctx.selection?.length ? (
        <span className="pastille-selection">Sélection : {ctx.selection.length} résidences
          <button type="button" aria-label="Effacer la sélection" onClick={() => st().effacer('selection')}><Icone nom="croix" taille={11} /></button></span>
      ) : (
        <>
          {ctx.commune && filtreActif(ctx.perimetre) && (
            <span className="pastille-selection">{ref.commune.get(ctx.commune)?.nom}
              <button type="button" aria-label={`Retirer ${ref.commune.get(ctx.commune)?.nom}`} onClick={() => st().effacer('commune')}><Icone nom="croix" taille={11} /></button></span>
          )}
          {ctx.residence && (
            <span className="pastille-selection">{ref.residence.get(ctx.residence)?.nom}
              <button type="button" aria-label={`Retirer ${ref.residence.get(ctx.residence)?.nom}`} onClick={() => st().effacer('residence')}><Icone nom="croix" taille={11} /></button></span>
          )}
        </>
      )}
      <div className="contexte-droite">
        {ecart && <button type="button" className="lien-interne suggestion" onClick={() => st().revenirSuggestion()} title={`Suggestion pour ce sujet : carte ${S.carte} %`}>
          <Icone nom="retour" taille={12} />Revenir à la suggestion</button>}
        <div className="bascule-affichage" role="group" aria-label="Affichage">
          {([['carte', 'Carte', 'carte'], ['deux', 'Les deux', 'deux'], ['stats', 'Statistiques', 'stats']] as const).map(([m, lib, ic]) => (
            <button key={m} type="button" aria-pressed={mode === m} title={lib} onClick={() => versMode(m)} disabled={S.niveau === 'none' && m !== 'stats'}>
              <Icone nom={ic} taille={14} /><span className="lib">{lib}</span>
            </button>
          ))}
        </div>
        <button type="button" className="bouton-contexte" onClick={partager} title="Copier le lien de cette vue"><Icone nom="lien" taille={14} /><span className="lib">Partager</span></button>
        <button type="button" className="bouton-contexte" onClick={() => st().ouvrirTiroir(true)} aria-haspopup="dialog">
          <Icone nom="outils" taille={14} /><span>Outils</span><span className="compteur">{nbOutils}</span>
        </button>
      </div>
    </div>
  );
}
