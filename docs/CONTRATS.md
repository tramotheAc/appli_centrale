# Contrats d'API

Trois ports, chacun avec un adaptateur de démonstration (`src/adaptateurs/demo/`) et un
squelette réel (`src/adaptateurs/reel/`). Le choix se fait en un seul endroit
(`src/adaptateurs/index.ts`) selon `VITE_MODE_DONNEES`.

## Power BI — `RapportPort` (`src/ports/RapportPort.ts`)

| Méthode | Rôle | Cible |
|---|---|---|
| `monter(el, { sujet, compact })` | Intègre le rapport | `GET /api/pbi/jeton?rapport=…` → `{ embedUrl, accessToken, reportId }` (OBO, RLS) puis `powerbi.embed` |
| `appliquerContexte(ctx)` | Filtres de base | `report.setFilters` sur `Ref_Orga[agence]`, `Ref_Orga[secteur]`, `Ref_Commune[code_insee]`, `Ref_Residence[code_residence]` |
| `changerPage(page)` | Page « Panneau » ou complète | `report.setPage` sans rechargement |
| `surSelection(cb)` | Rapport → carte | événement `dataSelected` → `Cles[]` |
| `chiffres(ctx)` | Indicateurs, courbe, classement, tableau | `POST /api/pbi/chiffres` (executeQueries sur le modèle, mêmes droits) |
| `indicateurCarte(sujet, ctx)` | Valeur par commune et par résidence | `POST /api/pbi/indicateur-carte` |

`ChiffresCertifies` porte toujours `certifie: true`, le nom du rapport, la page,
l'horodatage d'actualisation et les filtres reçus.

## Agent MCP + Copilot — `AssistantPort` (`src/ports/AssistantPort.ts`)

| Méthode | Niveau | Cible |
|---|---|---|
| `comprendre(question, ctx)` → `Intention` | tous | `POST /api/mcp/comprendre` |
| `synthese(intention, chiffres, perimetre)` → `{ phrase, valeursCitees, source }` | 1 | `POST /api/mcp/synthese` — l'agent ne reçoit que les chiffres certifiés et ne cite qu'eux |
| `extraire(intention, ctx)` → `{ langage, modele, requete, colonnes, lignes, residences, tronque, plafond, traceId }` | 2 | `POST /api/mcp/extraire` — lecture seule, modèles autorisés, plafond, journalisation |
| `signalerBesoin(question, perimetre)` → `{ ref, doublons, total }` | 3 | `POST /api/mcp/besoins` — alimente la feuille de route |

```ts
interface Intention {
  question: string;
  niveau: 1 | 2 | 3;
  sujet?: SujetId;
  nature: 'ou' | 'evolution' | 'quantite' | 'liste' | 'autre';
  lieu?: { commune?: string; perimetre?: Perimetre; libelle: string };
  carte?: number;              // répartition déduite de la nature de la question
  raisonAffichage?: string;
}
```

Le test `tests/assistant-sans-chiffre.test.ts` vérifie que chaque nombre de la phrase de
synthèse se retrouve dans les chiffres du rapport.

## Catalogue Bento — `CataloguePort` (`src/ports/CataloguePort.ts`)

```ts
interface Outil {
  id: string; nom: string; description: string;
  type: 'consultation' | 'saisie' | 'robot' | 'agent';
  sujets: SujetId[];
  url: string;
  parametres: Partial<Record<'insee' | 'residence' | 'agence' | 'secteur' | 'collaborateur' | 'selection', string>>;
  public: string[];   // groupes Entra ID
}
```

`GET /api/catalogue?sujet=…` renvoie les outils filtrés par les groupes de l'utilisateur.
`lienOuverture(outil, ctx)` construit l'URL d'ouverture avec le contexte, par exemple
`https://bento.interne/app/remise-location?insee=35238&res=R1003&agence=AG01&secteur=AG01-O&sujet=vacance`.

## BFF (cible)

| Route | Rôle |
|---|---|
| `GET /api/moi` | Profil, groupes Entra ID, périmètre par défaut |
| `GET /api/referentiel` | Référentiel de clés (communes, résidences, agences, secteurs, collaborateurs) |
| `GET /api/pbi/jeton` | Jeton d'intégration Power BI (OBO) |
| `POST /api/pbi/chiffres`, `/api/pbi/indicateur-carte` | Mesures du modèle sémantique |
| `POST /api/mcp/*` | Relais vers le serveur MCP avec le jeton de l'utilisateur |
| `GET /api/catalogue` | Catalogue Bento |
