"""Prepare exact local application sources; retain the previous domain release."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess


def main() -> None:
    parser = argparse.ArgumentParser()
    for name in ['project', 'previous', 'release', 'payload']:
        parser.add_argument('--' + name, type=Path, required=True)
    args = parser.parse_args()
    project = args.project.resolve(strict=True)
    previous = args.previous.resolve(strict=True)
    payload = args.payload.resolve(strict=True)
    release = args.release.resolve()
    expected_parent = project.parent / 'mamihub-releases'
    if previous.parent != expected_parent or release.parent != expected_parent or release.exists():
        raise RuntimeError('Require a new release beside the existing release')
    os.umask(0o077)
    backup = project.parent / 'mamihub-backups' / release.name
    backup.mkdir(parents=True, exist_ok=False)
    containers = json.loads(subprocess.check_output(['docker', 'inspect', 'mamihub-backend-1', 'mamihub-frontend-1']))
    (backup / 'containers-private.json').write_text(json.dumps(containers))
    shutil.copy2(project / '.env.production', backup / '.env.production')
    (backup / '.env.production').chmod(0o600)
    for filename in ['Caddyfile', 'compose.domains.yml', 'release.env', 'manifest.json']:
        shutil.copy2(previous / filename, backup / filename)
    # No schema changes are needed for this UI/API alignment release.
    schema = Path('prisma/schema.prisma')
    if (payload / 'mamihub_back-end' / schema).read_text(encoding='utf-8-sig') != (previous / 'backend-source' / schema).read_text(encoding='utf-8-sig'):
        raise RuntimeError('Schema differs from the deployed release; review before activation')
    release.mkdir()
    for source, target in [('mamihub_front-end', 'marketplace-source'), ('mamihub_back-end', 'backend-source')]:
        shutil.copytree(payload / source, release / target)
    shutil.copytree(payload / 'mamihub-landing-page/dist', release / 'landing')
    shutil.copy2(payload / 'deploy/Caddyfile.domains', release / 'Caddyfile')
    shutil.copy2(payload / 'deploy/compose.domains.yml', release / 'compose.domains.yml')
    values = {'MAMIHUB_RELEASE_DIR':str(release), 'MAMIHUB_BACKEND_IMAGE':f'mamihub-backend:{release.name}', 'MAMIHUB_FRONTEND_IMAGE':f'mamihub-frontend:{release.name}', 'MAMIHUB_MIGRATE_IMAGE':f'mamihub-migrate:{release.name}'}
    (release / 'release.env').write_text(''.join(f'{key}={value}\n' for key,value in values.items()))
    (backup / 'rollback.sh').write_text(f"#!/bin/sh\nset -eu\ncd '{project}'\ndocker compose --env-file .env.production --env-file '{previous / 'release.env'}' -f compose.production.yml -f compose.ip-preview.yml -f '{previous / 'compose.domains.yml'}' up -d --no-build --wait --wait-timeout 120 backend frontend\n")
    (backup / 'rollback.sh').chmod(0o700)
    source_manifest = json.loads((payload / 'source-manifest.json').read_text())
    feature = re.search(r'\bFREE_EXCHANGE_ENABLED[^=]*=\s*(true|false)', (release/'marketplace-source/src/lib/features.ts').read_text())
    if feature is None:
        raise RuntimeError('Cannot determine free exchange UI flag from source')
    public_version = {'release':release.name,'baseCommit':source_manifest['baseCommit'],'sourceFingerprint':hashlib.sha256(json.dumps(source_manifest['files'],sort_keys=True).encode()).hexdigest(),'marketplace':'current local frontend','freeExchangeUI':feature.group(1) == 'true'}
    (release/'marketplace-source/public/release-info.json').write_text(json.dumps(public_version,indent=2))
    manifest = {'release':release.name,'project':str(project),'previousRelease':str(previous),'backup':str(backup),'strategy':'Exact local frontend and compatible current backend; no business flag changes or production migrations','sourceManifest':source_manifest,'previousImages':{c['Name']:c['Image'] for c in containers},'landingFiles':{str(p.relative_to(release / 'landing')):hashlib.sha256(p.read_bytes()).hexdigest() for p in (release / 'landing').rglob('*') if p.is_file()}}
    (release / 'manifest.json').write_text(json.dumps(manifest,indent=2))
    print(json.dumps({'prepared':str(release),'exactLocalSources':True,'schemaUnchanged':True,'liveChanged':False}))


if __name__ == '__main__':
    main()
