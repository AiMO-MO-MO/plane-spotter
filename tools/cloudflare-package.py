"""Package the audited public build only. Run after node tools/release.mjs."""
from pathlib import Path
from subprocess import check_output
from zipfile import ZIP_DEFLATED, ZipFile


def package():
    root = Path(__file__).resolve().parents[1]
    staged = check_output(["node", "tools/preview-package.mjs"], cwd=root, text=True)
    site = (root / staged.strip()).resolve()
    if site.name != "site" or site.parent.parent != (root / "builds/staging").resolve():
        raise ValueError("Unexpected staging directory")
    archive = site.parent / "little-pilot-spotter.zip"
    with ZipFile(archive, "x", ZIP_DEFLATED) as out:
        for path in sorted(site.rglob("*")):
            relative = path.relative_to(site)
            if relative.as_posix() == ".nojekyll":
                continue
            if path.is_symlink() or any(p.startswith(".") for p in relative.parts):
                raise ValueError(f"Unexpected entry: {relative}")
            if path.is_file():
                out.write(path, relative.as_posix())
    with ZipFile(archive) as check:
        required = {"index.html", "app.js", "request/index.html", "request/form.js", "manifest.webmanifest"}
        if not required.issubset(check.namelist()) or check.testzip() is not None:
            raise ValueError("Incomplete or damaged archive")
        if len(check.filelist) > 1000 or any(f.file_size > 25 * 1024**2 for f in check.filelist):
            raise ValueError("Build exceeds Pages dashboard upload limits")
        print(f"Verified {len(check.filelist)} public files")
    print(archive)


if __name__ == "__main__":
    package()
