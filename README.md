# Vinylothèque Android A3 — projet de test, non publié

Base : Android A2 (V25.27-A2) ; version A3 : V25.27-A3, Android 0.3.0, versionCode 3.
Identifiant Android inchangé : fr.franckmillet.vinylotheque.test.
Premier TOP : préparation locale uniquement. Aucun changement sur GitHub ou sur la PWA.

## Corrections A3

1. Recherche artiste/album : classement par pertinence toutes sources, exact en premier, variantes puis approximations, sans filtre éliminant les autres résultats. Les correspondances iTunes pertinentes de la phase OCR sont conservées et dédupliquées. Si artiste et album identifiés, MusicBrainz est interrogé par champs, puis par texte si aucun résultat.
2. Résultats : deux vignettes par ligne en portrait et cases visibles, sélection et boutons d'ajout conservés.
3. Scanner de pochette : fenêtre compacte, carré de capture, message caméra indisponible dans la zone, vidéo masquée quand inactive, actions regroupées, poursuite manuelle avec photo uniquement après acquisition. OCR ML Kit et recadrage inchangés.
4. Scanner de référence : fenêtre ajustée, rectangle horizontal rouge/orange/vert constant, photo contenue, OCR prioritaire sur la zone cadrée ; analyse de l'image complète en secours pour les photos importées. Bouton lampe et arrêt de la caméra conservés.
5. Validation automatique : lecture live stable sur deux observations ; accélération possible pour deux lectures convergentes et très confiantes. Recherche immédiate à validation, saisie manuelle toujours possible.
6. Recherche par référence : tentatives sur la référence entière, sans suffixe de face, variantes, si une source répond. MusicBrainz : seconde tentative après 503 avec délai de 2,5 s ; si indisponibilité persistante, pas de requêtes répétées indéfiniment. États des sources, distinction absence de résultat/erreur.
7. Si correspondances : page pleine hauteur. Si aucune : pop-up compacte ; lien Discogs et bouton Web, modifier la référence/nouveau scan en bas. Ouverture automatique du navigateur Android en secours avec les variantes dans la même requête.
8. Discogs : recherche intégrée en présence d'un jeton. Sans jeton : lien direct et bouton d'import d'une fiche par lien /release/ ou identifiant, via l'API de détail si accessible. En cas d'échec, message visible ; aucune extraction clandestine du site ou import automatique des résultats Google. La sélection déclenche la vérification de la collection existante et propose une mise à jour si correspondance.
9. Conservation des données, du moteur natif OCR, sauvegardes, partages, orientation et des fonctionnalités A2.

## Tests locaux
- Scripts embarqués et pont : syntaxe vérifiée.
- Tests A2 de régression, A3 de classement et parcours simulés (503, recherche Web automatique, lien Discogs, référence simplifiée), pont natif mocké, préparation Android sur gabarit simulé.
- Le navigateur local n'a pas démarré (exécutable Chromium absent) : aucune capture réelle ni validation des dimensions de l'interface en exécution. Le dossier android-web contient la prévisualisation HTML.
- Aucun SDK Android local. Les services réels, la lampe et la caméra, l'import Discogs sans jeton, l'intent de navigateur, l'installation et le comportement de la mise à jour devront être testés sur APK. La signature debug peut changer ; exporter un JSON de la collection avant remplacement. La rotation des activités externes peut dépendre de l'appareil.

## Deuxième TOP
Après validation, publier seulement dans android-test et compiler l'APK Vinylotheque_Test_A3.apk via le workflow. L'archive actuelle est le projet source, pas un APK.
