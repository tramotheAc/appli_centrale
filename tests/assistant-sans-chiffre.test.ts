/**
 * Règle absolue : l'assistant comprend et rédige, il ne calcule jamais un chiffre affiché.
 * Tout nombre de sa phrase doit se retrouver tel quel dans les chiffres du rapport certifié.
 */
import { describe, expect, it } from 'vitest';
import { AssistantDemo } from '../src/adaptateurs/demo/assistantDemo';
import { construireReferentiel, UTILISATEUR_DEMO } from '../src/adaptateurs/demo/donneesFictives';
import { RapportDemo } from '../src/adaptateurs/demo/rapportDemo';
import { formater, fmtDec } from '../src/domaine/format';
import type { Contexte } from '../src/domaine/types';

const ref = construireReferentiel();
const rapport = new RapportDemo(ref);
const ia = new AssistantDemo(ref, UTILISATEUR_DEMO);
const base: Contexte = { sujet: 'vacance', perimetre: { agence: 'AG01' }, carte: 60, fond: 'plan', couches: [] };

describe('l’assistant ne calcule aucun chiffre', () => {
  for (const sujet of ['vacance', 'impayes', 'dpe', 'invest', 'demande', 'budget'] as const) {
    it(`synthèse « ${sujet} » : chaque nombre cité vient du rapport`, async () => {
      const ctx = { ...base, sujet };
      const ch = await rapport.chiffres(ctx);
      const s = await ia.synthese({ question: 'q', niveau: 1, sujet, nature: 'quantite' }, ch, 'l’agence');
      const autorises = new Set(ch.kpis.flatMap((k) => [formater(k.valeur, k.format), k.evolution ? fmtDec(Math.abs(k.evolution.valeur)) : '']));
      for (const v of s.valeursCitees) {
        const coeur = v.replace(/^[+−]/, '').replace(/ (pt|pts)$/, '');
        expect([...autorises].some((a) => a && (a === v || a === coeur))).toBe(true);
      }
      // Les nombres de la phrase : soit une valeur citée, soit un libellé du rapport (« sous 25 % … »).
      const libelles = ch.kpis.map((k) => k.libelle.toLowerCase()).join(' ');
      const nombres = (s.phrase.match(/\d[\d\s\u202f,]*/g) ?? []).map((n) => n.replace(/[\s\u202f,]+$/, ''));
      for (const n of nombres) expect(s.valeursCitees.some((v) => v.includes(n)) || libelles.includes(n)).toBe(true);
    });
  }

  it('classe une donnée inexistante en niveau 3 et une liste en niveau 2', async () => {
    expect((await ia.comprendre('Taux de satisfaction des locataires par résidence', base)).niveau).toBe(3);
    expect((await ia.comprendre('Liste des logements DPE F ou G avec une chaudière gaz', base)).niveau).toBe(2);
    const i = await ia.comprendre('Où sont les logements vacants à Rennes ?', base);
    expect(i).toMatchObject({ niveau: 1, sujet: 'vacance', nature: 'ou', carte: 70, lieu: { commune: '35238' } });
  });

  it('une extraction expose sa requête, son plafond et sa trace', async () => {
    const e = await ia.extraire({ question: 'liste', niveau: 2, nature: 'liste' }, base);
    expect(e.requete).toMatch(/EVALUATE/);
    expect(e.requete).toMatch(/TOPN \( 5000/);
    expect(e.traceId).toMatch(/^EXT-/);
    expect(e.lignes.length).toBeLessThanOrEqual(e.plafond);
  });
});
