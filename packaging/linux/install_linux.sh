#!/bin/bash
set -e
INSTALL_DIR="/opt/localmdhub"

sudo mkdir -p "$INSTALL_DIR"
sudo cp -r dist/LocalMDHub/* "$INSTALL_DIR"
sudo cp assets/icon.png "$INSTALL_DIR/icon.png"

cp localmdhub.desktop ~/.local/share/applications/
xdg-mime default localmdhub.desktop text/markdown

echo "Instalado. 'Local MD Hub' debería aparecer en 'Abrir con' para archivos .md"