import unittest

from core.parser import parse_md


class SanitizeTest(unittest.TestCase):
    def test_removes_active_content(self):
        cases = [
            '<script>alert(1)</script>',
            '<img src="x" onerror="alert(1)">',
            '<div onclick="alert(1)">x</div>',
            '<iframe src="https://example.com"></iframe>',
            '[a](javascript:alert(1))',
            '<a href="JaVaScRiPt:alert(1)">a</a>',
            '<svg onload="alert(1)"></svg>',
            '<style>body{display:none}</style>',
        ]
        for source in cases:
            with self.subTest(source=source):
                html = parse_md(source).lower()
                for bad in ("<script", "onerror", "onclick", "onload", "<iframe", "javascript:", "<style"):
                    self.assertNotIn(bad, html)

    def test_keeps_normal_formatting(self):
        html = parse_md("H<sub>2</sub>O x<sup>2</sup> **n** [web](https://example.com)\n\n| a |\n| - |\n| 1 |")
        for good in ("<sub>2</sub>", "<sup>2</sup>", "<strong>n</strong>", 'href="https://example.com"', "<table>"):
            self.assertIn(good, html)

    def test_document_ids_cannot_shadow_the_interface(self):
        html = parse_md('# Editor mode\n\n<div id="view-mode">x</div>')
        self.assertIn('id="md-editor-mode"', html)
        self.assertIn('id="md-view-mode"', html)

    def test_footnote_links_still_match(self):
        html = parse_md("Nota[^1]\n\n[^1]: pie")
        self.assertIn('href="#md-fn-1"', html)
        self.assertIn('id="md-fn-1"', html)


class RenderTest(unittest.TestCase):
    def test_underscore_emphasis(self):
        self.assertIn("<em>cursiva</em>", parse_md("_cursiva_"))
        self.assertNotIn("<em>", parse_md("mi_variable_larga"))

    def test_task_lists(self):
        html = parse_md("- [x] hecho\n- [ ] pendiente")
        self.assertEqual(html.count('type="checkbox"'), 2)
        self.assertEqual(html.count("checked"), 1)

    def test_inputs_from_documents_are_disabled_checkboxes(self):
        html = parse_md('<input type="password" name="x" onfocus="alert(1)">')
        self.assertNotIn("password", html)
        self.assertNotIn("onfocus", html)
        self.assertIn("disabled", html)


class MathTest(unittest.TestCase):
    def test_formulas_arrive_intact(self):
        for source in (r"$a_1 + b_2$", r"$$x^*+y^*$$", r"\( \{x\} \)", "\\[\n\\frac{a}{b} \\\\ c\n\\]"):
            with self.subTest(source=source):
                html = parse_md(source)
                self.assertIn(source, html)
                self.assertIn('class="math', html)

    def test_prices_and_code_are_not_formulas(self):
        for source in ("cuesta $5 y $10", "`$x_1$`", "```\n$x_1$\n```", r"\$x\$"):
            with self.subTest(source=source):
                self.assertNotIn('class="math', parse_md(source))

    def test_formulas_cannot_inject_html(self):
        html = parse_md('$<img src=x onerror=alert(1)>$ [a](u "$q$") <a title="$ z $">t</a>')
        self.assertNotIn("<img", html)

    def test_heading_with_formula_keeps_a_clean_id(self):
        self.assertNotIn("mdmathzz", parse_md("## Sea $x$"))


class CircuitTest(unittest.TestCase):
    def test_block_reaches_the_browser_as_text(self):
        html = parse_md("```circuito\nR 0,0 2,0 R_1 *x*\n```")
        self.assertIn('<div class="circuit">R 0,0 2,0 R_1 *x*', html)

    def test_block_cannot_inject_html(self):
        html = parse_md("```circuito\n</div><img src=x onerror=alert(1)>\n```")
        self.assertNotIn("<img", html)

    def test_example_inside_a_longer_fence_stays_as_code(self):
        html = parse_md("````\n```circuito\nR 0,0 1,0\n```\n````")
        self.assertNotIn('class="circuit"', html)

    def test_mermaid_block_reaches_the_browser_as_text(self):
        html = parse_md("```mermaid\nflowchart LR\n  A --> B_1\n```")
        self.assertIn('<div class="diagram">flowchart LR', html)
        self.assertIn("A --&gt; B_1", html)

    def test_smiles_block_reaches_the_browser_as_text(self):
        html = parse_md("```smiles\nCC(=O)O Ácido acético\n```")
        self.assertIn('<div class="molecule">CC(=O)O Ácido acético', html)


if __name__ == "__main__":
    unittest.main()
