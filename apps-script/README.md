# Backend SHOPY - Phase 2

Ce dossier contient le code Google Apps Script separe du frontend GitHub Pages.

## Deploiement

1. Créer un classeur Google Sheets privé nommé `SHOPY_CRM`.
2. Dans un projet Apps Script séparé, créer un fichier `Code.gs` et coller son contenu.
3. Ouvrir **Paramètres du projet** puis **Propriétés du script**.
4. Ajouter :
   - `SHOPY_SPREADSHEET_ID`
   - `SHOPY_ADMIN_EMAIL`
   - `SHOPY_ALLOWED_PARENT_ORIGIN` : `https://tesla-657.github.io/SHOPY_BACKEND`
5. Exécuter `setupSHOPY()` et autoriser l'accès.
6. Déployer comme **Application Web** :
   - exécuter en tant que propriétaire ;
   - accès selon la politique retenue pour les visiteurs ;
   - reprendre la nouvelle URL après chaque modification.
7. Ajouter l'URL `/exec` dans `assets/js/config.js`.

## Colonnes créées

- Onglet `Demandes`
- Onglet `Historique`
- Onglet `Configuration`

Le backend recalcule les montants, vérifie les valeurs, crée les identifiants `SH-AAAA-0001`, détecte les doublons par `request_id` et journalise les échecs email.

## Sécurité après déploiement

- Aucun endpoint `doGet` n’expose les demandes.
- Les visiteurs ne peuvent créer que des demandes via `doPost`.
- Le backend ne fournit aucune fonction de lecture, modification ou suppression des dossiers.
- La réponse iframe autorise explicitement son affichage et utilise `postMessage` vers l’origine exacte configurée.
- Les messages du frontend vérifient l’origine, la fenêtre source et le `request_id`.
- Les tarifs restent recalculés côté serveur.
