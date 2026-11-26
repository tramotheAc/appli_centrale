/**
 * Panneau statistiques : il incarne le rapport Power BI intégré du sujet.
 * Filtres appliqués par l'application, sélections renvoyées vers la carte, affichage compact
 * quand le volet est étroit (page « panneau » du rapport).
 */
import { useEffect, useRef, useState } from 'react';
import { svc } from '../adaptateurs';
import { exporterSelection } from '../carte/export';
import { sujet } from '../config/sujets.config';
import { DPE, DPE_COULEUR, fmtInt, somme } from '../domaine/format';
import { portee } from '../domaine/perimetre';
import { useStore } from '../etat/store';
import type { ChiffresCertifies } from '../ports/RapportPort';
import { Icone } from '../ui/Icone';
import { Classement } from './Classement';
import { Courbe12Mois } from './Courbe12Mois';
import { Indicateurs } from './Indicateurs';
import { TableauDetail } from './TableauDetail';

export function PanneauStats() {
  const ctx = useStore((s) => s.ctx);
  const ref = useStore((s) => s.ref);
  const [ch, setCh] = useState<ChiffresCertifies>();
  const [charge, setCharge] = useState(true);
  const [largeur, setLargeur] = useState(1000);
  const zone = useRef<HTMLElement>(null);
  const S = sujet(ctx.sujet);
  const cle = JSON.stringify([ctx.sujet, ctx.perimetre, ctx.commune, ctx.residence, ctx.selection]);

  const defile = useRef<HTMLDivElement>(null);
  useEffect(() => { defile.current?.scrollTo({ top: 0 }); }, [ctx.sujet]);

  useEffect(() => {
    let annule = false;
    setCharge(true);
    svc().rapport.chiffres(useStore.getState().ctx).then((c) => { if (!annule) { setCh(c); setCharge(false); } });
    return () => { annule = true; };
  }, [cle]);

  useEffect(() => {
    if (!zone.current) return;
    const ro = new ResizeObserver(([e]) => setLargeur(e.contentRect.width));
    ro.observe(zone.current);
    return () => ro.disconnect();
  }, []);

  const compact = largeur < 640;
  const st = useStore.getState;
  const res = ctx.residence ? ref.residence.get(ctx.residence) : undefined;
  const sel = ctx.selection?.length ? portee(ref, ctx).residencesFocus : [];

  return (
    <section className={`volet volet-stats${compact ? ' compact' : ''}${largeur < 400 ? ' mini' : ''}`} aria-label="Statistiques" ref={zone} aria-busy={charge}>
      <div className="defilement" ref={defile}>
        {ch && (
          <div className="stats" key={ctx.sujet}>
            <header className="tete-rapport">
              <div>
                <div className="nom-rapport">Rapport intégré : {ch.rapport} <span className="page-rapport">· page « {compact ? S.pagePanneau : S.pageComplete} »</span></div>
                <div className="filtres-recus">Filtres reçus de la carte : {ch.filtres.length ? ch.filtres.join(', ') : 'aucun, tout le patrimoine'}</div>
              </div>
              <span className="jeton vert" title={`Actualisé le ${ch.actualisation}`}><Icone nom="coche" taille={12} />Donnée certifiée</span>
            </header>

            {ch.vide ? (
              <div className="vide">
                <b>{ch.vide.titre}</b>
                <p>{ch.vide.message}</p>
                {ch.vide.proposition && <button type="button" className="bouton" onClick={() => st().setSujet(ch.vide!.proposition!)}>Voir l’investissement sur ce périmètre</button>}
              </div>
            ) : (
              <>
                {sel.length > 0 && (
                  <div className="barre-selection">
                    <span><b>{sel.length} résidences</b> sélectionnées sur la carte, {fmtInt(somme(sel, (r) => r.logements))} logements</span>
                    <div className="actions">
                      <button type="button" className="bouton second" onClick={() => exporterSelection(ref, ctx.selection!, 'geojson')}><Icone nom="telecharger" taille={13} />GeoJSON</button>
                      <button type="button" className="bouton second" onClick={() => exporterSelection(ref, ctx.selection!, 'csv')}><Icone nom="telecharger" taille={13} />CSV</button>
                      <button type="button" className="bouton-discret" onClick={() => st().effacer('selection')}>Effacer</button>
                    </div>
                  </div>
                )}
                {res && S.niveau === 'res' && (
                  <div className="barre-selection">
                    <b>{res.nom}</b>
                    <span>{res.adresse}, {ref.commune.get(res.insee)!.nom}</span>
                    <span>{res.logements} logements, {res.annee}</span>
                    <span>DPE <span className="dpe" style={{ background: DPE_COULEUR[res.dpe] }}>{DPE[res.dpe]}</span></span>
                    <button type="button" className="lien-interne" onClick={() => st().notifier('Ouverture de la résidence dans OùKilEst (démonstration).', `https://bento.interne/app/oukilest?res=${res.code}`)}>Fiche dans OùKilEst</button>
                  </div>
                )}
                <Indicateurs kpis={ch.kpis} />
                <div className="deux-colonnes">
                  <section className="bloc">
                    <h3>{ch.courbe.titre}</h3>
                    <Courbe12Mois titre={ch.courbe.titre} series={ch.courbe.series} format={ch.courbe.format} plafond={ch.courbe.plafond} />
                  </section>
                  <Classement key={ctx.sujet + cle} c={ch.classement} />
                </div>
                <TableauDetail key={'t' + ctx.sujet + cle} t={ch.tableau} />
              </>
            )}
            <footer className="source">
              <span>Source : rapport Power BI « {ch.rapport} », filtré avec vos droits, actualisé le {ch.actualisation}.</span>
              <button type="button" className="lien-interne" onClick={() => st().notifier('Ouvre le rapport Power BI complet, toutes pages, avec les mêmes filtres.', `https://app.powerbi.com/groups/me/reports/${encodeURIComponent(ch.rapport)}`)}>
                Ouvrir le rapport complet <Icone nom="externe" taille={12} />
              </button>
            </footer>
          </div>
        )}
      </div>
      {largeur < 150 && <div className="note-etroite" aria-hidden="true">Statistiques</div>}
    </section>
  );
}
