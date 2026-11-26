/**
 * Le seul endroit où l'on choisit les adaptateurs : démonstration ou services réels.
 * Le référentiel de démonstration sert aussi de référentiel de clés en mode réel
 * tant que GET /api/referentiel n'est pas branché.
 */
import { appConfig } from '../config/app.config';
import type { Referentiel, Utilisateur } from '../domaine/types';
import type { AssistantPort } from '../ports/AssistantPort';
import type { CataloguePort } from '../ports/CataloguePort';
import type { RapportPort } from '../ports/RapportPort';
import { AssistantDemo } from './demo/assistantDemo';
import { CatalogueDemo } from './demo/catalogueDemo';
import { construireReferentiel, UTILISATEUR_DEMO } from './demo/donneesFictives';
import { RapportDemo } from './demo/rapportDemo';
import { AssistantMcp } from './reel/mcp';
import { CatalogueBento } from './reel/bento';
import { RapportPowerBI } from './reel/powerbi';

export interface Services {
  ref: Referentiel;
  moi: Utilisateur;
  rapport: RapportPort;
  assistant: AssistantPort;
  catalogue: CataloguePort;
  demo: boolean;
}

let services: Services | undefined;

export function demarrerServices(): Services {
  if (services) return services;
  const ref = construireReferentiel();
  const moi = UTILISATEUR_DEMO;
  services = appConfig.modeDonnees === 'reel'
    ? { ref, moi, rapport: new RapportPowerBI(), assistant: new AssistantMcp(), catalogue: new CatalogueBento(), demo: false }
    : { ref, moi, rapport: new RapportDemo(ref), assistant: new AssistantDemo(ref, moi), catalogue: new CatalogueDemo(ref), demo: true };
  return services;
}

export const svc = () => services ?? demarrerServices();
