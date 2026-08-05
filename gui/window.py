import os
from urllib.parse import quote
import eel
import tkinter as tk
from tkinter import filedialog
from dataclasses import asdict
from core.linter import lint_md, autofix_md

from core.parser import MDParser
from core.file_handler import FileHandler
from config import DEFAULT_THEME

parser = MDParser()
file_handler = FileHandler()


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
def select_file_dialog() -> dict:
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)

    file_path = filedialog.askopenfilename(
        title="Seleccionar archivo Markdown",
        filetypes=[
            ("Archivos Markdown", "*.md *.markdown *.txt"),
            ("Todos los archivos", "*.*"),
        ],
    )
    root.destroy()

    if file_path:
        return load_markdown_file(file_path)
    return {"success": False, "canceled": True}

# Bloque de funciones expuestas a la interfaz web para seleccionar rutas de archivo
@eel.expose
def select_save_path(default_name: str = "Nuevo Documento.md") -> dict:
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)

    file_path = filedialog.asksaveasfilename(
        title="Guardar archivo Markdown",
        defaultextension=".md",
        initialfile=default_name,
        filetypes=[
            ("Archivos Markdown", "*.md *.markdown *.txt"),
            ("Todos los archivos", "*.*"),
        ],
    )
    root.destroy()

    if file_path:
        return {"success": True, "path": file_path}
    return {"success": False, "canceled": True}

# Bloque de funciones expuestas a la interfaz web para el linter y autofix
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

# Función para iniciar la interfaz gráfica con Eel
def launch_gui(file_path_to_open: str = None):
    web_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
    eel.init(web_dir)

    start_page = "index.html"
    if file_path_to_open:
        start_page = f"index.html?file={quote(file_path_to_open)}"

    eel.start(start_page, size=(1024, 728), port=8080)