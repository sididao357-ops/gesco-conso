# GestPro — Tableau de bord de consolidation

Page web (lecture seule) qui regroupe les chiffres de plusieurs boutiques GestPro.
Elle lit les sauvegardes `.gesco` d'un compte Google Drive commun et additionne les totaux (chiffre d'affaires, bénéfice, encaissements, crédits clients, valeur du stock, meilleures ventes), par boutique et au total.

- Statique, sans serveur. Hébergeable sur GitHub Pages.
- Lecture du `.gesco` dans le navigateur : en-tête, décompression gzip, base SQLite via sql.js (local, dossier `vendor/`).
- Calculs identiques à ceux de l'application GestPro (vérifiés).
- `demo/` : deux sauvegardes fictives pour la démonstration (bouton « Démonstration »).

Installation et configuration Google : voir **INSTALLATION.md**.

Ne contient aucune donnée réelle. Ne modifie jamais les boutiques.
