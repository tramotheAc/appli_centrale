import { describe, expect, it } from 'vitest';
import { construireReferentiel } from '../src/adaptateurs/demo/donneesFictives';
import type { Contexte } from '../src/domaine/types';
import { depuisUrl, versUrl } from '../src/etat/url';

const ref = construireReferentiel();

describe('le contexte est entièrement porté par l’URL', () => {
  it('fait l’aller-retour sans perte', () => {
    const ctx: Contexte = {
      sujet: 'vacance', perimetre: { agence: 'AG01', secteur: 'AG01-O' }, commune: '35238', residence: ref.residences.find((r) => r.insee === '35238')!.code,
      carte: 60, fond: 'ortho', couches: ['indicateur', 'residences', 'qpv'],
    };
    const lu = depuisUrl('#' + versUrl(ctx).toString(), ref);
    expect(lu).toEqual(ctx);
  });

  it('accepte l’exemple du cahier des charges', () => {
    const lu = depuisUrl('#theme=vacance&agence=AG01&commune=35238&res=R1003&carte=60', ref)!;
    expect(lu.sujet).toBe('vacance');
    expect(lu.perimetre).toEqual({ agence: 'AG01' });
    expect(lu.commune).toBe('35238');
    expect(lu.residence).toBe('R1003');
    expect(lu.carte).toBe(60);
  });

  it('ignore les valeurs inconnues du référentiel', () => {
    const lu = depuisUrl('#theme=impayes&agence=ZZ&commune=00000&sel=R1001,XX&carte=250', ref)!;
    expect(lu.perimetre).toEqual({});
    expect(lu.commune).toBeUndefined();
    expect(lu.selection).toEqual(['R1001']);
    expect(lu.carte).toBe(100);
  });

  it('renvoie null sans sujet valide', () => {
    expect(depuisUrl('#theme=inconnu', ref)).toBeNull();
    expect(depuisUrl('', ref)).toBeNull();
  });
});
