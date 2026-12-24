import hashlib
import json
import unittest
from pathlib import Path

from core.advisories import check_advisories, components

VENDOR = Path(__file__).resolve().parent.parent / "gui" / "web" / "vendor"


class VendorTest(unittest.TestCase):
    def test_third_party_files_were_not_altered(self):
        manifest = json.loads((VENDOR / "manifest.json").read_text(encoding="utf-8"))
        for name, info in manifest.items():
            for path, expected in info["files"].items():
                with self.subTest(component=name, file=path):
                    self.assertEqual(hashlib.sha256((VENDOR / path).read_bytes()).hexdigest(), expected)


class AdvisoryTest(unittest.TestCase):
    def test_reports_what_github_returns(self):
        item = {"ghsa_id": "GHSA-x", "severity": "high", "summary": "fallo",
                "vulnerabilities": [{"package": {"name": "mermaid"}}]}
        found = check_advisories(lambda url: [item] if "ecosystem=npm" in url else [])
        self.assertEqual(found, ["mermaid (high): fallo [GHSA-x]"])

    def test_withdrawn_advisories_are_ignored(self):
        self.assertEqual(check_advisories(lambda url: [{"withdrawn_at": "2026-01-01"}]), [])

    def test_offline_is_not_reported_as_safe(self):
        def offline(url):
            raise OSError
        self.assertIsNone(check_advisories(offline))

    def test_covers_vendored_and_python_packages(self):
        self.assertIn("mermaid@11.17.2", components()["npm"])
        self.assertTrue(components()["pip"])


if __name__ == "__main__":
    unittest.main()
