"""Controla quién puede hablar con el servidor local de la aplicación."""
from urllib.parse import urlsplit

_LOCAL_HOSTS = {"localhost", "127.0.0.1"}
_WEBSOCKET_PATH = "/eel"


def is_allowed_request(path: str, host: str, origin: str) -> bool:
    """
    Solo se atiende a la propia ventana de la aplicación.

    - El Host debe ser local (frena ataques de DNS rebinding).
    - El websocket, que da acceso a las funciones de Python, exige además que
      el Origin sea la misma dirección desde la que se sirve la interfaz.
    """
    if urlsplit(f"//{host}").hostname not in _LOCAL_HOSTS:
        return False
    if path == _WEBSOCKET_PATH:
        return origin == f"http://{host}"
    return not origin or origin == f"http://{host}"
