# Clé de signature de l'app Android (US53)

Android n'installe une mise à jour par-dessus l'app que si elle est signée **avec la même clé**. Cette clé est donc précieuse : la perdre oblige à désinstaller l'app (et à perdre ses données) pour passer à une nouvelle clé. La faire fuiter permet à quelqu'un d'autre de publier une fausse mise à jour.

Règles :

- La clé n'est jamais dans le dépôt, ni dans un log, ni dans un artefact. Le `.gitignore` refuse `*.jks`, `*.keystore`, `*.p12` et `*.b64`, mais le plus sûr est de la créer **hors du dossier du projet**.
- Romain crée la clé, la garde dans son gestionnaire de mots de passe et crée lui-même les secrets GitHub. Claude Code ne la crée pas et ne manipule aucun mot de passe.

## 1. Créer la clé (une seule fois)

`keytool` est fourni avec Java. Si Java n'est pas installé, installer le JDK 21 (PowerShell) :

```powershell
winget install EclipseAdoptium.Temurin.21.JDK
```

Rouvrir PowerShell, puis, dans un dossier hors du projet (par exemple `Documents\cle-journal-muscu`) :

```powershell
keytool -genkeypair -v -keystore journal-muscu-release.jks -storetype PKCS12 -alias journal-muscu -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Journal Muscu"
```

- RSA 4096 bits, valable 10 000 jours (plus de 27 ans).
- `keytool` demande le mot de passe au clavier : il n'apparaît ni à l'écran ni dans l'historique. Prendre un mot de passe long, généré par le gestionnaire de mots de passe.
- Au format PKCS12, la clé et le keystore partagent **le même mot de passe** : les deux secrets de mot de passe auront la même valeur.

Noter l'empreinte du certificat (elle n'est pas secrète, elle sert à vérifier les releases) :

```powershell
keytool -list -v -keystore journal-muscu-release.jks -alias journal-muscu
```

Garder la ligne `SHA256:`.

## 2. Sauvegarder

Dans le gestionnaire de mots de passe, une entrée « Journal Muscu, clé de signature Android » avec :

- le fichier `journal-muscu-release.jks` en pièce jointe ;
- le mot de passe ;
- l'alias : `journal-muscu` ;
- l'empreinte SHA-256.

## 3. Créer les 4 secrets GitHub

Encoder le keystore en base64 et le copier dans le presse-papiers :

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\journal-muscu-release.jks")) | Set-Clipboard
```

Sur GitHub, dépôt `journal-muscu` › Settings › Secrets and variables › Actions › New repository secret, créer :

| Nom | Valeur |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | le contenu du presse-papiers (keystore en base64) |
| `ANDROID_KEYSTORE_PASSWORD` | le mot de passe |
| `ANDROID_KEY_ALIAS` | `journal-muscu` |
| `ANDROID_KEY_PASSWORD` | le même mot de passe |

Vider ensuite le presse-papiers (copier autre chose). Une fois la sauvegarde vérifiée dans le gestionnaire de mots de passe, le fichier local peut rester dans son dossier hors du projet ou être supprimé.

## 4. Publier une version

1. Dans une PR, mettre à jour `version` dans `package.json` (par exemple `0.1.1`), puis la fusionner dans `main`.
2. Depuis `main` à jour :

   ```powershell
   git tag v0.1.1
   ```

   ```powershell
   git push origin v0.1.1
   ```

3. Le workflow « Release » (onglet Actions) vérifie les secrets et la version, construit l'APK, le signe, affiche le certificat (`apksigner verify --print-certs`) et crée la GitHub Release avec `journal-muscu-v0.1.1.apk`.

Version de l'app : `versionName` = version de `package.json` (et du tag) ; `versionCode` = majeur × 1 000 000 + mineur × 1 000 + correctif (0.1.1 donne 1001). Il augmente à chaque nouvelle version, ce qu'Android exige pour une mise à jour.

Le tag doit correspondre à `package.json` : sinon le workflow s'arrête sans rien publier. Sans les 4 secrets, même chose, avec un message qui dit lesquels manquent.

## Vérifier une release

Dans le log du run, étape « Vérifier la signature » : la ligne `Signer #1 certificate SHA-256 digest` doit être l'empreinte notée à l'étape 1, identique d'une release à l'autre. Les secrets n'apparaissent jamais dans les logs (GitHub les remplace par `***` s'ils y passaient).

## Le jour du Play Store

Utiliser Play App Signing en **fournissant cette même clé** à Google (outil PEPK proposé par la Play Console), puis créer une clé d'envoi séparée pour la CI. Ne pas laisser Google générer une nouvelle clé : les installations faites avec Obtainium ne pourraient plus se mettre à jour. Voir `docs/strategie-native.md`.
