import subprocess
import tempfile
import unittest
from pathlib import Path

from core.updater import UpdateError, apply_update, check_updates


def git(cwd, *args):
    subprocess.run(
        ["git", "-c", "user.name=t", "-c", "user.email=t@example.invalid", *args],
        cwd=cwd, check=True, capture_output=True,
    )


def commit(repo, name, text):
    (repo / name).write_text(text, encoding="utf-8")
    git(repo, "add", name)
    git(repo, "commit", "-qm", f"cambio {text}")


class UpdaterTest(unittest.TestCase):
    """Usa repositorios temporales que hacen de GitHub y de instalación."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.remote = self.root / "remote"
        self.app = self.root / "app"
        self.remote.mkdir()
        git(self.remote, "init", "-q", "-b", "main")
        commit(self.remote, "a.txt", "uno")
        git(self.root, "clone", "-q", str(self.remote), str(self.app))

    def test_up_to_date(self):
        self.assertEqual(check_updates(self.app), {"changes": []})

    def test_update_is_applied(self):
        commit(self.remote, "a.txt", "dos")
        self.assertEqual(apply_update(self.app), {"changes": ["cambio dos"]})
        self.assertEqual((self.app / "a.txt").read_text(encoding="utf-8"), "dos")

    def test_local_edits_are_not_overwritten(self):
        commit(self.remote, "a.txt", "dos")
        (self.app / "a.txt").write_text("mio", encoding="utf-8")
        with self.assertRaises(UpdateError):
            apply_update(self.app)
        self.assertEqual((self.app / "a.txt").read_text(encoding="utf-8"), "mio")

    def test_diverged_history_is_refused(self):
        commit(self.remote, "a.txt", "dos")
        commit(self.app, "b.txt", "local")
        with self.assertRaises(UpdateError):
            apply_update(self.app)

    def test_folder_without_git(self):
        with self.assertRaises(UpdateError):
            check_updates(self.root)


if __name__ == "__main__":
    unittest.main()
