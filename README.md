# Vinylothèque Android — A1 (projet de test)
Base PWA V25.27, commit 67d16e3b77aeaaa8ff85efb6aa25375633105b8d.
Identité Android indépendante : fr.franckmillet.vinylotheque.test.
Ce projet n'est pas encore un APK et ne doit pas être publié sur main.

## Compilation proposée
Après autorisation explicite, déposer les fichiers sur la branche android-test.
Le workflow Android Test compile un APK debug avec Capacitor, puis tente un test et des captures sur émulateur.
Il ne modifie ni ne déploie la PWA de production.
Les artefacts du workflow sont conservés sept jours. Le certificat debug du runner peut changer entre compilations : ne pas utiliser ce prototype comme stockage unique de la collection.

## Tests déjà effectués
- Syntaxe des scripts de la copie web.
- Tests simulés du pont Android : export, annulation, partage, réponse HTTP 503 et repli web.
- Structure YAML du workflow.

## Tests restant à faire
- Compilation Android réelle, installation et captures d'écran.
- Validation du stockage, de l'import/export, de la caméra, du flash, de l'OCR, du micro et des recherches en conditions réelles.
- La recherche HTTP native ne remplace pas un service de recherche Web : aucune clé ou API de recherche générale n'est incluse.
- Le scan automatique rapide et le scan à la chaîne avec vérification de la collection restent des évolutions à valider.
- Exporter d'abord la collection PWA en JSON ; importer une copie dans le prototype. Aucun transfert automatique depuis la PWA n'est prévu.
- Le fichier android-web/index.html inclus est une copie de prévisualisation, non une capture réelle du rendu Android.
