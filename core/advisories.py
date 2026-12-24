"""
Avisa si GitHub publica alertas de seguridad para los componentes de terceros
que usa la app. Solo envía nombres y versiones de paquetes públicos, y solo
cuando el usuario pulsa "Buscar actualizaciones". Nunca instala nada.
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

_ROOT = Path(__file__).resolve().parent.parent
_VENDOR_MANIFEST = _ROOT / "gui" / "web" / "vendor" / "manifest.json"
_API = "https://api.github.com/advisories"


def components() -> dict:
    """Devuelve {ecosistema: ["paquete@versión", ...]}."""
    vendored = json.loads(_VENDOR_MANIFEST.read_text(encoding="utf-8"))
    pins = (_ROOT / "requirements.txt").read_text(encoding="utf-8").split()
    return {
        "npm": [f"{name}@{info['version']}" for name, info in vendored.items()],
        "pip": [pin.replace("==", "@") for pin in pins if "==" in pin],
    }


def _fetch(url: str) -> list:
    request = urllib.request.Request(url, headers={"User-Agent": "MyMDHub"})
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.load(response)


def check_advisories(fetch=_fetch):
    """Lista de avisos vigentes, o None si no se pudo consultar."""
    found = []
    try:
        for ecosystem, packages in components().items():
            query = urllib.parse.urlencode({"ecosystem": ecosystem, "affects": ",".join(packages), "per_page": 100})
            for item in fetch(f"{_API}?{query}"):
                if item.get("withdrawn_at"):
                    continue
                names = sorted({v["package"]["name"] for v in item.get("vulnerabilities", [])})
                found.append(f"{', '.join(names)} ({item['severity']}): {item['summary']} [{item['ghsa_id']}]")
    except (OSError, ValueError, KeyError):
        return None
    return found
