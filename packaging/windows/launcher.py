"""
Lanzador de Windows (se compila a MyMDHub.exe al instalar).

Windows necesita un ejecutable propio para ofrecer la app en "Abrir con"; este
solo arranca el código instalado, así que las actualizaciones no lo tocan.
"""
import ctypes
import os
import subprocess
import sys

base = os.path.dirname(os.path.abspath(sys.executable))
# PyInstaller cambia la búsqueda de DLL; se restaura para el proceso hijo
ctypes.windll.kernel32.SetDllDirectoryW(None)
subprocess.Popen([
    os.path.join(base, "venv", "Scripts", "pythonw.exe"),
    os.path.join(base, "app", "main.py"),
    *sys.argv[1:],
])
