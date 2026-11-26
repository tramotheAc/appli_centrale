/**
 * Assistant de démonstration. Il imite le comportement attendu de l'agent MCP :
 * comprendre la question, piloter l'interface, rédiger à partir des chiffres reçus.
 * Il ne calcule aucun chiffre : la synthèse recopie les valeurs mises en forme du rapport.
 */
import { appConfig } from '../../config/app.config';
import { sujet as sujetDef } from '../../config/sujets.config';
import { DPE, formater, norm, rnd } from '../../domaine/format';
import { portee } from '../../domaine/perimetre';
import type { Contexte, Referentiel, SujetId, Utilisateur } from '../../domaine/types';
import type { AssistantPort, BesoinNonCouvert, Extraction, Intention, NatureQuestion, Synthese } from '../../ports/AssistantPort';
import type { ChiffresCertifies } from '../../ports/RapportPort';

const MOTS: [SujetId, RegExp][] = [
  ['vacance', /vacan|vide|relou|libre/],
  ['impayes', /impay|dette|recouvr|retard de loyer/],
  ['dpe', /dpe|energ|renov|rehab|passoire|thermi|chaudi|isol/],
  ['invest', /invest|strateg|opportun|foncier|construi|developp|cibler|implant/],
  ['demande', /demande|attribu|attente|tension|candidat/],
  ['budget', /budget|financ|depense|autofinanc|maintenance/],
];

/** Besoins déjà remontés (pour regrouper les doublons). */
const BESOINS_CONNUS = [
  { ref: 'BES-0098', motif: /satisfaction|enquete/, libelle: 'Satisfaction des locataires par résidence', n: 3 },
  { ref: 'BES-0121', motif: /sinistr|degat/, libelle: 'Sinistres déclarés par bâtiment', n: 2 },
  { ref: 'BES-0130', motif: /amiante/, libelle: 'Repérage amiante avant travaux', n: 1 },
];

export class AssistantDemo implements AssistantPort {
  private besoins = 37;
  constructor(private readonly ref: Referentiel, private readonly moi: Utilisateur) {}

  nombreBesoins() {
    return this.besoins;
  }

  async comprendre(question: string, ctx: Contexte): Promise<Intention> {
    await new Promise((r) => setTimeout(r, 550));
    const t = ` ${norm(question).replace(/[^a-z0-9]+/g, ' ')} `;
    const sujet = MOTS.find(([, re]) => re.test(t))?.[0];
    const manque = /(satisfaction|enquete|sinistr|amiante|plainte|bruit|degat)/.test(t);
    const liste = /(liste|lister|export|extraction|extrai|fichier|csv|excel)/.test(t);
    const nature: NatureQuestion = liste ? 'liste'
      : /( ou sont | ou se | ou est | ou trouver | carte | localis| situe)/.test(t) ? 'ou'
      : /(evolution|tendance|compar|depuis|historique|par mois)/.test(t) ? 'evolution'
      : /(combien|nombre|total|taux|montant)/.test(t) ? 'quantite' : 'autre';

    // Lieu : commune, agence, département, ou « mon secteur ».
    let lieu: Intention['lieu'];
    let meilleure = '';
    for (const c of this.ref.communes) {
      const n = ` ${norm(c.nom).replace(/[^a-z0-9]+/g, ' ').trim()} `;
      if (t.includes(n) && n.length > meilleure.length) { meilleure = n; lieu = { commune: c.insee, libelle: c.nom }; }
    }
    for (const a of this.ref.agences) {
      const n = ` agence ${norm(a.nom.replace(/^Agence /, '')).replace(/[^a-z0-9]+/g, ' ').trim()} `;
      if (t.includes(n)) lieu = { perimetre: { agence: a.code }, libelle: a.nom };
    }
    for (const [code, nom] of Object.entries(this.ref.departements)) {
      if (t.includes(` ${norm(nom.replace(/ \(\d+\)$/, '')).replace(/[^a-z0-9]+/g, ' ').trim()} `)) lieu = { perimetre: { dept: code }, libelle: nom };
    }
    if (/mon secteur|mon perimetre|chez moi/.test(t)) lieu = { perimetre: { agence: this.moi.agence, secteur: this.moi.secteur }, libelle: 'votre secteur' };
    if (/mon agence/.test(t)) lieu = { perimetre: { agence: this.moi.agence }, libelle: 'votre agence' };

    const niveau: 1 | 2 | 3 = manque ? 3 : liste ? 2 : sujet || lieu ? 1 : 3;
    const s = sujetDef(sujet ?? (liste ? 'dpe' : ctx.sujet));
    let carte: number | undefined, raison: string | undefined;
    if (niveau === 1) {
      if (s.niveau === 'none') { carte = 0; raison = "ce sujet n'a pas de lecture géographique, les statistiques occupent l'écran."; }
      else if (nature === 'ou') { carte = 70; raison = 'la carte est mise en avant car votre question porte sur la localisation.'; }
      else if (nature === 'evolution' || nature === 'quantite') { carte = 30; raison = 'les statistiques sont mises en avant car votre question porte sur une évolution ou une quantité.'; }
    }
    return { question, niveau, sujet: niveau === 3 ? undefined : s.id, nature, lieu, carte, raisonAffichage: raison };
  }

