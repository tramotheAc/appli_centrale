# Bento – consulter les données (maquette)

Une application unique de consultation des données, accessible depuis Bento : l'utilisateur
dit ce qu'il cherche (sujet, lieu, question), choisit son périmètre, et décide lui-même de
regarder la carte, les statistiques ou les deux.

> Maquette : **toutes les données sont fictives** (un repère « données fictives » le rappelle
> dans l'en-tête). Le territoire reprend les communes et agences du jeu synthétique d'OùKilEst.

- **SIG** : MapLibre, repris d'OùKilEst (`tramotheAc/sig`) : mêmes fonds IGN et OSM, même parcellaire, mêmes QPV, même géocodage.
- **Charte** : charte visuelle Aiguillon (`tramotheAc/charte-visuelle`), copiée et épinglée, avec le mode sombre. L'outil `couverture.py` de la charte passe sans écart.
- **Contexte partagé** : sujet + périmètre + sélection, unique, porté par l'URL.
- **Assistant** : trois niveaux de réponse (donnée certifiée, extraction à la demande, donnée absente). L'IA ne calcule aucun chiffre affiché.

## Lancer

En ligne (GitHub Pages, publié à chaque push) : https://tramotheac.github.io/appli_centrale/ — et la
version en un seul fichier : https://tramotheac.github.io/appli_centrale/bento-consultation.html.
GitHub n'exécute pas une page HTML ouverte depuis le dépôt : il en affiche le code.

Le plus simple : **double-cliquer sur `bento-consultation.html`** (à la racine du dépôt). Toute la
maquette tient dans ce seul fichier ; il suffit d'un navigateur récent et d'un accès à Internet
pour les fonds IGN et les contours communaux.

Sur un poste sans Node.js : ouvrir le dossier dans VS Code avec l'extension **Live Server**,
puis clic droit sur `app-statique/index.html` → **Open with Live Server** (version construite,
chemins relatifs, comme OùKilEst).

Avec Node.js 20 ou plus :

```bash
npm install
```

```bash
npm run dev
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement (http://localhost:5173) |
| `npm run build` | Contrôle de types et build de production (`dist/`) |
| `npm run build:html` | Régénère `bento-consultation.html`, la maquette en un seul fichier (ouvrable en `file://`) |
| `npm run build:statique` | Régénère `app-statique/` (chemins relatifs, ouvrable avec Live Server) |
| `npm test` | Tests unitaires (Vitest) |
| `npm run charte:sync` | Recopie la charte depuis un clone local (`CHARTE=../charte-visuelle`) |
| `npm run referentiels:qpv` | Reprend les QPV d'OùKilEst et les reprojette en WGS84 (`OUKILEST=../sig`) |

Conteneur (Azure Container Apps ou App Service) :

```bash
docker build -t bento-consultation .
```

```bash
docker run -p 8080:8080 bento-consultation
```

## Prise en main

- **Ctrl+K** ouvre la palette de commandes (sujet, périmètre, commune, résidence, question) ; **/** place le curseur dans la barre de question.
- Le **curseur** entre la carte et les statistiques se déplace à la souris ou au clavier (flèches, Maj pour un grand pas, Début et Fin). Il s'aimante aux extrêmes. La répartition est mémorisée par sujet ; double-clic ou « Revenir à la suggestion » pour l'annuler.
- Cliquer une barre ou une ligne des statistiques sélectionne l'objet sur la carte ; cliquer un objet de la carte filtre les statistiques. Le survol est synchronisé dans les deux sens.
- **Partager** copie un lien qui rouvre exactement la vue.

Exemples de questions : « Où sont les logements vacants sur l'agence Rennes Nord ? »,
« Évolution des impayés à Brest », « Liste des logements DPE F ou G avec une chaudière gaz
de plus de 15 ans », « Taux de satisfaction des locataires par résidence ».

## Services externes

Le navigateur appelle directement les services publics, sans clé : tuiles IGN
(`data.geopf.fr/wmts`), géocodage IGN (`data.geopf.fr/geocodage`), contours communaux
(`geo.api.gouv.fr`), styles OpenFreeMap. Si l'un d'eux ne répond pas, la maquette le dit et
continue : fond uni, communes représentées par leur centre, recherche limitée au référentiel.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) : composants, contexte partagé, SIG, statistiques, assistant, sécurité, charte.
- [docs/CONTRATS.md](docs/CONTRATS.md) : contrats avec Power BI, le MCP et le catalogue Bento, routes du BFF.

## Structure

```
src/
  config/        sujets, fonds et couches (repris d'OùKilEst), territoire de démonstration
  domaine/       types, référentiel de clés, périmètre, formats
  etat/          store du contexte, URL, préférences de répartition
  ports/         contrats RapportPort, AssistantPort, CataloguePort
  adaptateurs/   demo/ (données fictives) et reel/ (Power BI, MCP, Bento, Entra ID : squelettes)
  carte/         moteur MapLibre, panneau des couches, légende, recherche, fiches, export
    oukilest/    modules repris d'OùKilEst (fonds, services, réseau)
  stats/         panneau statistiques : indicateurs, courbe, classement, tableau
  assistant/     bandeau et orchestration des trois niveaux
  ui/            en-tête, ligne de contexte, périmètre, curseur, tiroir, palette
  theme/         charte Aiguillon (copies épinglées) et feuille de l'application
tests/           URL, périmètre, répartition, « l'IA ne calcule aucun chiffre »
```

## Étapes suivantes

1. Brancher un rapport Power BI réel (vacance) et le référentiel de clés : `adaptateurs/reel/powerbi.ts`.
2. Remplacer les contours geo.api.gouv.fr par le référentiel interne ; brancher le flux QPV de l'ANCT.
3. Exposer le catalogue Bento (`GET /api/catalogue`) avec les métadonnées des outils.
4. Brancher l'agent MCP au niveau 1, puis aux niveaux 2 et 3.
