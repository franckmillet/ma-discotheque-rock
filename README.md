# Vinylothèque Android A4 — projet de test, non publié

Base : Android A3 ; version V25.27-A4, Android 0.4.0, versionCode 4.
Identifiant Android inchangé : fr.franckmillet.vinylotheque.test.
Premier TOP : préparation locale. Aucun changement sur GitHub ni sur la PWA publiée.

## A4
- Paramètres > Connexion Discogs : avertissement, aide pour obtenir le jeton personnel, lien vers les paramètres développeur, champ masqué, affichage facultatif, test d'identité avant enregistrement, déconnexion/remplacement.
- Stockage natif du jeton par AES-256-GCM et Android Keystore dans le répertoire exclu de la sauvegarde Android. Pas de jeton dans le JSON de collection ni dans les URL de recherche. Le jeton n'est chargé en mémoire JavaScript que pour les opérations de connexion, d'affichage et de sauvegarde.
- Sauvegarde indépendante .vinyltoken, chiffrée avec un mot de passe choisi par l'utilisateur (10 caractères minimum, choisir un mot de passe fort). PBKDF2-SHA256, 600 000 itérations, AES-GCM-256, sel et IV aléatoires. Le mot de passe n'est pas conservé ; pas de récupération du fichier sans lui. Restauration suivie du test Discogs avant remplacement du jeton.
- Discogs activé exclusivement après validation du jeton ; état visible dans les paramètres. Les recherches d'album/artiste, OCR, vocales et par référence utilisent aussi Discogs lorsque connecté. Priorité aux références dans Discogs ; MusicBrainz en secours. Classement des autres recherches par pertinence avec avantage aux correspondances Discogs pertinentes. Sans connexion, Discogs n'est pas interrogé et une invitation facultative s'affiche. Recherche web externe de secours conservée.
- Recherche par référence ou numéro de pressage (matrice), code-barres et numéro de catalogue. Référence entière et variantes ; l'édition doit être vérifiée. Sélection et contrôle de collection de l'A3 conservés.
- Pop-up de résultats sans correspondance compacte. Fonctionnalités et données historiques A3 conservées ; aperçu HTML dans android-web.

## Tests locaux
Voir LOCAL_TESTS.txt. Tests JavaScript et simulations uniquement : pas de SDK Android ou de navigateur Chromium exécutable localement. Pas de test réel du jeton, du Keystore Android, du rendu, de la caméra ou de l'APK. Une compilation et un test sur Android restent nécessaires. Seule la version de test sera compilée au deuxième TOP.

## Deuxième TOP
Après validation, publier seulement dans android-test et compiler l'APK Vinylotheque_Test_A4.apk via GitHub Actions. L'archive actuelle est un projet source, pas un APK. Exporter une sauvegarde JSON de la collection avant le changement d'APK (une signature debug différente peut imposer une réinstallation).
