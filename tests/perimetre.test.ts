import { describe, expect, it } from 'vitest';
import { construireReferentiel, UTILISATEUR_DEMO } from '../src/adaptateurs/demo/donneesFictives';
import { libellePerimetre, perimetreDe, portee, typePerimetre } from '../src/domaine/perimetre';

const ref = construireReferentiel();
const moi = UTILISATEUR_DEMO;

describe('périmètre', () => {
  it('« mon secteur » ne garde que les résidences du secteur', () => {
    const pt = portee(ref, { perimetre: perimetreDe('mine', moi) });
    expect(pt.residences.length).toBeGreaterThan(0);
    expect(pt.residences.every((r) => r.secteur === moi.secteur)).toBe(true);
    expect(typePerimetre({ perimetre: perimetreDe('mine', moi) }, moi)).toBe('mine');
  });

  it('une commune cliquée restreint le focus sans changer le périmètre', () => {
    const p = perimetreDe('agenceMine', moi);
    const base = portee(ref, { perimetre: p });
    const insee = base.communes[0].insee;
    const pt = portee(ref, { perimetre: p, commune: insee });
    expect(pt.communes).toEqual(base.communes);
    expect(pt.residencesFocus.every((r) => r.insee === insee && r.agence === moi.agence)).toBe(true);
  });

  it('une sélection cartographique remplace le focus', () => {
    const codes = ref.residences.slice(0, 3).map((r) => r.code);
    const pt = portee(ref, { perimetre: {}, selection: codes });
    expect(pt.residencesFocus.map((r) => r.code)).toEqual(codes);
  });

  it('chaque résidence a un secteur avec un responsable (référentiel de clés)', () => {
    expect(ref.residences.every((r) => ref.secteur.get(r.secteur)?.responsable)).toBe(true);
    expect(libellePerimetre(ref, { perimetre: {} })).toBe('tout le patrimoine');
  });
});
