# Architecture

Bento – consulter les données : une application unique, accessible depuis Bento, qui part
du besoin de l'utilisateur et non de la liste des applications. Il dit ce qu'il cherche
(sujet, lieu, question), choisit son périmètre, et décide lui-même de regarder la carte,
les statistiques ou les deux.

## Principes retenus

| Principe | Où dans le code |
|---|---|
| Accueil par univers métier, regroupés par famille ; volet « Univers » pour changer | `ui/Accueil.tsx`, `ui/VoletUnivers.tsx`, `config/sujets.config.ts` (`FAMILLES`) |
| Consultation : un seul écran, sans étapes, densité intermédiaire | `src/App.tsx` |
| Détail à la demande : « Afficher tout », volets repliables, tiroir d'outils | `stats/Classement.tsx`, `stats/TableauDetail.tsx`, `assistant/Bandeau.tsx`, `ui/TiroirOutils.tsx` |
| Un contexte unique, partagé par la carte, les statistiques et les outils | `etat/store.ts` |
| Toute vue se rouvre à l'identique par son lien | `etat/url.ts` |
| L'IA comprend et rédige, elle ne calcule jamais un chiffre affiché | `ports/AssistantPort.ts`, `tests/assistant-sans-chiffre.test.ts` |
| SIG repris d'OùKilEst (MapLibre, mêmes services, mêmes couches) | `carte/oukilest/`, `config/couches.config.ts` |
| Couleurs de la charte Aiguillon, sans valeur en dur | `theme/charte-*.css` (copies épinglées), `theme/appli.css` |

## Vue d'ensemble

```
┌──────────────────────────── Front React 19 · Vite · TypeScript ────────────────────────────┐
│  En-tête (question IA) · Ligne de contexte · Bandeau assistant · Carte | curseur | Stats     │
│                                     │                                                        │
│                ┌────────────────────▼─────────────────────┐                                  │
│                │  CONTEXTE (store Zustand) ⇄ URL (#hash)  │  ← source unique de vérité       │
│                └───┬──────────────┬──────────────┬────────┘                                  │
│      MoteurCarte   │  RapportPort  │ AssistantPort │ CataloguePort                            │
│      (MapLibre)    │  démo | Power │ démo | MCP    │ démo | Bento                             │
│                    │  BI Embedded  │ + Copilot     │                                          │
└────────────────────┴───────────────┴───────────────┴──────────────────────────────────────────┘
                                    │ (cible) BFF dans le même conteneur
                                    ▼ Entra ID · OBO · jetons d'intégration Power BI · proxy MCP
```

Aucun composant ne parle directement à un autre. La carte, les statistiques, le bandeau et
le tiroir lisent le contexte et envoient des actions (`cliquer`, `setSelection`, `setSujet`,
`setCarte`…). C'est ce qui donne la synchronisation dans les deux sens sans câblage croisé :
un clic sur une barre du classement change `ctx.commune`, la carte le lit et cadre ; un clic
sur la carte change le même champ, les statistiques le lisent et refiltrent.

## Le contexte

```ts
interface Contexte {
  sujet: 'vacance' | 'impayes' | 'dpe' | 'invest' | 'demande' | 'budget';
  perimetre: { dept?; agence?; secteur?; collab? };   // vide = tout le patrimoine
  commune?: string;        // code INSEE cliqué
  residence?: string;      // code résidence cliqué
  selection?: string[];    // rectangle ou extraction de l'assistant
  carte: number;           // 0 à 100
  fond: string;            // fond de plan
  couches: CoucheId[];     // couches cochées
}
```

L'accueil n'a pas de contexte : son URL n'a pas de fragment. Tout fragment valide ouvre la
consultation.

Sérialisation : `#theme=vacance&agence=AG01&secteur=AG01-O&commune=35238&res=R1003&carte=60`.
Les valeurs inconnues du référentiel sont ignorées à la lecture (lien ancien ou modifié).

Règles du store :

- changer de **sujet** conserve le périmètre et la sélection ; la répartition devient celle
  mémorisée pour ce sujet, sinon la suggestion (vacance 60 %, investissement 30 %, budget 0 %) ;
- changer de **périmètre** efface la sélection (commune, résidence, rectangle) ;
- la répartition choisie au curseur est **mémorisée par sujet** (stockage local du navigateur),
  avec « Revenir à la suggestion » et un double-clic sur le curseur.

## Le référentiel de clés

`Cles { insee, residence, agence, secteur, collaborateur }` — commun à tous les modèles
Power BI et à la couche cartographique. C'est la condition de la synchronisation : la carte
traduit un clic en clé, le rapport traduit une clé en filtre (`adaptateurs/reel/powerbi.ts →
filtresDepuisContexte`), et une sélection dans le rapport revient en clés (`surSelection`).

En démonstration, le référentiel est construit sur les 78 communes réelles et les 10 agences
du jeu synthétique d'OùKilEst, avec des résidences, secteurs et responsables fictifs.

