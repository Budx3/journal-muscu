// Construit l'APK debug de l'app Android (US49) avec le Gradle du projet android/.
// Usage : npm run android:apk (après npm run build:android). Nécessite Java 21 et le SDK Android.
// Résultat : android/app/build/outputs/apk/debug/app-debug.apk
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const androidDir = fileURLToPath(new URL('../android/', import.meta.url));
const windows = process.platform === 'win32';
const result = spawnSync(windows ? 'gradlew.bat' : './gradlew', ['assembleDebug'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: windows,
});
process.exit(result.status ?? 1);
