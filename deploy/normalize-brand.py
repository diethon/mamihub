"""Normalize display copy without changing domains, identifiers or asset names."""
from pathlib import Path
import re
import sys


def normalize(text: str) -> str:
    text = re.sub(r"\bMamihub\b", "MamiHub", text)
    # The existing LOGO MAMIHUB-*.webp filenames are case-sensitive.
    return re.sub(r"\bMAMIHUB\b(?![-_])", "MamiHub", text)


def main() -> None:
    for argument in sys.argv[1:]:
        root = Path(argument).resolve(strict=True)
        files = [root / "index.html"]
        files.extend(p for p in (root / "src").rglob("*")
                     if p.is_file() and p.suffix in {".ts", ".tsx"})
        changed = []
        for file in files:
            if not file.is_file() or "generated" in file.parts or file.name == "consent-policy.ts":
                # Existing versioned consent snapshots must remain immutable.
                continue
            original = file.read_bytes().decode("utf-8-sig")
            updated = normalize(original)
            if updated != original:
                file.write_bytes(updated.encode("utf-8"))
                changed.append(str(file.relative_to(root)))
        print(f"{root.name}: normalized {len(changed)} files")


if __name__ == "__main__":
    main()
