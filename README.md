# Vinylothèque Android A2 — source de test, non publiée

Base : PWA V25.27, Android A1, branche de test séparée. Identité Android inchangée : fr.franckmillet.vinylotheque.test.
Version visible : V25.27-A2. Version Android : 0.2.0, versionCode 2.
La branche principale reste inchangée. Aucun envoi sur GitHub n'a été réalisé pour l'A2.

## Corrections
01. Première installation sans collection/utilisateur par défaut, création explicite ou restauration de sauvegarde. Les états existants ne sont pas effacés.
02. Orientation portrait dans le manifeste et au retour dans l'activité, y compris les demandes de partage. Les activités externes Android ou certains grands écrans peuvent imposer leur orientation.
03. Détail : pochette agrandie, informations en lignes, actions de largeur égale, prêt et transfert conservés.
04. OCR : ML Kit latin embarqué (16.0.1) via pont natif, analyse de recadrage, texte multiligne et brut accessible, classement plus prudent. Repli Tesseract dans la prévisualisation web uniquement.
05. Scanner pochette : zone de photo agrandie, choix de photo et commandes rapprochées, progression et accès manuel en bas.
06. Formulaires ajout/modification : photo en haut, champs artiste/album pleine largeur, base64 masqué, URL encore modifiable explicitement.
07. Numéro de pressage distinct du code-barres et du catalogue, variantes (ex. 2407831-A, 2407831, 24 0783 1), référence imprimée conservée. MusicBrainz : catno ; Discogs : index de catalogue et texte si jeton fourni. Les liens web externes sont proposés après échec ; pas d'API générale de recherche Web embarquée.
08. Boutons selon l'état caméra : active, photo, erreur temporaire, absence de caméra. Extinction du flash par arrêt des pistes.
09. États de lecture directement dans l'image, cadre rouge/orange/vert, recherche API automatique après détection fiable et résultats dans une page dédiée. Vérification des correspondances existantes conservée.
10. Sélection manuelle d'un fichier APK par le sélecteur Android, contrôle de l'extension et partage natif.
11. Fermeture native sans confirmation ; la prévisualisation web conserve son écran de sortie.

## Vérifié localement
- JavaScript : syntaxe de cinq scripts embarqués et du pont.
- Tests ciblés de traitement OCR multiligne, variantes de référence, EAN, état initial et état importé, contrôles et déclenchements.
- Pont natif simulé : sauvegarde/annulation, partage, HTTP 503, ML Kit simulé, choix APK et fermeture.
- Modification de gabarit Android simulée : manifeste, orientation, dépendance Gradle, numéro de version, réexécution.
- YAML du workflow valide.

## Non vérifié
- La compilation Android réelle, l'exécution de ML Kit, les permissions caméra/micro, le flash, la rotation du menu natif de partage et l'ergonomie sur écran réel. Le poste de préparation ne dispose ni du SDK Android ni d'un navigateur exécutable pour produire de vraies captures. Le ZIP contient android-web/index.html comme prévisualisation du code web, pas comme preuve d'un rendu réel Android.
- L'émulateur GitHub de la A1 avait expiré au démarrage ; le workflow de l'A2 vérifie la disponibilité de KVM et prévoit de prendre des captures si l'émulateur démarre.
- Aucune garantie qu'un service externe reconnaisse chaque pressage ; sans jeton Discogs, les liens Web restent manuels.
- La signature de debug de GitHub peut changer entre les compilations. Avant tout essai de remplacement de l'A1, exporter un JSON de la collection de test. Si Android refuse la mise à jour par incompatibilité de signature, préserver ce JSON avant de retirer l'A1, puis restaurer la sauvegarde dans l'A2. Ne pas supprimer la PWA.

## Compilation après deuxième TOP
La configuration de GitHub Actions ne se déclenche que sur android-test. L'APK de test est généré sous Vinylotheque_Test_A2.apk. Aucun fichier APK n'est fourni dans cette archive de préparation.
