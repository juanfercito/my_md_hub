# Avisos de terceros

Este proyecto incluye software de terceros, empaquetado de forma local para
mantener la aplicación 100% funcional sin conexión a internet.

## highlight.js

- **Uso**: resaltado de sintaxis en bloques de código dentro del visor.
- **Ubicación**: `gui/web/vendor/highlight/`
- **Licencia**: BSD-3-Clause
- **Texto completo**: ver `gui/web/vendor/highlight/LICENSE`
- **Proyecto original**: https://github.com/highlightjs/highlight.js

## KaTeX (incluye la extensión mhchem)

- **Uso**: dibujo de fórmulas matemáticas y químicas dentro del visor.
- **Ubicación**: `gui/web/vendor/katex/` (versión 0.19.1)
- **Licencia**: MIT (`vendor/katex/LICENSE`). La extensión mhchem deriva de código
  de The MathJax Consortium y Martin Hensel bajo Apache 2.0
  (`vendor/katex/contrib/LICENSE-mhchem`)
- **Proyecto original**: https://github.com/KaTeX/KaTeX

## SmilesDrawer

- **Uso**: estructuras de moléculas, dentro de un marco aislado.
- **Ubicación**: `gui/web/vendor/smiles/` (versión 2.4.2)
- **Licencia**: MIT (`vendor/smiles/LICENSE.md`); incluye chroma-js (BSD-3-Clause
  y Apache 2.0)
- **Proyecto original**: https://github.com/reymond-group/smilesDrawer

## Mermaid

- **Uso**: diagramas de redes, secuencias y flujo, dentro de un marco aislado.
- **Ubicación**: `gui/web/vendor/mermaid/` (versión 11.17.2)
- **Licencia**: MIT (`vendor/mermaid/LICENSE`)
- **Proyecto original**: https://github.com/mermaid-js/mermaid

## markdown2 (Python)

- **Uso**: conversión de Markdown a HTML (`core/parser.py`).
- **Licencia**: MIT
- **Proyecto original**: https://github.com/trentm/python-markdown2

## nh3 (Python)

- **Uso**: filtrado del HTML renderizado (`core/parser.py`).
- **Licencia**: MIT
- **Proyecto original**: https://github.com/messense/nh3

## Eel (Python)

- **Uso**: puente entre la interfaz web y la lógica Python (`gui/window.py`).
- **Licencia**: Apache 2.0 / MIT (dual, según versión)
- **Proyecto original**: https://github.com/python-eel/Eel