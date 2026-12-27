# SHOPY

Projet frontend statique du portail de demande de creation de sites web SHOPY.

## Phase 1

Cette phase comprend :

- l'accueil et la presentation des offres ;
- le formulaire multi-etapes ;
- le recapitulatif et le devis estimatif ;
- les conditions contractuelles provisoires ;
- une page de confirmation de demonstration.

Les informations restent temporairement dans `sessionStorage` pendant la navigation. Aucun dossier reel, fichier, paiement, email ou notification n'est envoye.

## Ouvrir le projet

Ouvrir `index.html` directement dans un navigateur moderne ou servir le dossier avec un serveur local.

Exemple PowerShell :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080`.

## Tester

1. Cliquer sur **Demarrer mon projet**.
2. Parcourir les cinq etapes et tester les champs obligatoires.
3. Selectionner une offre et des options.
4. Verifier le calcul sur la page devis.
5. Modifier les informations depuis le devis.
6. Lire les conditions, cocher les deux acceptations et saisir un nom.
7. Verifier que la page finale indique clairement une demonstration.

## Configuration

Les offres, prix, options et version contractuelle sont centralises dans `assets/js/config.js`.

## Points non implementes volontairement

- Backend Google Apps Script : prêt au déploiement, configuration externe requise ;
- Google Sheets : classeur privé à créer et connecter ;
- upload de fichiers ;
- generation PDF definitive ;
- email et WhatsApp ;
- paiement ;
- espace administrateur ;
- stockage permanent.

## Phase 2 - Backend

Le code Apps Script se trouve dans `apps-script/Code.gs`. Il ne doit pas etre deploye avec des informations personnelles en dur.

### Configuration manuelle

1. Creer un projet Apps Script separe.
2. Copier `apps-script/Code.gs` dans le projet Apps Script.
3. Creer un classeur Google Sheets prive nomme `SHOPY_CRM`.
4. Ajouter les proprietes du script :
   - `SHOPY_SPREADSHEET_ID` : identifiant du classeur prive ;
   - `SHOPY_ADMIN_EMAIL` : adresse de notification.
   - `SHOPY_ALLOWED_PARENT_ORIGIN` : origine exacte du site : `https://tesla-657.github.io/SHOPY_BACKEND`.
5. Executer une fois `setupSHOPY()` dans Apps Script.
6. Autoriser les operations sur Sheets et MailApp.
7. Deployer comme application Web, executee par le proprietaire, avec acces aux visiteurs autorises.
8. Copier l'URL `/exec` dans `assets/js/config.js`, champ `backend.url`.
9. Tester depuis GitHub Pages ou un serveur local, pas depuis l'editeur Apps Script seul.

Ne partagez jamais le classeur, un jeton ou une cle dans le depot. La feuille doit rester privee.
