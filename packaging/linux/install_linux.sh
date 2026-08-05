#!/bin/bash
set -e
INSTALL_DIR="/opt/mymdhub"

if [ ! -d "dist/MyMDHub" ]; then
    echo "[ERROR] No se encontró dist/MyMDHub — corre pyinstaller primero."
    exit 1
fi

sudo mkdir -p "$INSTALL_DIR"
sudo cp -r dist/MyMDHub/* "$INSTALL_DIR"
sudo cp assets/icon.png "$INSTALL_DIR/icon.png"
sudo chmod +x "$INSTALL_DIR/MyMDHub"

mkdir -p ~/.local/share/applications
cp packaging/linux/mymdhub.desktop ~/.local/share/applications/
chmod +x ~/.local/share/applications/mymdhub.desktop

mkdir -p ~/.local/share/mime/packages
cp packaging/linux/text-markdown.xml ~/.local/share/mime/packages/
update-mime-database ~/.local/share/mime > /dev/null 2>&1 || true

update-desktop-database ~/.local/share/applications > /dev/null 2>&1 || true
xdg-mime default mymdhub.desktop text/markdown

if [ -d ~/Desktop ]; then
    cp ~/.local/share/applications/mymdhub.desktop ~/Desktop/
    chmod +x ~/Desktop/mymdhub.desktop
fi

echo ""
echo "Instalado correctamente."
echo "Verifica con:"
echo "  xdg-mime query filetype <archivo_real>.md"
echo "  xdg-mime query default text/markdown"