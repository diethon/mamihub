"""Deploy the current UI/API pair without migrating or changing business flags."""
import argparse
import json
import os
from pathlib import Path
import subprocess


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--release', type=Path, required=True)
    args = parser.parse_args()
    release = args.release.resolve(strict=True)
    manifest = json.loads((release / 'manifest.json').read_text())
    project = Path(manifest['project']).resolve(strict=True)
    previous = Path(manifest['previousRelease']).resolve(strict=True)
    backup = Path(manifest['backup']).resolve(strict=True)
    if release.parent != project.parent / 'mamihub-releases' or previous.parent != release.parent:
        raise RuntimeError('Unexpected release paths')
    if (backup / 'database-before-feedback.dump').stat().st_size < 1000:
        raise RuntimeError('Fresh private backup is required')
    compose = ['docker','compose','--env-file','.env.production','--env-file',str(release/'release.env'),'-f','compose.production.yml','-f','compose.ip-preview.yml','-f',str(release/'compose.domains.yml')]
    subprocess.run(compose + ['config','--quiet'], cwd=project, check=True)
    # Read-only database preflight through the existing backend. Do not run
    # migrate deploy/resolve/reset for a release whose schema is unchanged.
    program = '''
const {Pool}=await import('pg');const p=new Pool({connectionString:process.env.DIRECT_URL||process.env.DATABASE_URL});
try{console.log(JSON.stringify((await p.query('SELECT migration_name, finished_at IS NOT NULL AS complete, rolled_back_at IS NOT NULL AS rolled_back FROM "_prisma_migrations" ORDER BY migration_name')).rows));}finally{await p.end();}
'''
    applied = json.loads(subprocess.check_output(['docker','exec','mamihub-backend-1','node','--input-type=module','-e',program]))
    expected = {p.parent.name for p in (release/'backend-source/prisma/migrations').glob('*/migration.sql')}
    if {item['migration_name'] for item in applied} != expected or any(not item['complete'] or item['rolled_back'] for item in applied):
        raise RuntimeError('Migration history does not match; production unchanged')
    old_schema = (previous/'backend-source/prisma/schema.prisma').read_text(encoding='utf-8-sig')
    if old_schema != (release/'backend-source/prisma/schema.prisma').read_text(encoding='utf-8-sig'):
        raise RuntimeError('Unexpected schema change')
    images = dict(line.split('=',1) for line in (release/'release.env').read_text().splitlines())
    # Docker --env-file and Compose parse quoting differently. Validate against
    # the effective running service environment, preserving the same values.
    running = json.loads(subprocess.check_output(['docker','inspect','mamihub-backend-1']))[0]
    effective = dict(item.split('=',1) for item in running['Config']['Env'])
    effective.update(FRONTEND_URL='https://app.mamihub.shop', MAIL_FROM_NAME='MamiHub')
    validation_env = os.environ.copy()
    validation_env.update(effective)
    validation = ['docker','run','--rm','--network','none']
    for key in effective:
        validation += ['-e',key]
    with (backup/'environment-validation-private.log').open('wb') as log:
        result = subprocess.run(validation+[images['MAMIHUB_BACKEND_IMAGE'],'node','--input-type=module','-e',"import {validateEnvironment} from './dist/config/env.validation.js'; validateEnvironment(process.env); console.log('Environment valid');"], env=validation_env, stdout=log, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError('New backend configuration is invalid; inspect private log; production unchanged')
    try:
        subprocess.run(compose+['up','-d','--no-build','--wait','--wait-timeout','120','backend','frontend'],cwd=project,check=True)
    except subprocess.CalledProcessError:
        subprocess.run([str(backup/'rollback.sh')],check=True)
        raise RuntimeError('New release health failed; previous release restored')
    current = json.loads(subprocess.check_output(['docker','inspect','mamihub-backend-1','mamihub-frontend-1']))
    manifest['deployedImages']={c['Name']:c['Image'] for c in current}
    manifest['productionMigrationsRun']=False
    (release/'manifest.json').write_text(json.dumps(manifest,indent=2))
    print(json.dumps({'activated':release.name,'containersHealthy':True,'schemaChanged':False,'productionMigrationsRun':False}))


if __name__ == '__main__':
    main()
