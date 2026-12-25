"""
Aparta las fórmulas LaTeX y los bloques de circuito antes de convertir el
Markdown, para que el conversor no altere su contenido.
"""
import re
from html import escape
from typing import Callable, Tuple

_TOKEN = "mdmathzz{}zzhtam"
_TOKEN_RE = re.compile(r"mdmathzz(\d+)zzhtam")
_TAG_OR_TOKEN_RE = re.compile(r"<[^<>]*>|" + _TOKEN_RE.pattern)

_SCAN_RE = re.compile(
    r"""
    # Bloques ```circuito, ```mermaid y ```smiles: se dibujan en el navegador
    ^```(?P<drawing>circuito|mermaid|smiles)[ \t]*\n (?P<body>(?s:.*?)) ^```[ \t]*$
    |
    # Zonas que se dejan tal cual: código, etiquetas HTML y destinos de enlaces
    (?P<skip>
        ^[ \t]*(?P<fence>`{3,}|~{3,}) (?s:.*?) (?:^[ \t]*(?P=fence)[ \t]*$|\Z)
      | (?P<tick>`+) (?:(?!\n[ \t]*\n)(?s:.))+? (?<!`)(?P=tick)(?!`)
      | </?[A-Za-z][^<>\n]*>
      | \]\([^)\n]*\)
    )
    | (?P<dollar>\\\$)
    | (?P<display>
          \$\$ (?:(?!\n[ \t]*\n)(?s:.))+? \$\$
        | ^[ \t]*\\\[ (?:(?!\n[ \t]*\n)(?s:.))+? \\\][ \t]*$
      )
    | (?P<inline>
          \\\( [^\n]+? \\\)
        # Como en Pandoc: sin espacios junto a los $ y sin cifra tras el cierre
        | \$ (?![\s$]) (?:\\.|[^$\\\n])+? (?<![\s\\])\$ (?!\d)
      )
    """,
    re.MULTILINE | re.VERBOSE,
)


def protect_math(text: str) -> Tuple[str, Callable[[str], str]]:
    """Devuelve el texto con marcadores y la función que repone las fórmulas."""
    spans = []

    def stash(match):
        if match.group("drawing"):
            kind = {"circuito": "circuit", "mermaid": "diagram", "smiles": "molecule"}[match.group("drawing")]
            spans.append(f'<div class="{kind}">{escape(match.group("body"))}</div>')
            return "\n" + _TOKEN.format(len(spans) - 1) + "\n"
        if match.group("skip"):
            return match.group(0)
        if match.group("dollar"):
            spans.append("$")
        else:
            kind = "display" if match.group("display") else "inline"
            source = escape(match.group(kind).strip())
            spans.append(f'<span class="math math-{kind}">{source}</span>')
        return _TOKEN.format(len(spans) - 1)

    def lookup(match):
        index = int(match.group(1))
        return spans[index] if index < len(spans) else match.group(0)

    def restore(html: str) -> str:
        def replace(match):
            if match.group(1) is not None:
                return lookup(match)
            # Dentro de una etiqueta (p. ej. el id de un título) no cabe HTML
            return _TOKEN_RE.sub("math", match.group(0))

        return _TAG_OR_TOKEN_RE.sub(replace, html)

    return _SCAN_RE.sub(stash, text), restore
