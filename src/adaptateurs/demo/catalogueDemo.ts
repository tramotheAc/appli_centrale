/** Catalogue Bento de démonstration : les outils liés à chaque sujet et leurs paramètres d'ouverture. */
import { appConfig } from '../../config/app.config';
import type { Contexte, Referentiel, SujetId } from '../../domaine/types';
import type { CataloguePort, Outil, TypeOutil } from '../../ports/CataloguePort';

const P_RES = { insee: 'insee', residence: 'res', agence: 'agence', secteur: 'secteur' } as const;
const P_COM = { insee: 'insee', agence: 'agence' } as const;
const o = (id: string, nom: string, type: TypeOutil, description: string, sujets: SujetId[], parametres: Outil['parametres'] = P_RES, pub = ['GRP-Agences', 'GRP-Siege']): Outil =>
  ({ id, nom, type, description, sujets, url: `${appConfig.urlApplis}/${id}`, parametres, public: pub });

export const OUTILS: Outil[] = [
  o('pbi-vacance', 'Suivi de la vacance', 'consultation', 'Le rapport Power BI complet, toutes pages, pour l’analyse détaillée.', ['vacance']),
  o('remise-location', 'Remise en location', 'saisie', 'Suivi des logements à relouer : état des lieux, travaux, visites.', ['vacance']),
  o('flow-relance-rel', 'Relance des travaux de remise en état', 'robot', 'Flux Power Automate qui relance les entreprises à J+7.', ['vacance']),
  o('oukilest', 'OùKilEst, atlas du patrimoine', 'consultation', 'Fiche résidence complète : bâtiments, cages, logements, référentiels.', ['vacance', 'dpe', 'impayes']),
  o('apurement', "Plans d'apurement", 'saisie', 'Créer et suivre les plans avec les ménages, échéancier, accords.', ['impayes']),
  o('flow-relance-imp', 'Relance amiable J+10', 'robot', 'Envoi automatique des courriers et SMS de relance.', ['impayes']),
  o('pbi-recouvrement', 'Tableau de bord recouvrement', 'consultation', 'Rapport complet : ancienneté de la dette, contentieux.', ['impayes']),
  o('agent-export-dette', 'Export des ménages en dette', 'agent', 'Liste nominative selon vos droits, au format Excel.', ['impayes'], P_RES, ['GRP-Recouvrement']),
  o('programmation', 'Programmation des travaux', 'saisie', 'Inscrire une résidence au plan pluriannuel, chiffrage.', ['dpe']),
  o('ged-diagnostics', 'Diagnostics et DPE', 'consultation', 'Les rapports de diagnostic signés, par bâtiment.', ['dpe']),
  o('flow-dpe', 'Alerte échéance DPE', 'robot', 'Prévient le chargé de patrimoine six mois avant expiration.', ['dpe']),
  o('agent-note-res', 'Note de synthèse résidence', 'agent', 'Rédige une note avec l’historique des travaux et les scénarios.', ['dpe', 'vacance']),
  o('simulateur', "Simulateur d'opération", 'saisie', "Bilan prévisionnel d'une opération neuve ou d'une acquisition.", ['invest'], P_COM),
  o('dvf', 'Données foncières (DVF)', 'consultation', 'Transactions récentes et prix au m² autour d’une commune.', ['invest'], P_COM),
  o('agent-note-commune', "Note d'opportunité communale", 'agent', "Rédige une note de deux pages pour le comité d'engagement.", ['invest'], P_COM),
  o('flow-veille', 'Veille des appels à projets', 'robot', 'Collecte chaque lundi les consultations des collectivités.', ['invest'], P_COM),
  o('caleol', "Commission d'attribution", 'saisie', 'Préparer les dossiers et enregistrer les décisions de la CALEOL.', ['demande'], P_COM),
  o('pbi-demande', 'Analyse de la demande', 'consultation', 'Profil des demandeurs, typologies demandées, motifs.', ['demande'], P_COM),
  o('flow-rapprochement', 'Rapprochement demandes et logements libérés', 'robot', 'Propose chaque matin trois candidats par logement libéré.', ['demande'], P_COM),
  o('pbi-budget', 'Suivi budgétaire détaillé', 'consultation', 'Le rapport complet par compte et par centre de coût.', ['budget'], { agence: 'agence' }),
  o('engagements', 'Engagements de dépenses', 'saisie', 'Saisir un bon de commande, suivre sa validation.', ['budget'], { agence: 'agence' }),
  o('flow-cloture', 'Clôture mensuelle', 'robot', 'Rapproche les écritures et prévient les contrôleurs de gestion.', ['budget'], { agence: 'agence' }),
];

export class CatalogueDemo implements CataloguePort {
  constructor(private readonly ref: Referentiel) {}

  async outils(sujet: SujetId) {
    return OUTILS.filter((t) => t.sujets.includes(sujet));
  }

  lienOuverture(outil: Outil, ctx: Contexte) {
    const q = new URLSearchParams();
    const res = ctx.residence ? this.ref.residence.get(ctx.residence) : undefined;
    const val: Record<string, string | undefined> = {
      insee: ctx.commune ?? res?.insee,
      residence: ctx.residence,
      agence: ctx.perimetre.agence,
      secteur: ctx.perimetre.secteur,
      collaborateur: ctx.perimetre.collab,
      selection: ctx.selection?.join(','),
    };
    for (const [cle, param] of Object.entries(outil.parametres)) if (param && val[cle]) q.set(param, val[cle]!);
    q.set('sujet', ctx.sujet);
    return `${outil.url}?${q.toString()}`;
  }
}