  async synthese(intention: Intention, ch: ChiffresCertifies, perimetre: string): Promise<Synthese> {
    const s = sujetDef(intention.sujet ?? 'vacance');
    const [k0, k1] = ch.kpis;
    const v0 = formater(k0.valeur, k0.format), v1 = k1 ? formater(k1.valeur, k1.format) : '';
    const valeursCitees = [v0, v1].filter(Boolean);
    let phrase = `${s.libelle} sur ${perimetre} : ${k0.libelle.toLowerCase()} ${v0}`;
    if (k1) phrase += `, ${k1.libelle.toLowerCase()} ${v1}`;
    if (k0.evolution) {
      const e = k0.evolution, ev = `${e.valeur > 0 ? '+' : '−'}${formater(Math.abs(e.valeur), 'decimal')}${e.unite ? ' ' + e.unite : ''}`;
      valeursCitees.push(ev);
      phrase += ` (${ev} sur un an, ${e.favorable ? 'en amélioration' : 'en dégradation'})`;
    }
    return { phrase: phrase + '.', valeursCitees, source: `rapport « ${ch.rapport} », actualisé le ${ch.actualisation}` };
  }

  async extraire(_intention: Intention, ctx: Contexte): Promise<Extraction> {
    await new Promise((r) => setTimeout(r, 400));
    const pt = portee(this.ref, ctx), g = rnd('extr' + JSON.stringify(ctx.perimetre) + ctx.commune);
    const lignes: string[][] = [], codes = new Set<string>();
    for (const r of pt.residencesFocus.filter((x) => x.dpe >= 5)) {
      const n = 1 + Math.floor(g() * Math.min(6, r.logements / 10));
      for (let i = 0; i < n; i++) {
        const an = 2003 + Math.floor(g() * 8);
        lignes.push([`${r.code}-${'ABC'[Math.floor(g() * 3)]}${String(1 + Math.floor(g() * 40)).padStart(2, '0')}`, r.nom, r.adresse,
          this.ref.commune.get(r.insee)!.nom, DPE[r.dpe], String(an), `${2026 - an} ans`]);
        codes.add(r.code);
      }
    }
    const p = ctx.perimetre;
    const filtre = ctx.commune ? `,\n    'Patrimoine'[Code INSEE] = "${ctx.commune}"`
      : p.secteur ? `,\n    'Patrimoine'[Secteur] = "${this.ref.secteur.get(p.secteur)?.nom}"`
      : p.agence ? `,\n    'Patrimoine'[Agence] = "${this.ref.agence.get(p.agence)?.nom}"` : '';
    const requete = `EVALUATE\nTOPN ( ${appConfig.plafondExtraction},\n  CALCULATETABLE (\n    SELECTCOLUMNS ( 'Logements',\n      "Logement", 'Logements'[Code],\n      "Résidence", 'Patrimoine'[Résidence],\n      "Adresse", 'Patrimoine'[Adresse],\n      "Commune", 'Patrimoine'[Commune],\n      "DPE", 'Logements'[Classe DPE],\n      "Pose chaudière", 'Equipements'[Année pose] ),\n    'Logements'[Classe DPE] IN { "F", "G" },\n    'Equipements'[Type] = "Chaudière gaz individuelle",\n    'Equipements'[Âge] > 15${filtre}\n  )\n)`;
    return {
      langage: 'DAX', modele: 'Patrimoine et équipements', requete,
      colonnes: ['Logement', 'Résidence', 'Adresse', 'Commune', 'DPE', 'Pose', 'Âge chaudière'],
      lignes: lignes.slice(0, appConfig.plafondExtraction), residences: [...codes],
      tronque: lignes.length > appConfig.plafondExtraction, plafond: appConfig.plafondExtraction,
      traceId: `EXT-20261126-${String(Math.floor(g() * 9000) + 1000)}`,
      libelle: 'logements DPE F ou G avec une chaudière gaz de plus de 15 ans',
    };
  }

  async signalerBesoin(question: string, perimetre: string): Promise<BesoinNonCouvert> {
    await new Promise((r) => setTimeout(r, 300));
    const t = norm(question);
    const doublon = BESOINS_CONNUS.find((b) => b.motif.test(t));
    if (doublon) {
      doublon.n++;
      return { ref: doublon.ref, question, perimetre, doublons: [`${doublon.libelle} (${doublon.n} demandes regroupées)`], total: this.besoins };
    }
    this.besoins++;
    return { ref: `BES-${String(106 + this.besoins).padStart(4, '0')}`, question, perimetre, doublons: [], total: this.besoins };
  }
}
