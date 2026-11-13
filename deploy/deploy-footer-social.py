import hashlib
import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import tarfile
from urllib.parse import urlsplit, parse_qs, unquote

os.umask(0o077)
home = Path('/home/mamihubadmin')
project = home / 'mamihub-staging-20261013'
previous = home / 'mamihub-releases/20261107-subscriptions'
release = home / 'mamihub-releases/20261111-footer-social'
backup = home / 'mamihub-backups' / release.name
archive = home / 'mamihub-footer-social-20261111.tar.gz'

print("=== 1. PRE-FLIGHT CHECKS ===")
assert archive.is_file(), "Archive missing"
assert not release.exists(), "Release already exists"
assert not backup.exists(), "Backup already exists"
assert previous.is_dir(), "Previous release missing"

backup.mkdir(parents=True)

print("=== 2. SNAPSHOT CONTAINERS ===")
containers = json.loads(subprocess.check_output(['docker', 'inspect', 'mamihub-backend-1', 'mamihub-frontend-1']))
(backup / 'containers-private.json').write_text(json.dumps(containers))
shutil.copy2(project / '.env.production', backup / '.env.production')

print("=== 3. DATABASE BACKUP ===")
container = containers[0]
values = dict(item.split('=', 1) for item in container['Config']['Env'])
dsn = urlsplit(values.get('DIRECT_URL') or values['DATABASE_URL'])
env = os.environ.copy()
env.update(
    PGHOST=dsn.hostname,
    PGPORT=str(dsn.port or 5432),
    PGUSER=unquote(dsn.username),
    PGPASSWORD=unquote(dsn.password),
    PGDATABASE=dsn.path.lstrip('/'),
    PGSSLMODE=parse_qs(dsn.query).get('sslmode', ['require'])[0]
)
db_archive = backup / 'database-before-footer-social.dump'
args = ['docker', 'run', '--rm']
for key in ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD', 'PGDATABASE', 'PGSSLMODE']:
    args += ['-e', key]
with db_archive.open('wb') as out, (backup / 'database-backup-private.log').open('wb') as log:
    result = subprocess.run(args + ['postgres:17', 'pg_dump', '--format=custom', '--no-owner', '--no-acl'], env=env, stdout=out, stderr=log)
if result.returncode or db_archive.stat().st_size < 1000:
    raise RuntimeError(f'Database backup failed; code {result.returncode}; bytes {db_archive.stat().st_size if db_archive.exists() else 0}')
with db_archive.open('rb') as source:
    verified = subprocess.run(['docker', 'run', '--rm', '-i', 'postgres:17', 'pg_restore', '--list'], stdin=source, capture_output=True)
if verified.returncode:
    raise RuntimeError('Backup archive verification failed')
print(f"Database backed up: {db_archive.stat().st_size} bytes, verified OK.")

print("=== 4. CREATE ROLLBACK SCRIPT ===")
rollback_cmd = [
    'docker', 'compose',
    '--env-file', '.env.production',
    '--env-file', str(previous / 'release.env'),
    '-f', 'compose.production.yml',
    '-f', 'compose.ip-preview.yml',
    '-f', str(previous / 'compose.domains.yml'),
    'up', '-d', '--no-build', '--wait', '--wait-timeout', '120', 'backend', 'frontend'
]
(backup / 'rollback.sh').write_text('#!/bin/sh\nset -eu\ncd ' + shlex.quote(str(project)) + '\n' + shlex.join(rollback_cmd) + '\n')
(backup / 'rollback.sh').chmod(0o700)

print("=== 5. EXTRACT RELEASE SOURCES ===")
release.mkdir(parents=True)
with tarfile.open(archive) as tar:
    for member in tar.getmembers():
        if member.isfile():
            target_rel = Path(member.name)
            if target_rel.parts[0] == 'mamihub_front-end':
                dest = release / 'marketplace-source' / Path(*target_rel.parts[1:])
            elif target_rel == Path('deploy/Caddyfile.domains'):
                dest = release / 'Caddyfile'
            elif target_rel == Path('deploy/compose.domains.yml'):
                dest = release / 'compose.domains.yml'
            elif target_rel == Path('compose.production.yml'):
                dest = project / 'compose.production.yml'
            else:
                dest = release / target_rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(tar.extractfile(member).read())

# Retain backend-source and landing from previous release
shutil.copytree(previous / 'backend-source', release / 'backend-source')
shutil.copytree(previous / 'landing', release / 'landing')

values = {
    'MAMIHUB_RELEASE_DIR': str(release),
    'MAMIHUB_BACKEND_IMAGE': f'mamihub-backend:{previous.name}',
    'MAMIHUB_FRONTEND_IMAGE': f'mamihub-frontend:{release.name}',
    'MAMIHUB_MIGRATE_IMAGE': f'mamihub-migrate:{previous.name}',
}
(release / 'release.env').write_text(''.join(f'{k}={v}\n' for k, v in values.items()))
print("Release prepared in:", release)

print("=== 6. UPDATE .env.production IN PROJECT ===")
env_prod_path = project / '.env.production'
env_lines = env_prod_path.read_text().splitlines()
new_env_lines = []
for line in env_lines:
    if line.startswith('VITE_FACEBOOK_URL='):
        new_env_lines.append('VITE_FACEBOOK_URL="https://www.facebook.com/mamihub.official"')
    elif line.startswith('VITE_TIKTOK_URL='):
        new_env_lines.append('VITE_TIKTOK_URL="https://www.tiktok.com/@mamihub.official"')
    elif line.startswith('VITE_INSTAGRAM_URL='):
        continue  # Remove Instagram
    else:
        new_env_lines.append(line)
env_prod_path.write_text('\n'.join(new_env_lines) + '\n')
print("Updated .env.production with Facebook and TikTok URLs, removed Instagram.")

print("=== 7. BUILD DOCKER FRONTEND ===")
compose = [
    'docker', 'compose',
    '--env-file', '.env.production',
    '--env-file', str(release / 'release.env'),
    '-f', 'compose.production.yml',
    '-f', 'compose.ip-preview.yml',
    '-f', str(release / 'compose.domains.yml')
]
subprocess.run(compose + ['build', 'frontend'], cwd=project, check=True)
print("Docker frontend built successfully.")

print("=== 8. ACTIVATE CONTAINERS ===")
subprocess.run(compose + ['up', '-d', '--no-build', '--wait', '--wait-timeout', '120', 'backend', 'frontend'], cwd=project, check=True)
print("New release activated!")

print("=== 9. VERIFY CONTAINER STATUS ===")
status = subprocess.check_output(['docker', 'ps', '--format', 'table {{.Names}}\t{{.Status}}\t{{.Image}}']).decode()
print(status)
