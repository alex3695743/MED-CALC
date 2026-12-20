import hashlib
import subprocess
from pathlib import Path

from pydantic import BaseModel

from .sources import backend_files

APP_ROOT = Path(__file__).resolve().parents[2]


class CodeRevision(BaseModel):
    git_commit: str | None
    git_dirty: bool | None
    source_sha256: str


class ApplicationVersion(BaseModel):
    version: str
    revision: CodeRevision


def code_revision() -> CodeRevision:
    # Huella reproducible de los archivos del backend, sin rutas absolutas ni datos de consultas.
    names = ['calculator-metadata.json']
    names.extend(path.relative_to(APP_ROOT).as_posix() for path in backend_files(APP_ROOT / 'backend'))
    digest = hashlib.sha256()
    for name in sorted(names):
        digest.update(name.encode('utf-8') + b'\0')
        digest.update((APP_ROOT / name).read_bytes().replace(b'\r\n', b'\n') + b'\0')

    def git(*args):
        return subprocess.check_output(
            ['git', '-C', str(APP_ROOT), *args], stderr=subprocess.DEVNULL,
            timeout=3, text=True, encoding='utf-8',
        ).strip()

    try:
        commit = git('rev-parse', 'HEAD')
        dirty = bool(git('status', '--porcelain', '--untracked-files=normal', '--', *names))
    except (OSError, subprocess.SubprocessError):
        commit, dirty = None, None
    return CodeRevision(git_commit=commit, git_dirty=dirty, source_sha256=digest.hexdigest())
