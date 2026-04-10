# 📁 Dossier Assets

## 🎨 Pour changer l'icône de l'application

1. **Placez votre icône ici** :
   - Nom du fichier : `icon.png`
   - Taille recommandée : **1024x1024 pixels**
   - Format : PNG (avec ou sans transparence)

2. **Générez les icônes automatiquement** :
   ```bash
   npm install @capacitor/assets --save-dev
   npx capacitor-assets generate
   ```

3. **C'est tout !** Les icônes seront générées dans les dossiers Android appropriés.

---

## 📋 Spécifications de l'icône

- **Taille** : 1024x1024 pixels (minimum)
- **Format** : PNG
- **Fond** : Transparent (recommandé) ou coloré
- **Style** : Simple, reconnaissable, contrasté

---

## ✅ Après génération

Les icônes seront créées dans :
- `android/app/src/main/res/mipmap-*/ic_launcher.png`
- `android/app/src/main/res/mipmap-*/ic_launcher_round.png`

Vous pouvez ensuite rebuild l'application :
```bash
cd android
./gradlew clean
./gradlew bundleRelease
```



