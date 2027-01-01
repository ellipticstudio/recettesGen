# 🍳 Mes Fiches Recettes

Application web progressive (PWA) hébergée sur **GitHub Pages** permettant de transformer du texte ou des captures d'écran de recettes en **fiches recettes structurées**, sauvegardées localement et exportables en **PDF**.

## ✨ Fonctionnalités

- **Extraction intelligente via IA (Gemini)** : collez la légende/texte d'une recette et/ou importez des captures d'écran (ingrédients, étapes) pour générer automatiquement une fiche propre (titre, portions, temps de préparation/cuisson, tags, ingrédients, étapes).
- **Photo d'illustration** : ajoutez une photo optionnelle à chaque fiche (compression automatique côté navigateur pour préserver le stockage local).
- **Carnet de recettes local** : sauvegarde directe dans le navigateur (`localStorage`) avec recherche par titre ou tag.
- **Export PDF propre** : mise en page dédiée à l'impression (`@media print`) sans les éléments d'interface.
- **Sauvegarde & Restauration** : export et import de tout votre carnet au format `.json`.
- **Installable sur smartphone (PWA)** : fonctionne comme une application autonome via un Service Worker et un manifest dédié.

## 📁 Structure du dépôt

```text
.
├── index.html      # Interface principale (formulaire, carnet, vue fiche)
├── style.css       # Thème mobile-first + règles d'impression PDF
├── app.js          # Logique applicative, appel API Gemini, stockage local
├── sw.js           # Service Worker (mise en cache hors-ligne / PWA)
├── manifest.json   # Configuration d'installation PWA
├── icon-192.png    # Icône de l'application (192x192)
├── icon-512.png    # Icône de l'application (512x512)
└── make_icons.py   # Script Python (Pillow) pour régénérer les icônes
```

## 🚀 Déploiement sur GitHub Pages

1. Créez un dépôt GitHub public et placez tous les fichiers à la racine.
2. Allez dans **Settings** → **Pages**.
3. Sous **Build and deployment**, sélectionnez :
   - **Source** : `Deploy from a branch`
   - **Branch** : `main` / `/ (root)`
4. Enregistrez et attendez quelques instants que l'URL `https://<votre-compte>.github.io/<votre-repo>/` soit active.

## 📱 Installation sur smartphone

1. Ouvrez l'URL GitHub Pages en **HTTPS** dans Chrome ou Samsung Internet.
2. Ouvrez le menu du navigateur (`⋮`) et sélectionnez **Installer l'application** ou **Ajouter à l'écran d'accueil**.

## ⚙️ Configuration de l'API Gemini

1. Créez une clé API sur [Google AI Studio](https://aistudio.google.com/).
2. Dans l'application, cliquez sur l'icône **⚙️** en haut à droite.
3. Renseignez :
   - **Clé API Gemini** (commençant par `AIza...`)
   - **Modèle Gemini** : `gemini-3.5-flash-lite`
4. Cliquez sur **Enregistrer**.

> **Confidentialité** : la clé API et vos recettes sont stockées uniquement dans le `localStorage` de votre appareil et ne sont jamais envoyées vers un serveur tiers autre que l'API Google Gemini lors de la génération.

## 🛠️ Régénérer les icônes

Si vous souhaitez modifier l'icône « œuf dans la poêle » :

```bash
pip install pillow
python make_icons.py
```

Pensez ensuite à incrémenter `CACHE_NAME` dans `sw.js` (ex. `recettes-pwa-v6`) afin que le navigateur recharge les nouveaux fichiers en cache.

## 💡 Bon à savoir

- **Liens Instagram directs** : Instagram bloque la lecture directe de ses pages depuis un navigateur (CORS / anti-scraping). Utilisez le copier-coller de texte ou des captures d'écran.
- **Taille du stockage** : le `localStorage` étant limité à environ 5 Mo selon les navigateurs, les photos d'illustration sont automatiquement redimensionnées et compressées en JPEG. Utilisez régulièrement le bouton **Exporter sauvegarde (.json)** pour archiver vos recettes.
