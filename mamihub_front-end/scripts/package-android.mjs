import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const runNode = args => execFileSync(process.execPath, args, { stdio: 'inherit' });
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
  || (process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Android', 'Sdk'));
if (!existsSync('android/local.properties') && sdk && existsSync(sdk)) {
  writeFileSync('android/local.properties', `sdk.dir=${sdk.replaceAll('\\', '/').replaceAll(':', '\\:')}\n`);
}
runNode(['scripts/build-android.mjs']);
runNode(['node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android']);
if (process.platform === 'win32') {
  execFileSync('cmd.exe', ['/d', '/s', '/c', 'android\\gradlew.bat -p android assembleDebug --no-daemon --max-workers=2'], { stdio: 'inherit' });
} else {
  execFileSync('./android/gradlew', ['-p', 'android', 'assembleDebug', '--no-daemon', '--max-workers=2'], { stdio: 'inherit' });
}
mkdirSync('artifacts', { recursive: true });
const apk = 'artifacts/MamiHub.apk';
copyFileSync('android/app/build/outputs/apk/debug/app-debug.apk', apk);
copyFileSync('android/app/build/outputs/apk/debug/app-debug.apk', 'artifacts/MamiHub-1.0.0-debug.apk');
const bytes = readFileSync(apk);
const sha256 = createHash('sha256').update(bytes).digest('hex');
writeFileSync(`${apk}.sha256`, `${sha256}  MamiHub.apk\n`);
writeFileSync('artifacts/MamiHub-1.0.0-debug.apk.sha256`, `${sha256}  MamiHub-1.0.0-debug.apk\n`);
console.log(JSON.stringify({ apk, bytes: bytes.length, sha256, signing: 'Android debug key; installable test build, not a Play Store release' }, null, 2));
