# Imugi Studio — Editeur Photo & Video

Application mobile Android d'edition photo et video, construite avec React + Capacitor + Supabase.

## Fonctionnalites

### Editeur Photo
- 12 filtres preset (Vivid, Cool, Warm, N&B, Vintage, Fade, Chrome, Noir, Golden, Lomo, Clarity)
- Reglages manuels : luminosite, contraste, saturation, teinte, flou, sepia, N&B
- Recadrage avec ratios : Libre, 1:1, 4:3, 3:4, 16:9, 9:16
- Rotation ±90° et miroir horizontal/vertical
- Export vers la galerie ou partage

### Editeur Video
- Rogner une video (trim start/end)
- Fusionner plusieurs videos
- Appliquer des filtres visuels sur video
- Export MP4

### Authentification (Supabase)
- Inscription / Connexion par email + mot de passe
- Connexion Google OAuth
- Session persistante

## Stack technique

| Technologie | Usage |
|---|---|
| React 19 | UI |
| Capacitor 8 | Build Android/iOS |
| Supabase | Auth + base de donnees |
| FFmpeg WASM | Traitement video |
| Tailwind CSS | Styles |
| TypeScript | Typage |

## Installation

```bash
# 1. Cloner le repo
git clone https://github.com/TON_USERNAME/imugi-studio.git
cd imugi-studio

# 2. Installer les dependances
npm install

# 3. Configurer Supabase
# Editer services/supabaseConfig.ts avec vos cles Supabase

# 4. Build web
npm run build

# 5. Synchroniser avec Android
npx cap sync android

# 6. Ouvrir dans Android Studio
npx cap open android
```

## Configuration Supabase

1. Aller sur [supabase.com](https://supabase.com) et creer un projet
2. Dans **Authentication > Providers**, activer **Google OAuth**
3. Copier `Project URL` et `anon key` dans `services/supabaseConfig.ts`
4. Pour Android, ajouter `com.imugiai.studio://auth/callback` comme redirect URL

## Structure du projet

```
├── components/
│   ├── Auth/
│   │   ├── LoginScreen.tsx
│   │   └── RegisterScreen.tsx
│   ├── Editor/
│   │   └── PhotoEditor.tsx
│   ├── Video/
│   │   └── VideoEditor.tsx
│   └── Layout/
│       └── HomeScreen.tsx
├── services/
│   ├── supabaseConfig.ts
│   ├── authService.ts
│   └── storageService.ts
├── App.tsx
├── capacitor.config.ts
└── package.json
```

## Google Play

- Package : `com.imugiai.studio`
- Version : 1.0.0

## Licence

MIT
