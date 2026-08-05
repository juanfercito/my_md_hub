#!/bin/bash
set -e
INSTALL_DIR="/opt/mymdhub"

sudo mkdir -p "$INSTALL_DIR"
sudo cp -r dist/MyMDHub/* "$INSTALL_DIR"
sudo cp assets/icon.png "$INSTALL_DIR/icon.png"

cp packaging/linux/mymdhub.desktop ~/.local/share/applications/
xdg-mime default mymdhub.desktop text/markdown

echo "Instalado. 'My MD Hub' debería aparecer en 'Abrir con' para archivos .md"