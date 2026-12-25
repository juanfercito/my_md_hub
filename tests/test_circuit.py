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


@unittest.skipUnless(shutil.which("node"), "requiere Node.js")
class CircuitSolveTest(unittest.TestCase):
    """Compara con resultados calculados a mano."""

    def solve(self, source, invert=False):
        files = [str(SCRIPT.with_name(n)) for n in ("circuit-solve.js", "circuit-mesh.js", "circuit.js")]
        code = (
            "const fs = require('fs'), vm = require('vm');"
            "const ctx = vm.createContext({});"
            f"for (const f of {json.dumps(files)}) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);"
            "try { let p = ctx.parseCircuit(process.argv[1]);"
            f" if ({json.dumps(invert)}) p = ctx.invertSources(p);"
            " const a = ctx.analyzeCircuit(p, p.frequency);"
            " const m = p.method === 'mallas' ? ctx.meshAnalysis(p, a) : null;"
            " process.stdout.write(JSON.stringify({ r: Object.fromEntries(a.results.map(x => [x.element.name,"
            " {v: x.v.re, vi: x.v.im, i: x.i.re, p: x.s.re}])),"
            " nodal: ctx.nodalEquations(a), lvk: ctx.loopEquations(a),"
            " mesh: m && { i: m.currents.map(c => [c.re, c.im]), titles: m.equations.map(e => e.title) } })); }"
            "catch (e) { process.stdout.write(JSON.stringify({ error: e.message })); }"
        )
        out = subprocess.run(["node", "-e", code, source], capture_output=True, text=True, encoding="utf-8", check=True)
        return json.loads(out.stdout)

    def assertBalanced(self, result):
        self.assertAlmostEqual(sum(e["p"] for e in result["r"].values()), 0, places=6)

    def test_two_meshes(self):
        out = self.solve("metodo mallas\nV 0,0 0,2 10 V\nR 0,0 2,0 2 Ω\nR 2,0 2,2 4 Ω\n"
                         "R 2,0 4,0 2 Ω\nR 4,0 4,2 2 Ω\nW 0,2 2,2\nW 2,2 4,2")
        # 6 I1 - 4 I2 = 10  y  -4 I1 + 8 I2 = 0  ->  I1 = 2.5, I2 = 1.25
        self.assertAlmostEqual(out["mesh"]["i"][0][0], 2.5, places=6)
        self.assertAlmostEqual(out["mesh"]["i"][1][0], 1.25, places=6)

    def test_supermesh(self):
        out = self.solve("metodo mallas\nV 0,0 0,2 10 V\nR 0,0 2,0 2 Ω\nI 2,0 2,2 2 A\n"
                         "R 2,0 4,0 3 Ω\nR 4,0 4,2 5 Ω\nW 0,2 2,2\nW 2,2 4,2")
        # I1 - I2 = 2  y  2 I1 + 8 I2 = 10  ->  I1 = 2.6, I2 = 0.6
        self.assertAlmostEqual(out["mesh"]["i"][0][0], 2.6, places=6)
        self.assertAlmostEqual(out["mesh"]["i"][1][0], 0.6, places=6)
        self.assertTrue(any("supermalla" in t for t in out["mesh"]["titles"]))

    def test_outer_current_source_fixes_its_mesh(self):
        out = self.solve("metodo mallas\nI 0,2 0,0 3 A\nR 0,0 2,0 1 Ω\nR 2,0 2,2 2 Ω\nW 0,2 2,2")
        self.assertAlmostEqual(out["mesh"]["i"][0][0], 3, places=6)

    def test_ac_meshes_match_nodal(self):
        out = self.solve("metodo mallas\nfrecuencia 60 Hz\nV 0,0 0,2 120 V\nR 0,0 2,0 10 Ω\n"
                         "C 2,0 2,2 100 µF\nL 2,0 4,0 20 mH\nR 4,0 4,2 50 Ω\nW 0,2 2,2\nW 2,2 4,2")
        self.assertEqual(len(out["mesh"]["i"]), 2)

    def test_crossing_wires_are_refused_for_meshes(self):
        out = self.solve("metodo mallas\nV 0,0 0,2 5 V\nR 0,0 2,2 1 Ω\nW 0,2 2,0\nW 2,0 2,2")
        self.assertIn("cruzarse", out["error"])

    def test_voltage_divider(self):
        out = self.solve("V 0,0 0,2 12 V\nR 0,0 2,0 1 kΩ\nR 2,0 2,2 2 kΩ\nW 0,2 2,2")
        self.assertAlmostEqual(out["r"]["R2"]["v"], 8, places=6)
        self.assertAlmostEqual(out["r"]["R1"]["i"], 0.004, places=9)
        self.assertAlmostEqual(out["r"]["V1"]["p"], -0.048, places=8)
        self.assertEqual(len(out["lvk"]), 1)
        self.assertBalanced(out)

    def test_supernode(self):
        out = self.solve("I 0,4 0,0 I1 = 2 A\nR 0,0 0,4 R1 = 2 Ω\nV 0,0 2,0 V1 = 2 V\n"
                         "R 2,0 2,4 R2 = 4 Ω\nW 0,4 2,4\nGND 0,4")
        # Va/2 + Vb/4 = 2 con Va - Vb = 2  ->  Va = 10/3, Vb = 4/3
        self.assertAlmostEqual(out["r"]["R1"]["v"], 10 / 3, places=6)
        self.assertAlmostEqual(out["r"]["R2"]["v"], 4 / 3, places=6)
        self.assertTrue(any("supernodo" in e["title"] for e in out["nodal"]))
        self.assertBalanced(out)

    def test_inverting_polarity_changes_signs_and_blocks_the_diode(self):
        source = "V 0,0 0,2 5 V\nD 0,0 2,0 D1\nR 2,0 2,2 1 kΩ\nW 0,2 2,2"
        direct, reverse = self.solve(source), self.solve(source, invert=True)
        self.assertAlmostEqual(direct["r"]["R1"]["i"], 0.005, places=9)
        self.assertAlmostEqual(reverse["r"]["R1"]["i"], 0, places=9)
        self.assertAlmostEqual(reverse["r"]["D1"]["v"], -5, places=6)

    def test_ac_resistor_capacitor(self):
        # R = Xc: la tensión en C es 10/raíz(2) y atrasa 45 grados
        out = self.solve("frecuencia 1000 Hz\nV 0,0 0,2 10 V\nR 0,0 2,0 1 kΩ\n"
                         "C 2,0 2,2 159.15494309 nF\nW 0,2 2,2")
        self.assertAlmostEqual(out["r"]["C1"]["v"], 5, places=5)
        self.assertAlmostEqual(out["r"]["C1"]["vi"], -5, places=5)
        self.assertBalanced(out)

    def test_dc_inductor_and_open_switch(self):
        out = self.solve("V 0,0 0,2 10 V\nL 0,0 2,0 1 mH\nR 2,0 2,2 5 Ω\nSW 2,0 4,0 S1\n"
                         "R 4,0 4,2 5 Ω\nW 0,2 2,2\nW 2,2 4,2")
        self.assertAlmostEqual(out["r"]["L1"]["i"], 2, places=6)
        self.assertAlmostEqual(out["r"]["R2"]["i"], 0, places=6)

    def test_impossible_or_incomplete_circuits_explain_why(self):
        for source in ("V 0,0 0,2 5 V\nW 0,0 0,2", "V 0,0 0,2 5 V\nR 0,0 0,2 R1"):
            with self.subTest(source=source):
                self.assertIn("error", self.solve(source))


if __name__ == "__main__":
    unittest.main()
