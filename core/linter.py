import re
from dataclasses import dataclass
from typing import List, Tuple


@dataclass
class LintIssue:
    line: int
    severity: str      # "info" | "warning"
    message: str
    autofixable: bool = False


class MDLinter:
    """
    Analizador ligero de formato Markdown, basado en heurísticas simples
    (sin dependencias externas). No reemplaza a un linter completo:
    su objetivo es detectar problemas mecánicos comunes y, en casos
    ambiguos (como un posible encabezado perdido), sugerir sin decidir
    por el usuario.
    """

    HEADER_RE = re.compile(r'^(#{1,6})(\S)')
    FENCE_RE = re.compile(r'^\s*(```|~~~)')
    LIST_ITEM_RE = re.compile(r'^\s*([-*+]|\d+[.)])\s+')
    TRAILING_WS_RE = re.compile(r'[ \t]+$')

    def lint(self, content: str) -> List[LintIssue]:
        if not content:
            return []

        issues: List[LintIssue] = []
        lines = content.split("\n")
        in_fence = False
        fence_open_line = None

        for i, line in enumerate(lines, start=1):
            if self.FENCE_RE.match(line):
                in_fence = not in_fence
                fence_open_line = i if in_fence else None
                continue

            if in_fence:
                continue  # no analizamos contenido dentro de bloques de código

            m = self.HEADER_RE.match(line)
            if m:
                issues.append(LintIssue(
                    line=i, severity="warning",
                    message=f"Encabezado '{line.strip()}' no tiene espacio después de los símbolos #.",
                    autofixable=True
                ))

            if self.TRAILING_WS_RE.search(line):
                issues.append(LintIssue(
                    line=i, severity="info",
                    message="Espacios en blanco sobrantes al final de la línea.",
                    autofixable=True
                ))

            if line.startswith("\t"):
                issues.append(LintIssue(
                    line=i, severity="info",
                    message="Indentación con tabulaciones; se recomienda usar espacios.",
                    autofixable=True
                ))

            # Heurística conservadora: posible encabezado perdido
            stripped = line.strip()
            if (
                stripped
                and not stripped.startswith("#")
                and not self.LIST_ITEM_RE.match(line)
                and len(stripped) <= 70
                and not stripped.endswith((".", ":", ",", ";"))
                and stripped[0:1].isupper()
                and i < len(lines)
                and lines[i].strip() != ""
            ):
                issues.append(LintIssue(
                    line=i, severity="info",
                    message=f"'{stripped[:50]}' podría ser un encabezado sin formato (agregar ## manualmente).",
                    autofixable=False
                ))

        if in_fence:
            issues.append(LintIssue(
                line=fence_open_line, severity="warning",
                message="Bloque de código sin cerrar (``` abierto sin su par de cierre).",
                autofixable=True
            ))

        blank_run = 0
        for i, line in enumerate(lines, start=1):
            if line.strip() == "":
                blank_run += 1
                if blank_run == 3:
                    issues.append(LintIssue(
                        line=i, severity="info",
                        message="Más de 2 líneas en blanco consecutivas.",
                        autofixable=True
                    ))
            else:
                blank_run = 0

        return issues

    def autofix(self, content: str) -> Tuple[str, int]:
        """
        Aplica SOLO correcciones mecánicas y reversibles:
        espacio tras #, espacios sobrantes, tabs, líneas en blanco
        de más, y cierre de bloques de código huérfanos.
        Nunca inserta ni adivina encabezados: eso queda como
        sugerencia manual para el usuario.
        """
        if not content:
            return content, 0

        lines = content.split("\n")
        fixed_lines = []
        fixes = 0
        in_fence = False

        for line in lines:
            if self.FENCE_RE.match(line):
                in_fence = not in_fence
                fixed_lines.append(line)
                continue

            if in_fence:
                fixed_lines.append(line)
                continue

            new_line = line

            m = self.HEADER_RE.match(new_line)
            if m:
                new_line = f"{m.group(1)} {m.group(2)}{new_line[len(m.group(0)):]}"
                fixes += 1

            if self.TRAILING_WS_RE.search(new_line):
                new_line = self.TRAILING_WS_RE.sub("", new_line)
                fixes += 1

            if new_line.startswith("\t"):
                tab_count = len(new_line) - len(new_line.lstrip("\t"))
                new_line = ("    " * tab_count) + new_line.lstrip("\t")
                fixes += 1

            fixed_lines.append(new_line)

        if in_fence:
            fixed_lines.append("```")
            fixes += 1

        collapsed = []
        blank_run = 0
        for line in fixed_lines:
            if line.strip() == "":
                blank_run += 1
                if blank_run > 2:
                    fixes += 1
                    continue
            else:
                blank_run = 0
            collapsed.append(line)

        return "\n".join(collapsed), fixes


default_linter = MDLinter()

def lint_md(content: str):
    return default_linter.lint(content)

def autofix_md(content: str):
    return default_linter.autofix(content)