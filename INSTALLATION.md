# Tableau de bord de consolidation GestPro — installation

Ce tableau de bord regroupe, **en lecture seule**, les chiffres de plusieurs boutiques GestPro.
Il lit les sauvegardes `.gesco` déposées sur **un compte Google unique** (le compte du groupe) et additionne les totaux.

Adresse du tableau de bord une fois en ligne :
**https://sididao357-ops.github.io/gesco-conso/**

Le **mode Démonstration** (bouton sur la page) marche tout de suite, sans rien configurer, avec des données fictives.
Pour voir vos **vraies** boutiques, il faut faire une fois les étapes ci-dessous.

---

## Étape 1 — Créer l'identifiant Google (une seule fois, environ 5 minutes)

Cet identifiant autorise la page à **lire** les sauvegardes du compte Google du groupe. Il est public, sans mot de passe, il n'y a aucun secret à cacher.

1. Aller sur **https://console.cloud.google.com** et se connecter avec le **compte Google du groupe**.
2. En haut, choisir (ou créer) un projet. Vous pouvez réutiliser le projet déjà créé pour GestPro.
3. Menu **API et services** puis **Bibliothèque**. Chercher **Google Drive API** et cliquer **Activer**.
4. Menu **API et services** puis **Identifiants**.
5. Cliquer **Créer des identifiants** puis **ID client OAuth**.
6. Type d'application : **Application Web**.
7. Nom : `GestPro Consolidation`.
8. Dans **Origines JavaScript autorisées**, cliquer **Ajouter un URI** et coller exactement :
   `https://sididao357-ops.github.io`
9. Cliquer **Créer**. Google affiche un **ID client** (une longue chaîne finissant par `.apps.googleusercontent.com`). Copiez-le.
10. Si l'écran de consentement OAuth est en mode **Test**, ajoutez le **compte Google du groupe** comme **utilisateur test** (API et services puis Écran de consentement OAuth puis Utilisateurs test). Sinon la connexion sera refusée.
11. Coller cet ID client dans le fichier `config.js`, entre les guillemets de `CLIENT_ID`, puis republier la page. (Ou donnez-moi simplement l'ID, je m'en occupe.)

---

## Étape 2 — Brancher chaque boutique sur le compte du groupe

Dans le **GestPro de chaque boutique** :
1. Aller dans **Paramètres** puis **Sauvegardes**.
2. Connecter la sauvegarde Google Drive au **même compte Google du groupe** (le même pour toutes les boutiques).

Chaque boutique garde son nom, donc les sauvegardes ne se mélangent pas. Le logiciel PC n'est pas modifié, aucun risque.

---

## Étape 3 — Le patron consulte

1. Ouvrir **https://sididao357-ops.github.io/gesco-conso/** sur téléphone ou PC.
2. (Conseillé) L'ajouter à l'écran d'accueil pour l'ouvrir comme une application.
3. Cliquer **Connexion Google**, choisir le compte du groupe, autoriser la lecture.
4. Choisir la période (Ce mois-ci, Cette année, Tout) et voir toutes les boutiques et le total.
5. Pour rafraîchir après de nouvelles sauvegardes : bouton **Actualiser**.

C'est en lecture seule. Le tableau de bord ne modifie jamais les boutiques.

---

## Sécurité
- Tout passe par le compte Google du groupe : mettez-lui un **bon mot de passe** et la **validation en deux étapes**.
- L'ID client public ne donne accès à rien sans se connecter à ce compte Google.
- Les chiffres ne sont visibles qu'après connexion au compte du groupe.
