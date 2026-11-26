/**
 * Orchestration d'une question : l'agent comprend, l'application pilote l'interface,
 * le rapport fournit les chiffres, l'agent rédige. Trois niveaux de réponse.
 */
import { svc } from '../adaptateurs';
import { sujet } from '../config/sujets.config';
import { libellePerimetre } from '../domaine/perimetre';
import { useStore } from '../etat/store';

export async function poser(question: string) {
  const st = useStore.getState;
  const { assistant, rapport } = svc();
  if (st().page === 'accueil') useStore.setState({ page: 'consultation', animer: true });
  st().setNotice({ type: 'reflexion', texte: 'Recherche dans le catalogue des rapports et les modèles de données, avec vos droits…' });
  try {
    const intention = await assistant.comprendre(question, st().ctx);

    if (intention.niveau === 3) {
      st().setNotice({ type: 'manque', question, perimetre: libellePerimetre(st().ref, st().ctx) });
      return;
    }

    // Le lieu cité devient le périmètre ; sinon on garde celui de l'utilisateur.
    if (intention.lieu?.commune) st().perimetreCommune(intention.lieu.commune);
    else if (intention.lieu?.perimetre) st().setPerimetre(intention.lieu.perimetre);

    if (intention.niveau === 2) {
      st().setSujet(intention.sujet ?? 'dpe', st().ctx.carte < 40 ? 55 : undefined);
      const extraction = await assistant.extraire(intention, st().ctx);
      st().setNotice({ type: 'extraction', extraction, perimetre: libellePerimetre(st().ref, st().ctx) });
      return;
    }

    st().setSujet(intention.sujet ?? st().ctx.sujet, intention.carte);
    const ctx = st().ctx;
    const chiffres = await rapport.chiffres(ctx);
    const S = sujet(ctx.sujet);
    if (chiffres.vide) {
      st().setNotice({ type: 'info', texte: `${chiffres.vide.titre}. ${chiffres.vide.message}` });
      return;
    }
    const synthese = await assistant.synthese(intention, chiffres, libellePerimetre(st().ref, ctx));
    const raison = intention.raisonAffichage
      ?? (st().prefs[S.id] != null ? 'affichage selon votre réglage habituel pour ce sujet.' : `affichage suggéré pour ce sujet (carte ${S.carte} %).`);
    st().setNotice({ type: 'certifie', intention: { ...intention, raisonAffichage: raison }, synthese, sansLieu: !intention.lieu });
  } catch (e) {
    st().setNotice({ type: 'info', texte: `L’assistant n’a pas pu répondre : ${(e as Error).message}` });
  }
}

export const EXEMPLES = [
  'Où sont les logements vacants sur l’agence Rennes Nord ?',
  'Évolution des impayés à Brest',
  'Quelles communes cibler pour investir ?',
  'Liste des logements DPE F ou G avec une chaudière gaz de plus de 15 ans',
  'Taux de satisfaction des locataires par résidence',
];
