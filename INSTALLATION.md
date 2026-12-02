# Tableau de bord de consolidation GestPro — installation

Ce tableau de bord regroupe, **en lecture seule**, les chiffres de plusieurs boutiques GestPro.
Chaque patron qui a plusieurs boutiques se connecte avec **son propre compte Google**, **choisit son dossier de sauvegardes** une fois, et voit le total de ses boutiques.

Adresse du tableau de bord une fois en ligne :
**https://sididao357-ops.github.io/gesco-conso/**

Le **mode Démonstration** (bouton sur la page) marche tout de suite, sans rien configurer, avec des données fictives.

> **Pourquoi cette méthode ?** Le tableau de bord ne demande **pas** l'accès à tout Google Drive. Le patron **désigne lui-même son dossier** ; l'application ne voit que ce dossier-là. Résultat : **aucune vérification Google, aucune limite du nombre de clients, aucun frais.** Vous pouvez avoir des centaines de clients.

---

## Partie A — Ce que VOUS (éditeur de GestPro) faites une seule fois

Vous créez deux choses dans votre projet Google (le même que celui du logiciel PC) : un **identifiant client** et une **clé API**. Les deux sont **publics**, sans mot de passe, il n'y a aucun secret à cacher.

### A.1 — Préparer le projet

1. Aller sur **https://console.cloud.google.com** et se connecter avec **votre** compte Google (celui du projet GestPro).
2. En haut, choisir votre projet GestPro (ou en créer un).
3. Menu **API et services** puis **Bibliothèque**. Activer ces deux API :
   - **Google Drive API**
   - **Google Picker API**

### A.2 — Créer l'identifiant client (Application Web)

1. Menu **API et services** puis **Identifiants**.
2. **Créer des identifiants** puis **ID client OAuth**.
3. Type d'application : **Application Web**.
4. Nom : `GestPro Consolidation`.
5. Dans **Origines JavaScript autorisées**, cliquer **Ajouter un URI** et coller exactement :
   `https://sididao357-ops.github.io`
6. **Créer**. Google affiche un **ID client** (finit par `.apps.googleusercontent.com`). Copiez-le.

### A.3 — Créer la clé API

1. Toujours dans **Identifiants** : **Créer des identifiants** puis **Clé API**.
2. Google affiche une **clé** (commence par `AIza...`). Copiez-la.
3. (Conseillé) Cliquer **Modifier** la clé puis, dans **Restrictions d'application**, choisir **Sites web** et ajouter :
   `https://sididao357-ops.github.io/*`
   Dans **Restrictions d'API**, limiter à **Google Picker API**. Cela empêche l'usage de la clé ailleurs.

### A.4 — Coller les deux valeurs

Dans le fichier `config.js`, entre les guillemets :
- `CLIENT_ID` = l'ID client de A.2
- `API_KEY` = la clé de A.3

Puis republier la page. (Ou donnez-moi simplement les deux valeurs, je m'en occupe.)

> **Écran de consentement OAuth :** mettez-le en mode **Production** (API et services puis Écran de consentement OAuth puis **Publier l'application**). Comme le tableau de bord n'utilise que l'accès « fichiers choisis par l'utilisateur » (non sensible), **aucune vérification Google n'est exigée**, même en production, même avec beaucoup de clients.

---

## Partie B — Ce que fait CHAQUE client (patron de plusieurs boutiques)

### B.1 — Brancher ses boutiques sur son compte Google

Dans le **GestPro de chaque boutique du client** :
1. **Paramètres** puis **Sauvegardes**.
2. Connecter la sauvegarde Google Drive au **compte Google du patron** (le même pour toutes ses boutiques).

Chaque boutique garde son nom, les sauvegardes ne se mélangent pas. Le logiciel PC n'est pas modifié.

### B.2 — Consulter la conso

1. Ouvrir **https://sididao357-ops.github.io/gesco-conso/** (sur téléphone ou PC).
2. (Conseillé) L'ajouter à l'écran d'accueil pour l'ouvrir comme une application.
3. Cliquer **Connexion Google**, choisir **son** compte, autoriser.
4. **Choisir son dossier** de sauvegardes (`Gesco - Sauvegardes`). C'est demandé **une seule fois**, le choix est mémorisé.
5. Choisir la période (Ce mois-ci, Cette année, Tout) et voir toutes ses boutiques et le total.
6. Pour rafraîchir après de nouvelles sauvegardes : bouton **Actualiser**.

C'est en lecture seule. Le tableau de bord ne modifie jamais les boutiques, et chaque client ne voit que les siennes.

---

## Sécurité
- Chaque client se connecte à **son propre** compte Google : vous ne voyez pas ses données, il ne voit pas celles des autres.
- Conseillez à chaque patron un **bon mot de passe** et la **validation en deux étapes** sur son compte Google.
- L'ID client et la clé API sont publics ; ils ne donnent accès à rien tant qu'un patron ne se connecte pas et ne choisit pas son propre dossier.
