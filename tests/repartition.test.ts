import { beforeEach, describe, expect, it } from 'vitest';
import { construireReferentiel, UTILISATEUR_DEMO } from '../src/adaptateurs/demo/donneesFictives';
import { useStore } from '../src/etat/store';

describe('répartition carte / statistiques', () => {
  beforeEach(() => useStore.getState().initialiser(construireReferentiel(), UTILISATEUR_DEMO, null));

  it('chaque sujet a sa répartition suggérée', () => {
    const st = useStore.getState;
    st().setSujet('invest');
    expect(st().ctx.carte).toBe(30);
    st().setSujet('budget');
    expect(st().ctx.carte).toBe(0);
    st().setSujet('vacance');
    expect(st().ctx.carte).toBe(60);
  });

  it('la répartition choisie est mémorisée par sujet, et l’on peut revenir à la suggestion', () => {
    const st = useStore.getState;
    st().setCarte(82, { memoriser: true });
    st().setSujet('invest');
    st().setSujet('vacance');
    expect(st().ctx.carte).toBe(82);
    st().revenirSuggestion();
    expect(st().ctx.carte).toBe(60);
  });

  it('borne la valeur entre 0 et 100', () => {
    useStore.getState().setCarte(140);
    expect(useStore.getState().ctx.carte).toBe(100);
    useStore.getState().setCarte(-5);
    expect(useStore.getState().ctx.carte).toBe(0);
  });

  it('changer de périmètre efface la sélection, changer de sujet la conserve', () => {
    const st = useStore.getState;
    st().setSelection(['R1001', 'R1002']);
    st().setSujet('impayes');
    expect(st().ctx.selection).toEqual(['R1001', 'R1002']);
    st().choisirPerimetre('all');
    expect(st().ctx.selection).toBeUndefined();
  });
});
