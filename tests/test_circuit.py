import json
import shutil
import subprocess
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "gui" / "web" / "circuit.js"


@unittest.skipUnless(shutil.which("node"), "requiere Node.js")
class CircuitDrawingTest(unittest.TestCase):
    def draw(self, source):
        code = (
            "const fs = require('fs'), vm = require('vm');"
            "const ctx = vm.createContext({});"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(SCRIPT))}, 'utf8'), ctx);"
            "try { process.stdout.write(ctx.circuitToSvg(process.argv[1])); }"
            "catch (e) { process.stdout.write('ERROR ' + e.message); }"
        )
        return subprocess.run(
            ["node", "-e", code, source], capture_output=True, text=True, encoding="utf-8", check=True
        ).stdout

    def test_draws_every_component(self):
        lines = [f"{t} 0,{i} 2,{i} {t}x" for i, t in enumerate(["R", "C", "L", "V", "I", "D", "SW", "W"])]
        svg = self.draw("\n".join(lines + ["GND 0,8"]))
        self.assertTrue(svg.startswith("<svg"))
        self.assertNotIn("NaN", svg)
        self.assertNotIn("undefined", svg)

    def test_labels_are_escaped(self):
        svg = self.draw("R 0,0 2,0 <script>alert(1)</script>")
        self.assertNotIn("<script", svg)

    def test_errors_name_the_line(self):
        for source in ("R 0,0 2,0\nX 0,0 1,0", "R 0,0 2,0\nR 0,0", "R 0,0 2,0\nR 0,0 999,0"):
            with self.subTest(source=source):
                self.assertTrue(self.draw(source).startswith("ERROR Línea 2"))


if __name__ == "__main__":
    unittest.main()
