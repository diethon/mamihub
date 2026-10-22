"""Activate a prepared domain release after build, backup and migration rehearsal."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--project', type=Path, required=True)
    parser.add_argument('--release', type=Path, required=True)
    args = parser.parse_args()
    os.umask(0o077)
    project = args.project.resolve(strict=True)
    release = args.release.resolve(strict=True)
    if release.parent != project.parent / 'mamihub-releases':
        raise RuntimeError('Unexpected release directory')
    backup = project.parent / 'mamihub-backups' / release.name
    if (backup / 'database-before-feedback.dump').stat().st_size < 1000 or not (backup / 'rollback.sh').is_file():
        raise RuntimeError('Verified backup and rollback script are required')
    compose = ['docker', 'compose', '--env-file', '.env.production', '--env-file', str(release / 'release.env'), '-f', 'compose.production.yml', '-f', 'compose.ip-preview.yml', '-f', str(release / 'compose.domains.yml')]
    subprocess.run(compose + ['config', '--quiet'], cwd=project, check=True)
    code = '''
const {Pool}=await import('pg');const pool=new Pool({connectionString:process.env.DIRECT_URL||process.env.DATABASE_URL});
try {
const migrations=(await pool.query('SELECT migration_name, checksum, finished_at IS NOT NULL AS complete, rolled_back_at IS NOT NULL AS rolled_back FROM "_prisma_migrations" ORDER BY migration_name')).rows;
const feedback=(await pool.query(`SELECT count(*)::int AS count, md5(coalesce(string_agg(row_to_json(f)::text,'' ORDER BY id),'')) AS fingerprint FROM "Feedback" f`)).rows[0];
console.log(JSON.stringify({migrations,feedback}));
}catch(e){console.error('Database check failed: '+e.code);process.exitCode=1;}finally{await pool.end();}
'''
    def state():
        response = subprocess.run(['docker', 'exec', 'mamihub-backend-1', 'node', '--input-type=module', '-e', code], capture_output=True, text=True, check=True)
        return json.loads(response.stdout)
    before = state()
    migrations = release / 'backend-source/prisma/migrations'
    files = {p.parent.name: p.read_bytes() for p in migrations.glob('*/migration.sql')}
    # This exact historical mismatch predates this release and is also present
    # in the original running migration image/upload. Do not rewrite its DB
    # checksum, resolve it, or replay it while deploying this additive module.
    historical = {'202610080002_admin_completion': (
        '35e20deb89257b89101a2a7b444ab8c7c75f188ae196a9ff11fe2b764276a1ec',
        '28ad6a42f8c630e486c31b273be0b70ac8f3a94e100776ae48077e93d85c15c1',
    )}
    discrepancies = []
    for item in before['migrations']:
        data = files.get(item['migration_name'])
        if not item['complete'] or item['rolled_back'] or data is None:
            raise RuntimeError('Existing migration history is incomplete or differs from release')
        normalized = data.replace(b'\r\n', b'\n')
        hashes = {hashlib.sha256(value).hexdigest() for value in [data, normalized, normalized.replace(b'\n', b'\r\n')]}
        if item['checksum'] not in hashes:
            pair = (item['checksum'], hashlib.sha256(normalized).hexdigest())
            if historical.get(item['migration_name']) != pair:
                raise RuntimeError('Unexpected historical migration checksum difference')
            discrepancies.append({'migration':item['migration_name'], 'databaseChecksum':pair[0], 'sourceLFChecksum':pair[1], 'predatesRelease':True, 'historyModified':False})
    pending = set(files) - {item['migration_name'] for item in before['migrations']}
    if pending != {'202610220001_feedback'}:
        raise RuntimeError('Expected only the reviewed feedback migration to be pending')
    with (backup / 'migration-deploy-private.log').open('wb') as log:
        result = subprocess.run(compose + ['run', '--rm', '--no-deps', 'migrate'], cwd=project, stdout=log, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError('Migration failed; live containers unchanged; inspect private migration log')
    after = state()
    if before['feedback'] != after['feedback'] or not any(item['migration_name'] == '202610220001_feedback' and item['complete'] for item in after['migrations']):
        raise RuntimeError('Migration verification failed; live containers unchanged')
    print(json.dumps({'migration':'applied', 'existingFeedbackPreserved':True}), flush=True)
    subprocess.run(compose + ['up', '-d', '--no-build', '--wait', '--wait-timeout', '120', 'backend', 'frontend'], cwd=project, check=True)
    manifest = json.loads((release / 'manifest.json').read_text())
    manifest['landingFiles'] = {str(p.relative_to(release / 'landing')):hashlib.sha256(p.read_bytes()).hexdigest() for p in (release / 'landing').rglob('*') if p.is_file()}
    manifest['feedbackMigration'] = {'name':'202610220001_feedback','existingDataPreserved':True}
    manifest['historicalMigrationDifferences'] = discrepancies
    (release / 'manifest.json').write_text(json.dumps(manifest, indent=2))
    print(json.dumps({'activated':release.name, 'containerHealth':'passed'}), flush=True)


if __name__ == '__main__':
    main()
