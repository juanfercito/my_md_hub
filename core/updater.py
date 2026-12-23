"""
Actualizador basado en git. Solo funciona cuando la app se ejecuta desde un
clon del repositorio, y solo avanza (fast-forward) hasta origin/main.
"""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

BRANCH = "main"
REMOTE_REF = f"origin/{BRANCH}"
APP_DIR = Path(__file__).resolve().parent.parent


class UpdateError(Exception):
    pass


def _run(command, app_dir, timeout):
    # Sin consola en Windows y sin pedir contraseñas que nadie podría escribir
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    try:
        result = subprocess.run(
            command, cwd=app_dir, env=env, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=timeout, creationflags=flags,
        )
    except FileNotFoundError:
        raise UpdateError("No se encontró git en el sistema.")
    except subprocess.TimeoutExpired:
        raise UpdateError("La operación tardó demasiado. Revisa tu conexión.")
    if result.returncode != 0:
        detail = (result.stderr or result.stdout).strip().splitlines()
        raise UpdateError(detail[-1] if detail else "Falló la actualización.")
    return result.stdout.strip()


def _git(app_dir, *args, timeout=30):
    return _run(["git", *args], app_dir, timeout)


def check_updates(app_dir: Path = APP_DIR) -> dict:
    """Consulta GitHub y devuelve los cambios pendientes, sin aplicarlos."""
    if not (Path(app_dir) / ".git").exists():
        raise UpdateError("Esta instalación no admite actualizaciones. Reinstala con el instalador del proyecto.")
    _git(app_dir, "fetch", "--quiet", "origin", BRANCH, timeout=60)
    log = _git(app_dir, "log", "--format=%s", f"HEAD..{REMOTE_REF}")
    return {"changes": log.splitlines()}


def apply_update(app_dir: Path = APP_DIR) -> dict:
    """Instala las dependencias nuevas y avanza el código hasta origin/main."""
    changes = check_updates(app_dir)["changes"]
    if not changes:
        return {"changes": []}

    if _git(app_dir, "rev-parse", "--abbrev-ref", "HEAD") != BRANCH:
        raise UpdateError(f"La instalación no está en la rama {BRANCH}.")
    if _git(app_dir, "status", "--porcelain", "--untracked-files=no"):
        raise UpdateError("Hay archivos modificados en la instalación; no se sobrescriben.")
    if _git(app_dir, "rev-list", f"{REMOTE_REF}..HEAD"):
        raise UpdateError("La instalación tiene commits propios que no están en GitHub.")

    # Las dependencias van primero: si fallan, el código queda como estaba
    if _git(app_dir, "diff", "--name-only", "HEAD", REMOTE_REF, "--", "requirements.txt"):
        with tempfile.TemporaryDirectory() as tmp:
            requirements = Path(tmp) / "requirements.txt"
            requirements.write_text(_git(app_dir, "show", f"{REMOTE_REF}:requirements.txt"), encoding="utf-8")
            python = Path(sys.executable).with_name("python.exe" if os.name == "nt" else Path(sys.executable).name)
            _run([str(python), "-m", "pip", "install", "-r", str(requirements)], app_dir, timeout=600)

    _git(app_dir, "merge", "--ff-only", "--quiet", REMOTE_REF)
    return {"changes": changes}
