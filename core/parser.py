import markdown2
import nh3

# El HTML de un .md no es de confianza: se filtra con lista blanca antes de
# mostrarlo, porque la interfaz tiene acceso a funciones que leen y escriben
# archivos.
_ID_PREFIX = "md-"

_ALLOWED_ATTRIBUTES = {tag: set(attrs) for tag, attrs in nh3.ALLOWED_ATTRIBUTES.items()}
_ALLOWED_ATTRIBUTES["*"] = {"id", "class", "title", "align"}


def _isolate_ids(tag: str, attr: str, value: str) -> str:
    """Evita que un id del documento suplante un elemento de la interfaz."""
    if attr == "id":
        return _ID_PREFIX + value
    if attr == "href" and value.startswith("#"):
        return "#" + _ID_PREFIX + value[1:]
    return value


def sanitize_html(html: str) -> str:
    return nh3.clean(html, attributes=_ALLOWED_ATTRIBUTES, attribute_filter=_isolate_ids)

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
        return sanitize_html(markdown2.markdown(md_content, extras=self.extras))

default_parser = MDParser()

def parse_md(md_content: str) -> str:
    return default_parser.parse_to_html(md_content)