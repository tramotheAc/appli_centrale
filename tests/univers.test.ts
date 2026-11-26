import { beforeEach, describe, expect, it } from 'vitest';
import { construireReferentiel, UTILISATEUR_DEMO } from '../src/adaptateurs/demo/donneesFictives';
import { FAMILLES, SUJETS, sujetsDe } from '../src/config/sujets.config';
import { useStore } from '../src/etat/store';
import { depuisUrl } from '../src/etat/url';

const ref = construireReferentiel();

describe('accueil et univers', () => {
  beforeEach(() => useStore.getState().initialiser(ref, UTILISATEUR_DEMO, null));

  it('chaque sujet appartient à une famille, et chaque famille a au moins un univers', () => {
    expect(FAMILLES.flatMap((f) => sujetsDe(f.id)).length).toBe(SUJETS.length);
    for (const f of FAMILLES) expect(sujetsDe(f.id).length).toBeGreaterThan(0);
  });

  it('sans contexte dans l’URL, on arrive sur l’accueil', () => {
    expect(useStore.getState().page).toBe('accueil');
  });

  it('un lien avec contexte ouvre directement la consultation', () => {
    useStore.getState().initialiser(ref, UTILISATEUR_DEMO, depuisUrl('#theme=impayes&agence=AG01', ref));
    expect(useStore.getState().page).toBe('consultation');
    expect(useStore.getState().ctx.sujet).toBe('impayes');
  });

  it('depuis l’accueil, un univers s’ouvre sur son périmètre par défaut', () => {
    const st = useStore.getState;
    st().ouvrirUnivers('invest');
    expect(st().page).toBe('consultation');
    expect(st().ctx.perimetre).toEqual({});
    expect(st().ctx.carte).toBe(30);
    st().allerAccueil();
    st().ouvrirUnivers('vacance');
    expect(st().ctx.perimetre).toEqual({ agence: UTILISATEUR_DEMO.agence, secteur: UTILISATEUR_DEMO.secteur });
  });

  it('depuis le volet, changer d’univers garde le périmètre et la sélection', () => {
    const st = useStore.getState;
    st().ouvrirUnivers('vacance');
    st().setPerimetre({ agence: 'AG04' });
    st().setSelection(['R1001']);
    st().ouvrirVolet(true);
    st().ouvrirUnivers('dpe');
    expect(st().volet).toBe(false);
    expect(st().ctx).toMatchObject({ sujet: 'dpe', perimetre: { agence: 'AG04' }, selection: ['R1001'] });
  });
});
