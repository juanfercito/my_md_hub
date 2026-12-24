#!/bin/bash
# Instala My MD Hub como copia del repositorio, para poder actualizarlo desde la app.
set -euo pipefail

SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
INSTALL_DIR="$HOME/.local/share/mymdhub"
APP_DIR="$INSTALL_DIR/app"
VENV_DIR="$INSTALL_DIR/venv"

command -v git > /dev/null || { echo "[ERROR] Falta git: sudo apt install git"; exit 1; }
python3 -c "import tkinter, venv, ensurepip" 2> /dev/null || {
    echo "[ERROR] Faltan paquetes: sudo apt install python3-tk python3-venv"; exit 1; }

mkdir -p "$INSTALL_DIR"
if [ -d "$APP_DIR/.git" ]; then
    git -C "$APP_DIR" pull --ff-only "$SOURCE_DIR" main
else
    git clone --branch main "$SOURCE_DIR" "$APP_DIR"
    # Las actualizaciones vienen de GitHub, no de la carpeta de desarrollo
    git -C "$APP_DIR" remote set-url origin "$(git -C "$SOURCE_DIR" remote get-url origin)"
fi

python3 -m venv --clear "$VENV_DIR"
"$VENV_DIR/bin/pip" install -r "$APP_DIR/requirements.txt"

mkdir -p ~/.local/share/applications
# Se sustituye el archivo completo (mv) para que el escritorio note el cambio
LAUNCHER=~/.local/share/applications/mymdhub.desktop
sed -e "s|@VENV@|$VENV_DIR|g" -e "s|@APP@|$APP_DIR|g" \
    "$APP_DIR/packaging/linux/mymdhub.desktop" > "$LAUNCHER.tmp"
chmod +x "$LAUNCHER.tmp"
mv "$LAUNCHER.tmp" "$LAUNCHER"

mkdir -p ~/.local/share/mime/packages
cp "$APP_DIR/packaging/linux/text-markdown.xml" ~/.local/share/mime/packages/
update-mime-database ~/.local/share/mime > /dev/null 2>&1 || true
update-desktop-database ~/.local/share/applications > /dev/null 2>&1 || true
xdg-mime default mymdhub.desktop text/markdown

if [ -d ~/Desktop ]; then
    cp ~/.local/share/applications/mymdhub.desktop ~/Desktop/
    chmod +x ~/Desktop/mymdhub.desktop
fi

echo ""
echo "Instalado correctamente en $INSTALL_DIR"
if [ -d /opt/mymdhub ]; then
    echo "La versión anterior sigue en /opt/mymdhub y ya no se usa."
    echo "Puedes borrarla con: sudo rm -rf /opt/mymdhub"
fi
