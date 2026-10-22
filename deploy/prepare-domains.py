"""Prepare an isolated release from the running source; never edit live config."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


def replace_once(file: Path, old: str, new: str) -> None:
    text = file.read_text(encoding="utf-8-sig")
    if old not in text:
        raise RuntimeError(f"Expected release source marker missing: {file.name}")
    file.write_text(text.replace(old, new, 1), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--release", type=Path, required=True)
    args = parser.parse_args()
    project = args.project.resolve(strict=True)
    release = args.release.resolve()
    if release.exists():
        raise RuntimeError("Release already exists; choose a new release ID")
    if release.parent != project.parent / "mamihub-releases":
        raise RuntimeError("Release must be inside the explicit mamihub-releases directory")
    os.umask(0o077)
    release.mkdir(parents=True)
    backup = project.parent / "mamihub-backups" / release.name
    backup.mkdir(parents=True, exist_ok=False)
    payload = Path(__file__).resolve().parents[1]
    for name in [".env.production", "compose.production.yml", "compose.ip-preview.yml"]:
        shutil.copy2(project / name, backup / name)
        (backup / name).chmod(0o600)
    for name in ["deploy/Caddyfile.ip-preview", "mamihub_front-end/Caddyfile"]:
        shutil.copy2(project / name, backup / Path(name).name)
    containers = json.loads(subprocess.check_output([
        "docker", "inspect", "mamihub-frontend-1", "mamihub-backend-1"
    ]))
    private_snapshot = backup / "containers-private.json"
    private_snapshot.write_text(json.dumps(containers), encoding="utf-8")
    private_snapshot.chmod(0o600)
    ignore = shutil.ignore_patterns("node_modules", "dist", ".git", ".env", ".env.*", ".tmp", ".temp", "coverage", "*.log", "*.tsbuildinfo", ".aws", ".codex", "*.pem", "*.key")
    for source, target in [("mamihub_front-end", "marketplace-source"), ("mamihub_back-end", "backend-source")]:
        shutil.copytree(project / source, release / target, ignore=ignore)
    front = release / "marketplace-source"
    back = release / "backend-source"
    subprocess.run([sys.executable, str(payload / "deploy/normalize-brand.py"), str(front)], check=True)
    subprocess.run([sys.executable, str(payload / "deploy/normalize-brand.py"), str(back)], check=True)
    replace_once(front / "index.html", 'type="image/svg+xml"', 'type="image/webp"')
    shutil.copytree(payload / "mamihub_back-end/src/modules/feedback", back / "src/modules/feedback")
    shutil.copytree(payload / "mamihub_back-end/prisma/migrations/202610220001_feedback", back / "prisma/migrations/202610220001_feedback")
    schema = (payload / "mamihub_back-end/prisma/schema.prisma").read_text(encoding="utf-8-sig")
    model = "model Feedback {" + schema.split("model Feedback {", 1)[1]
    with (back / "prisma/schema.prisma").open("a", encoding="utf-8") as stream:
        stream.write("\n" + model)
    app_module = back / "src/app.module.ts"
    replace_once(app_module, "@Module({", "import { FeedbackModule } from './modules/feedback/feedback.module.js';\n\n@Module({")
    replace_once(app_module, "ReportsModule, AdminModule,", "ReportsModule, AdminModule, FeedbackModule,")
    admin = front / "src/pages/Admin"
    shutil.copy2(payload / "mamihub_front-end/src/pages/Admin/AdminFeedback.tsx", admin / "AdminFeedback.tsx")
    replace_once(admin / "AdminPage.tsx", "export function AdminPage()", "import { AdminFeedback } from './AdminFeedback';\n\nexport function AdminPage()")
    replace_once(admin / "AdminPage.tsx", '<Route path="audit-logs"', '<Route path="feedback" element={<AdminFeedback />} />\n    <Route path="audit-logs"')
    replace_once(admin / "AdminLayout.tsx", "ShieldCheck, ScrollText", "ShieldCheck, ScrollText, MessageSquareHeart")
    replace_once(admin / "AdminLayout.tsx", "{ path: 'settings',", "{ path: 'feedback', label: 'Góp ý', icon: MessageSquareHeart }, { path: 'settings',")
    replace_once(admin / "admin.utils.ts", "settings: 'Cài đặt'", "feedback: 'Góp ý người dùng', settings: 'Cài đặt'")
    shutil.copytree(payload / "mamihub-landing-page/dist", release / "landing")
    shutil.copy2(payload / "deploy/Caddyfile.domains", release / "Caddyfile")
    shutil.copy2(payload / "deploy/compose.domains.yml", release / "compose.domains.yml")
    values = {"MAMIHUB_RELEASE_DIR": str(release), "MAMIHUB_BACKEND_IMAGE": f"mamihub-backend:{release.name}", "MAMIHUB_FRONTEND_IMAGE": f"mamihub-frontend:{release.name}", "MAMIHUB_MIGRATE_IMAGE": f"mamihub-migrate:{release.name}"}
    (release / "release.env").write_text("".join(f"{key}={value}\n" for key, value in values.items()), encoding="utf-8")
    manifest = {"release": release.name, "project": str(project), "backup": str(backup), "previousImages": {c["Name"]: c["Image"] for c in containers}, "strategy": "Running marketplace/backend source plus reviewed branding and feedback patch only; no unrelated local lifecycle features", "landingFiles": {str(p.relative_to(release / 'landing')): hashlib.sha256(p.read_bytes()).hexdigest() for p in (release / 'landing').rglob('*') if p.is_file()}}
    (release / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    (backup / "rollback.sh").write_text(f"#!/bin/sh\nset -eu\ncd '{project}'\ndocker compose --env-file .env.production -f compose.production.yml -f compose.ip-preview.yml up -d --no-build --wait --wait-timeout 120 backend frontend\n", encoding="utf-8")
    (backup / "rollback.sh").chmod(0o700)
    print(json.dumps({"prepared": str(release), "backup": str(backup), "liveChanged": False}))


if __name__ == "__main__":
    main()
