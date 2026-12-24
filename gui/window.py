import os
import sys
from dataclasses import asdict
from urllib.parse import quote
import bottle
import eel
import tkinter as tk
from tkinter import filedialog

from core.parser import MDParser
from core.file_handler import FileHandler
from core.linter import lint_md, autofix_md
from core.security import is_allowed_request
from core import updater
from core.advisories import check_advisories
from config import DEFAULT_THEME

parser = MDParser()
file_handler = FileHandler()


def resource_path(relative_path: str) -> str:
    """Resuelve rutas tanto en desarrollo como empaquetado con PyInstaller."""
    base_path = getattr(sys, "_MEIPASS", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    return os.path.join(base_path, relative_path)


def _build_response(success, content_or_error, file_path):
    if not success:
        return {"success": False, "error": content_or_error, "path": file_path}
    html_content = parser.parse_to_html(content_or_error)
    return {
        "success": True,
        "raw_markdown": content_or_error,
        "html_content": html_content,
        "file_name": os.path.basename(file_path),
        "path": file_path,
    }


@eel.expose
def load_markdown_file(file_path: str) -> dict:
    success, result = file_handler.read_file(file_path)
    return _build_response(success, result, file_path)


@eel.expose
def render_markdown_live(raw_markdown: str) -> str:
    return parser.parse_to_html(raw_markdown)


@eel.expose
def save_markdown_file(file_path: str, content: str) -> dict:
    success, message = file_handler.save_file(file_path, content)
    if not success:
        return {"success": False, "error": message}
    return _build_response(True, content, file_path)


@eel.expose
def restore_backup_file(file_path: str) -> dict:
    success, result = file_handler.restore_backup(file_path)
    return _build_response(success, result, file_path)


@eel.expose
def get_theme() -> str:
    return DEFAULT_THEME


@eel.expose
def lint_markdown(content: str) -> list:
    return [asdict(issue) for issue in lint_md(content)]


@eel.expose
def autofix_markdown(content: str) -> dict:
    fixed_content, fixes_applied = autofix_md(content)
    return {
        "content": fixed_content,
        "fixes_applied": fixes_applied,
        "html_content": parser.parse_to_html(fixed_content),
    }


@eel.expose
def check_for_updates() -> dict:
    try:
        return {"success": True, **updater.check_updates(), "advisories": check_advisories()}
    except updater.UpdateError as e:
        return {"success": False, "error": str(e)}


@eel.expose
def install_updates() -> dict:
    try:
        return {"success": True, **updater.apply_update()}
    except updater.UpdateError as e:
        return {"success": False, "error": str(e)}


@eel.expose
def select_file_dialog() -> dict:
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    file_path = filedialog.askopenfilename(
        title="Seleccionar archivo Markdown",
        filetypes=[("Archivos Markdown", "*.md *.markdown *.txt"), ("Todos los archivos", "*.*")],
    )
    root.destroy()
    if file_path:
        return load_markdown_file(file_path)
    return {"success": False, "canceled": True}


@eel.expose
def select_save_path(default_name: str = "Nuevo Documento.md") -> dict:
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    file_path = filedialog.asksaveasfilename(
        title="Guardar archivo Markdown",
        defaultextension=".md",
        initialfile=default_name,
        filetypes=[("Archivos Markdown", "*.md *.markdown *.txt"), ("Todos los archivos", "*.*")],
    )
    root.destroy()
    if file_path:
        return {"success": True, "path": file_path}
    return {"success": False, "canceled": True}


def _reject_foreign_requests():
    request = bottle.request
    if not is_allowed_request(request.path, request.get_header("Host", ""), request.get_header("Origin", "")):
        bottle.abort(403, "Origen no permitido.")


bottle.default_app().add_hook("before_request", _reject_foreign_requests)


def launch_gui(file_path_to_open: str = None):
    web_dir = resource_path("gui/web")
    # Python no llama a funciones de JavaScript: se omite el análisis de los .js,
    # que con las librerías incluidas retrasaba el arranque unos 2 segundos
    eel.init(web_dir, allowed_extensions=[])

    start_page = "index.html"
    if file_path_to_open:
        start_page = f"index.html?file={quote(file_path_to_open)}"

    try:
        # Modo "app": ventana sin barra de navegador (Chrome/Chromium/Edge).
        eel.start(start_page, size=(1024, 728), port=0)
    except (OSError, EnvironmentError):
        print(
            "[AVISO] No se encontró Chrome/Chromium/Edge para el modo app.\n"
            "        Abriendo en el navegador predeterminado del sistema.\n"
            "        Sugerencia (Ubuntu): sudo apt install chromium-browser\n"
            "        para obtener la experiencia de ventana nativa."
        )
        eel.start(start_page, size=(1024, 728), port=0, mode="default")