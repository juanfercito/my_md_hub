import os
import shutil
from typing import Tuple

class FileHandler:
    @staticmethod
    def read_file(file_path: str) -> Tuple[bool, str]:
        if not file_path or not os.path.exists(file_path):
            return False, f"El archivo no existe en la ruta: {file_path}"
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            return True, content
        except Exception as e:
            return False, f"Error al leer el archivo: {str(e)}"

    @staticmethod
    def save_file(file_path: str, content: str) -> Tuple[bool, str]:
        if not file_path:
            return False, "La ruta del archivo no es válida."
        try:
            os.makedirs(os.path.dirname(os.path.abspath(file_path)), exist_ok=True)

            # Backup del contenido previo antes de sobrescribir
            if os.path.exists(file_path):
                shutil.copyfile(file_path, file_path + ".bak")

            with open(file_path, "w", encoding="utf-8") as f:
                f.write(content)
            return True, "Archivo guardado exitosamente."
        except Exception as e:
            return False, f"Error al guardar el archivo: {str(e)}"

    @staticmethod
    def restore_backup(file_path: str) -> Tuple[bool, str]:
        backup_path = file_path + ".bak"
        if not os.path.exists(backup_path):
            return False, "No existe un respaldo para este archivo."
        try:
            with open(backup_path, "r", encoding="utf-8") as f:
                content = f.read()
            shutil.copyfile(backup_path, file_path)
            return True, content
        except Exception as e:
            return False, f"Error al restaurar el respaldo: {str(e)}"

    @staticmethod
    def is_valid_markdown_file(file_path: str) -> bool:
        if not file_path:
            return False
        ext = os.path.splitext(file_path)[1].lower()
        return ext in [".md", ".markdown", ".mdown", ".mkd", ".txt"]