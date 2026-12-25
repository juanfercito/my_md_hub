import os
import sys
from pathlib import Path
from config import APP_NAME
from gui.window import launch_gui


def get_initial_file_path() -> str:
    """
    Lee la ruta del archivo desde los argumentos de la terminal
    y la resuelve a una ruta absoluta válida del sistema.
    """
    arguments = sys.argv

    if len(arguments) > 1:
        raw_path = arguments[1]
        path_object = Path(raw_path).expanduser()

        if not path_object.is_absolute():
            path_object = Path.home() / raw_path

        resolved_path = path_object.resolve()

        if resolved_path.exists() and resolved_path.is_file():
            return str(resolved_path)
        else:
            print(f"[ADVERTENCIA] No se encontró el archivo en: {resolved_path}")

    return ""


if __name__ == "__main__":
    # Con pythonw (Windows) no hay consola y escribir en ella fallaría
    if sys.stdout is None:
        sys.stdout = open(os.devnull, "w", encoding="utf-8")
    if sys.stderr is None:
        sys.stderr = open(os.devnull, "w", encoding="utf-8")

    target_file = get_initial_file_path()

    print("--------------------------------------------------")
    print(f"Iniciando {APP_NAME}...")
    if target_file:
        print(f"Cargando archivo: {target_file}")
    else:
        print("Iniciando lienzo en blanco...")
    print("--------------------------------------------------")

    launch_gui(target_file if target_file else None)