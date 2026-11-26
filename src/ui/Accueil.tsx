/**
 * Page d'accueil : les univers métier regroupés par famille. Chaque carte affiche
 * l'indicateur clé du sujet (chiffre certifié du rapport) et ouvre la consultation.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { svc } from '../adaptateurs';
import { poser, EXEMPLES } from '../assistant/orchestrateur';
import { FAMILLES, SUJETS, sujetsDe, type FamilleId } from '../config/sujets.config';
import { formater, fmtDec } from '../domaine/format';
import { libellePerimetre, perimetreDe } from '../domaine/perimetre';
import type { SujetId } from '../domaine/types';
import { lireDerniereVue } from '../etat/preferences';
import { useStore } from '../etat/store';
import { depuisUrl } from '../etat/url';
import type { Kpi } from '../ports/RapportPort';
import { Icone } from './Icone';
import { cascade } from './mouvement';

/** Teinte de chaque famille, prise dans les séries de la charte. */
const TEINTE: Record<FamilleId, string> = { gestion: 'var(--serie-1)', patrimoine: 'var(--serie-2)', pilotage: 'var(--serie-6)' };

interface Apercu { kpi?: Kpi; perimetre: string; outils: number }

export function Accueil() {
  const ref = useStore((s) => s.ref);
  const moi = useStore((s) => s.moi);
  const prefs = useStore((s) => s.prefs);
  const ouvrir = useStore((s) => s.ouvrirUnivers);
  const [apercus, setApercus] = useState<Partial<Record<SujetId, Apercu>>>({});
  const grille = useRef<HTMLDivElement>(null);

  /* Indicateur clé de chaque univers, sur le périmètre par défaut du sujet. */
  useEffect(() => {
    let annule = false;
    for (const s of SUJETS) {
      const perimetre = perimetreDe(s.perimetreDefaut, moi);
      const ctx = { sujet: s.id, perimetre, carte: s.carte, fond: 'plan', couches: [] };
      Promise.all([svc().rapport.chiffres(ctx), svc().catalogue.outils(s.id)]).then(([ch, outils]) => {
        if (!annule) setApercus((a) => ({ ...a, [s.id]: { kpi: ch.kpis[0], perimetre: libellePerimetre(ref, { perimetre }), outils: outils.length } }));
      });
    }
    return () => { annule = true; };
  }, [ref, moi]);

  useEffect(() => { if (grille.current) cascade([...grille.current.querySelectorAll('.univers')], 45); }, []);

  /* « Reprendre » : la dernière vue consultée, relue depuis son lien. */
  const reprise = useMemo(() => {
    const h = lireDerniereVue();
    const u = h ? depuisUrl(h, ref) : null;
    if (!h || !u?.sujet) return null;
    const s = SUJETS.find((x) => x.id === u.sujet)!;
    return { hash: h, libelle: `${s.libelle} sur ${libellePerimetre(ref, { perimetre: u.perimetre ?? {}, commune: u.commune })}` };
  }, [ref]);

  const prenom = moi.nom.split(' ')[0];
  return (
    <main className="accueil" id="zone-travail">
      <section className="accueil-tete">
        <div className="accueil-intro">
          <p className="surtitre">Consulter les données</p>
          <h1>Bonjour {prenom}, que voulez-vous regarder&nbsp;?</h1>
          <p>Choisissez un univers, ou posez votre question en haut : l’assistant vous emmène au bon endroit, sur le bon périmètre.</p>
          <div className="exemples">
            {EXEMPLES.slice(0, 4).map((x) => (
              <button key={x} type="button" className="exemple" onClick={() => { window.dispatchEvent(new CustomEvent('bento:question', { detail: x })); void poser(x); }}>{x}</button>
            ))}
          </div>
        </div>
        {reprise && (
          <button type="button" className="reprendre" onClick={() => { location.hash = reprise.hash; }}>
            <span className="reprendre-icone"><Icone nom="retour" taille={18} /></span>
            <span><small>Reprendre où vous en étiez</small><b>{reprise.libelle}</b></span>
            <Icone nom="fleche" taille={14} />
          </button>
        )}
      </section>

      <div className="familles" ref={grille}>
        {FAMILLES.map((f) => (
          <section key={f.id} className="famille" aria-labelledby={`famille-${f.id}`}>
            <header className="famille-tete">
              <span className="famille-icone" style={{ color: TEINTE[f.id] }}><Icone nom={f.icone} taille={20} /></span>
              <div>
                <h2 id={`famille-${f.id}`}>{f.libelle}</h2>
                <p>{f.description}</p>
              </div>
            </header>
            <div className="univers-grille">
              {sujetsDe(f.id).map((s) => {
                const a = apercus[s.id];
                const part = prefs[s.id] ?? s.carte;
                return (
                  <button key={s.id} type="button" className="univers" style={{ borderTopColor: TEINTE[f.id] }} onClick={() => ouvrir(s.id)}>
                    <span className="univers-haut">
                      <span className="univers-icone" style={{ color: TEINTE[f.id] }}><Icone nom={s.icone} taille={22} /></span>
                      <span className="aller" aria-hidden="true"><Icone nom="fleche" taille={14} /></span>
                    </span>
                    <span className="univers-nom">{s.libelle}</span>
                    <span className="univers-desc">{s.description}</span>
                    <span className="univers-kpi">
                      {a?.kpi ? (
                        <>
                          <span className="kpi-lib">{a.kpi.libelle}, {a.perimetre}</span>
                          <span className="kpi-ligne">
                            <b>{formater(a.kpi.valeur, a.kpi.format)}</b>
                            {a.kpi.evolution && (
                              <span className={a.kpi.evolution.favorable ? 'favorable' : 'defavorable'}>
                                {a.kpi.evolution.valeur > 0 ? '▲ +' : '▼ −'}{fmtDec(Math.abs(a.kpi.evolution.valeur))}{a.kpi.evolution.unite ? ` ${a.kpi.evolution.unite}` : ''}
                              </span>
                            )}
                          </span>
                        </>
                      ) : <span className="kpi-lib">Chargement du rapport…</span>}
                    </span>
                    <span className="univers-pied">
                      <span><Icone nom={part === 0 ? 'stats' : part >= 97 ? 'carte' : 'deux'} taille={13} />{part === 0 ? 'Statistiques' : `Carte ${part} %`}</span>
                      {a && <span><Icone nom="outils" taille={13} />{a.outils} outils</span>}
                      <span className="jeton vert"><Icone nom="coche" taille={11} />Certifié</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <footer className="accueil-pied">
        Les indicateurs viennent des rapports Power BI certifiés, avec vos droits. <kbd>Ctrl</kbd> <kbd>K</kbd> pour tout chercher.
      </footer>
    </main>
  );
}
