import markdown2

class MDParser:
    def __init__(self):
        self.extras = [
            "fenced-code-blocks",
            "tables",
            "strike",
            "task_lists",
            "code-friendly",
            "header-ids",
            "cuddled-lists",   # permite listas pegadas al párrafo anterior sin línea en blanco
            "footnotes",       # soporte de notas al pie [^1]
            "markdown-in-html" # permite mezclar HTML crudo con markdown dentro de bloques
        ]

    def parse_to_html(self, md_content: str) -> str:
        """Convierte texto Markdown plano en HTML renderizable."""
        if not md_content:
            return ""
        return markdown2.markdown(md_content, extras=self.extras)

default_parser = MDParser()

def parse_md(md_content: str) -> str:
    return default_parser.parse_to_html(md_content)