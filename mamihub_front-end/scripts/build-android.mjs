import { execFileSync } from 'node:child_process';

const api = new URL(process.env.MAMIHUB_ANDROID_API_URL || 'https://api.mamihub.shop/api');
if (api.protocol !== 'https:' || api.username || api.password || api.search || api.hash
  || api.hostname === 'app.mamihub.shop' || api.pathname !== '/api') {
  throw new Error('Android API must be an HTTPS /api URL on a host different from the bundled app host.');
}
process.env.VITE_API_URL = api.href.replace(/\/$/, '');
// OAuth client IDs are public identifiers; never put a client secret in this build.
process.env.VITE_GOOGLE_CLIENT_ID = process.env.MAMIHUB_ANDROID_GOOGLE_CLIENT_ID
  || '589931511858-i27gl1al6cgfjgj1lj0tqhqmv15ir4qj.apps.googleusercontent.com';
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-b'], { stdio: 'inherit' });
const { build } = await import('vite');
await build({ mode: 'android', build: { outDir: 'dist-android' } });