## Le SIG

| Élément | Source |
|---|---|
| Fonds : Plan IGN v2, Plan IGN gris, photographies aériennes, OpenStreetMap, Positron, Sombre, aucun | `config/couches.config.ts` (repris d'OùKilEst `layers.config.ts`) |
| Chargement des fonds raster et vectoriels | `carte/oukilest/basemap.ts` (repris tel quel, fond uni lu dans la charte) |
| Contours communaux | geo.api.gouv.fr par département (`carte/oukilest/referentielsApi.ts`), repli sur les centres si le service ne répond pas |
| Parcellaire cadastral | WMTS IGN `CADASTRALPARCELS.PARCELLAIRE_EXPRESS`, visible à partir du zoom 15 |
| QPV | fichier ANCT 2024 d'OùKilEst, reprojeté en WGS84 (`npm run referentiels:qpv`) ; flux ANCT direct à brancher |
| Géocodage | Géoplateforme IGN, après la recherche locale commune / résidence |

Couches métier : indicateur du sujet par commune en aplats (rampe séquentielle de la charte),
résidences dimensionnées par le nombre de logements, agences et secteurs avec leur responsable,
chantiers, opérations. Les objets hors périmètre sont grisés ; les communes sans patrimoine
sont hachurées, et la légende l'explique.

Outils : Interroger (fiche + filtre des statistiques), Sélectionner (rectangle → périmètre des
statistiques, export GeoJSON et CSV), Mesurer (plusieurs points, double-clic pour terminer,
Échap pour effacer), Rechercher. Autour : échelle, coordonnées sous le curseur, légende qui
suit les couches, cadrage automatique sur le périmètre.

Le moteur (`carte/moteur.ts`) ne connaît ni React ni le store : il reçoit un état, le dessine
avec des *feature-states* MapLibre (périmètre, sélection, survol, valeur normalisée), et
signale clics, survols et sélections par rappels. Les couleurs sont relues dans les jetons
à chaque changement de thème clair / sombre.

## Le panneau statistiques

Il incarne le rapport Power BI du sujet. En démonstration, `RapportDemo` simule les mesures
du modèle ; en cible, `RapportPowerBI` monte le rapport avec `powerbi-client`, applique les
filtres de base sur les colonnes du référentiel de clés, écoute `dataSelected`, et change de
page sans rechargement (« Panneau » quand le volet est étroit).

- moins de 640 px : affichage compact (indicateurs sur deux colonnes, une seule colonne de blocs) ;
- moins de 400 px : affichage très étroit (une colonne, l'essentiel d'abord) ;
- moins de 150 px : le volet n'affiche plus que son nom.

## L'assistant

| Niveau | Situation | Ce que fait l'application | Badge |
|---|---|---|---|
| 1 | La donnée existe dans un rapport | L'agent identifie sujet, lieu, intention ; l'application pilote onglet, périmètre et répartition (« où » → carte 70 %, « évolution / combien » → statistiques) ; l'agent rédige une phrase avec les chiffres reçus du rapport | vert « Donnée certifiée » |
| 2 | La donnée existe, aucun rapport | L'agent écrit une requête DAX ou SQL, l'exécute avec les droits de l'utilisateur ; aperçu, CSV, sélection sur la carte, requête visible, demande de rapport pérenne | orange « Extraction à la demande, non certifiée » |
| 3 | La donnée n'existe pas | L'agent le dit, n'invente rien, propose de transmettre le besoin (référence, question, périmètre, regroupement des doublons) | neutre « Donnée non disponible » |

Avec IA : compréhension, phrase de synthèse, écriture des requêtes, constat d'absence,
outils « Agent IA ». Sans IA : chiffres, graphiques, SIG, filtres, périmètre, catalogue.

## Sécurité (cible)

- RLS par agence et secteur partout, y compris sur les requêtes de l'agent ;
- l'agent agit au nom de l'utilisateur (OBO), jamais avec un compte de service ;
- extractions en lecture seule, modèles autorisés, plafond de lignes (`appConfig.plafondExtraction`), journalisation (`traceId`), requête consultable ;
- aucune donnée nominative de locataire hors des droits de l'utilisateur.

## Charte graphique

Les quatre feuilles de la charte sont copiées dans `src/theme/` et épinglées sur un commit
(`npm run charte:sync`, convention `CHARTE=<clone local>`). `appli.css` n'emploie que leurs
alias ; `outils/couverture.py` de la charte passe sans écart. La charte n'a pas de violet :
l'assistant prend le jeton `--taupe`. Couleurs réservées : `--taupe` assistant, `--ambre`
sélection, `--rampe-1…5` et `--petrole` indicateurs, `--vert` / `--ambre` certifié / non
certifié, `--serie-1…10` agences. Seule exception : l'étiquette DPE réglementaire (A à G).
