# Manifiesto para agentes y equipos de desarrollo

## Principios

1. **El administrador decide lo que sale de esta máquina.** Solo él autoriza
   commits remotos a GitHub y acepta cambios de issues y PRs.
2. **Lo local se trabaja con libertad.** Cada mejora o ajuste termina en un
   commit local.
3. **Todo deja rastro.** Lo que no está en git y en la bitácora no se puede auditar.
4. **Se informa la verdad.** Lo probado se distingue de lo supuesto; los fallos
   se reportan.
5. **Lo sensible no se toca.**

El detalle está en [`POLITICAS_DE_DESARROLLO.md`](POLITICAS_DE_DESARROLLO.md),
de lectura obligatoria antes del primer cambio.

## Lista rápida

| Acción | ¿Permitida sin preguntar? |
|---|---|
| Leer código y documentación no ignorados por git | Sí |
| Editar, probar y hacer commits locales | Sí |
| `git push`, merge de PR, cerrar issues, releases | **No**, solo con autorización del administrador |
| Leer o confirmar `.env` y secretos | **No** |

## Antes de cerrar una tarea

- [ ] Probado (y anotado en qué sistema operativo).
- [ ] Entrada añadida en `BITACORA.md`.
- [ ] Commit local hecho.
- [ ] Sin `push`.

## Mapa del proyecto

| Ruta | Contenido |
|---|---|
| `main.py` | Arranque; recibe la ruta del archivo a abrir |
| `config.py` | Constantes y variables de entorno |
| `core/` | Lógica pura: `parser.py`, `file_handler.py`, `linter.py`, `security.py`, `updater.py` |
| `gui/window.py` | Puente Eel entre Python y la interfaz; diálogos de archivo |
| `gui/web/` | Interfaz: `index.html`, `main.js`, `editor-menu.js`, `circuit.js`, `circuit-solve.js`, `circuit-mesh.js`, `diagrams.js`, `sandbox/`, `styles.css` |
| `packaging/` | Instaladores para Linux y Windows |
| `MyMDHub.spec` | Configuración de PyInstaller |

Ejecución en desarrollo: `python main.py [archivo.md]` dentro del `venv`.
Pruebas: `python -m unittest discover -s tests -t .`
