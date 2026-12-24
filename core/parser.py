import markdown2
import nh3

from core.mathspans import protect_math

# El HTML de un .md no es de confianza: se filtra con lista blanca antes de
# mostrarlo, porque la interfaz tiene acceso a funciones que leen y escriben
# archivos.
_ID_PREFIX = "md-"

_ALLOWED_ATTRIBUTES = {tag: set(attrs) for tag, attrs in nh3.ALLOWED_ATTRIBUTES.items()}
_ALLOWED_ATTRIBUTES["*"] = {"id", "class", "title", "align"}
_ALLOWED_ATTRIBUTES["input"] = {"checked"}
_ALLOWED_TAGS = set(nh3.ALLOWED_TAGS) | {"input"}
# Cualquier <input> queda como casilla deshabilitada (listas de tareas)
_FORCED_ATTRIBUTES = {"input": {"type": "checkbox", "disabled": ""}}


def _isolate_ids(tag: str, attr: str, value: str) -> str:
    """Evita que un id del documento suplante un elemento de la interfaz."""
    if attr == "id":
        return _ID_PREFIX + value
    if attr == "href" and value.startswith("#"):
        return "#" + _ID_PREFIX + value[1:]
    return value


def sanitize_html(html: str) -> str:
    return nh3.clean(
        html,
        tags=_ALLOWED_TAGS,
        attributes=_ALLOWED_ATTRIBUTES,
        attribute_filter=_isolate_ids,
        set_tag_attribute_values=_FORCED_ATTRIBUTES,
    )

class MDParser:
    def __init__(self):
        self.extras = {
            "fenced-code-blocks": None,
            "tables": None,
            "strike": None,
            "task_list": None,
            "middle-word-em": False,  # mi_variable_larga no se vuelve cursiva
            "header-ids": None,
            "cuddled-lists": None,     # listas pegadas al párrafo anterior sin línea en blanco
            "footnotes": None,         # notas al pie [^1]
            "markdown-in-html": None,  # HTML crudo mezclado con markdown dentro de bloques
        }

    def parse_to_html(self, md_content: str) -> str:
        """Convierte texto Markdown plano en HTML renderizable."""
        if not md_content:
            return ""
        text, restore_math = protect_math(md_content)
        html = markdown2.markdown(text, extras=dict(self.extras))
        # El filtrado va siempre al final, también sobre las fórmulas repuestas
        return sanitize_html(restore_math(html))

default_parser = MDParser()

def parse_md(md_content: str) -> str:
    return default_parser.parse_to_html(md_content)