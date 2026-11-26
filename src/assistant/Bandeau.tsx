/**
 * Bandeau de l'assistant : une ligne fine, repliable. Il ne s'agrandit que pour une
 * extraction (niveau 2) ou une donnée absente (niveau 3).
 */
import { useState } from 'react';
import { svc } from '../adaptateurs';
import { exporterCsv } from '../carte/export';
import { fmtInt } from '../domaine/format';
import { useStore, type Notice } from '../etat/store';
import { Icone } from '../ui/Icone';
import { EXEMPLES, poser } from './orchestrateur';

function Etincelle() {
  return <span className="etincelle" aria-hidden="true"><Icone nom="etincelle" taille={15} plein /></span>;
}

function Extraction({ n }: { n: Extract<Notice, { type: 'extraction' }> }) {
  const [voir, setVoir] = useState(false);
  const [demande, setDemande] = useState<string>();
  const e = n.extraction, st = useStore.getState;
  return (
    <>
      <p>
        <span className="jeton ambre"><Icone nom="alerte" taille={12} />Extraction à la demande, non certifiée</span>{' '}
        Aucun rapport ne présente cette liste. Je l’ai extraite du modèle « {e.modele} » avec vos droits : <b>{fmtInt(e.lignes.length)} {e.libelle}</b> dans <b>{e.residences.length} résidences</b> sur {n.perimetre}.
        <span className="trace"> Lecture seule, plafond de {fmtInt(e.plafond)} lignes, trace {e.traceId}.</span>
      </p>
      {e.lignes.length > 0 && (
        <div className="cadre-table apercu">
          <table>
            <thead><tr>{e.colonnes.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>{e.lignes.slice(0, 3).map((l) => <tr key={l[0]}>{l.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      <div className="actions">
        {e.lignes.length > 0 && <button type="button" className="bouton" onClick={() => exporterCsv('extraction-dpe-fg-chaudiere-gaz.csv', e.colonnes, e.lignes)}><Icone nom="telecharger" taille={13} />Télécharger le CSV ({fmtInt(e.lignes.length)})</button>}
        {e.residences.length > 0 && <button type="button" className="bouton second" onClick={() => { st().setSelection(e.residences); if (st().ctx.carte < 40) st().setCarte(60, { animer: true }); }}>Sélectionner ces {e.residences.length} résidences sur la carte</button>}
        <button type="button" className="bouton second" aria-expanded={voir} onClick={() => setVoir(!voir)}>{voir ? 'Masquer la requête' : 'Voir la requête'}</button>
        {demande ? <span className="jeton vert"><Icone nom="coche" taille={12} />Demande {demande} transmise</span>
          : <button type="button" className="bouton-discret" onClick={async () => setDemande((await svc().assistant.signalerBesoin(`Rapport pérenne : ${e.libelle}`, n.perimetre)).ref)}>Demander un rapport pérenne</button>}
      </div>
      {voir && <pre className="bloc-code" aria-label={`Requête ${e.langage}`}>{e.requete}</pre>}
    </>
  );
}

function Manque({ n }: { n: Extract<Notice, { type: 'manque' }> }) {
  const st = useStore.getState;
  return (
    <>
      <p>
        <span className="jeton">Donnée non disponible</span>{' '}
        <b>« {n.question} »</b> : aucune source connectée ne contient cette donnée (rapports Power BI, modèles de données, entrepôt patrimoine). Je n’invente pas de chiffre.
      </p>
      <div className="actions">
        {n.besoin ? (
          <span className="jeton vert"><Icone nom="coche" taille={12} />
            {n.besoin.doublons.length ? `Regroupé avec ${n.besoin.ref} : ${n.besoin.doublons[0]}` : `Besoin ${n.besoin.ref} transmis à l’équipe data (question, périmètre : ${n.besoin.perimetre})`}
          </span>
        ) : (
          <button type="button" className="bouton" onClick={async () => {
            const b = await svc().assistant.signalerBesoin(n.question, n.perimetre);
            st().setNotice({ ...n, besoin: b });
          }}>Transmettre le besoin à l’équipe data</button>
        )}
        <span className="aide">ou regardez un sujet proche dans les onglets.</span>
      </div>
    </>
  );
}

export function Bandeau() {
  const notice = useStore((s) => s.notice);
  const replie = useStore((s) => s.noticeRepliee);
  const st = useStore.getState;
  if (!notice) return null;
  const grand = notice.type === 'extraction' || notice.type === 'manque';

  let resume = '';
  if (notice.type === 'certifie') resume = notice.synthese.phrase;
  else if (notice.type === 'extraction') resume = `Extraction non certifiée : ${notice.extraction.lignes.length} lignes`;
  else if (notice.type === 'manque') resume = `Donnée non disponible : « ${notice.question} »`;
  else if (notice.type === 'info') resume = notice.texte;
  else if (notice.type === 'accueil') resume = 'Posez une question en haut, ou explorez directement.';

  return (
    <div className={`bandeau-ia${grand && !replie ? ' grand' : ''}${replie ? ' replie' : ''}`} role="region" aria-label="Assistant" aria-live="polite">
      {notice.type === 'reflexion' ? <span className="rouet" aria-hidden="true" /> : <Etincelle />}
      <div className="contenu-ia">
        {replie ? <p className="resume">{resume}</p> : (
          <>
            {notice.type === 'reflexion' && <p>{notice.texte}</p>}
            {notice.type === 'accueil' && (
              <>
                <p>Posez une question en haut, ou explorez directement : sujets, périmètre, couches de la carte. Par exemple :</p>
                <div className="exemples">{EXEMPLES.map((x) => <button key={x} type="button" className="exemple" onClick={() => { window.dispatchEvent(new CustomEvent('bento:question', { detail: x })); void poser(x); }}>{x}</button>)}</div>
              </>
            )}
            {notice.type === 'info' && <p>{notice.texte}</p>}
            {notice.type === 'certifie' && (
              <p>
                <span className="jeton vert"><Icone nom="coche" taille={12} />Donnée certifiée</span>{' '}
                {notice.synthese.phrase} <span className="aide">Côté affichage, {notice.intention.raisonAffichage}</span>
                {notice.sansLieu && <> <span className="aide">Aucun lieu cité : j’ai gardé votre périmètre,</span> <button type="button" className="lien-interne" onClick={() => document.getElementById('jeton-perimetre')?.click()}>le changer</button>.</>}
                <span className="trace"> Source : {notice.synthese.source}.</span>
              </p>
            )}
            {notice.type === 'extraction' && <Extraction n={notice} />}
            {notice.type === 'manque' && <Manque n={notice} />}
          </>
        )}
      </div>
      {notice.type !== 'reflexion' && (
        <div className="commandes-ia">
          {notice.type !== 'accueil' && <button type="button" className="lien-discret" aria-expanded={!replie} onClick={() => st().replierNotice(!replie)}>{replie ? 'Déplier' : 'Replier'}</button>}
          <button type="button" className="lien-discret" onClick={() => st().setNotice(null)}>Masquer</button>
        </div>
      )}
    </div>
  );
}
