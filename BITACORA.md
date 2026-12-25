# Bitácora de cambios

Registro para auditoría. Las entradas nuevas van al final; las anteriores no se
editan. El historial previo a esta bitácora está en `git log`.

Formato: fecha — autor — commit (asunto) — detalle — pruebas.

---

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `docs: agregar políticas de desarrollo, manifiesto y bitácora`
- **Detalle:** se crean `POLITICAS_DE_DESARROLLO.md`, `AGENTS.md`, `CLAUDE.md`
  y `BITACORA.md`. No se modifica código.
- **Pruebas:** no aplica (solo documentación).

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `fix: filtrar el HTML renderizado y cargar el tema oscuro del código`
- **Detalle:** `core/parser.py` filtra el HTML con `nh3` (lista blanca) y antepone
  `md-` a los `id` del documento. `index.html` apunta a `github_dark.min.css`.
  Dependencia nueva: `nh3`. Se añade `tests/test_parser.py`.
- **Efecto conocido:** las imágenes incrustadas como `data:` dejan de mostrarse.
- **Pruebas:** 4 pruebas unitarias y servidor local en Linux (Python 3.14, entorno
  temporal). No probado en Windows, ni empaquetado, ni visualmente en la interfaz.

## 2026-12-23 — Claude (agente IA), autorizado por el administrador

- **Commit:** `fix: rechazar conexiones ajenas al servidor local y usar un puerto libre`
- **Detalle:** `core/security.py` valida Host y Origin antes de atender cada
  petición; antes, cualquier web podía llamar a las funciones de Python. El puerto
  fijo 8080 se sustituye por uno libre para poder abrir varios archivos a la vez.
- **Pruebas:** `tests/test_security.py` y servidor real en Linux (la conexión
  propia responde; las ajenas se cierran sin ejecutar nada). No probado en Windows.

## 2026-12-23 — Claude (agente IA), autorizado por el administrador

- **Commit:** `feat: actualizador integrado e instalación desde el repositorio`
- **Detalle:** botón "Buscar actualizaciones" (`core/updater.py`): trae `origin/main`
  solo en avance directo, sin sobrescribir cambios locales, e instala antes las
  dependencias nuevas. Los instaladores dejan de usar PyInstaller: clonan el
  repositorio en la carpeta del usuario y crean su `venv`.
- **Pruebas:** `tests/test_updater.py` con repositorios temporales en Linux.
  El instalador de Windows no se ha ejecutado.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `fix: que el escritorio recargue el lanzador al reinstalar en Linux`
- **Detalle:** tras reinstalar, GNOME siguió usando la ruta antigua
  `/opt/mymdhub`. El instalador ahora reemplaza el lanzador con `mv`.
- **Pruebas:** sintaxis del script en Linux. Pendiente que el administrador
  confirme que el icono abre la app.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `fix: mostrar cursiva con guion bajo y listas de tareas`
- **Detalle:** se quita `code-friendly` y se usa el extra `task_list`. El filtro admite `input` solo como casilla deshabilitada.
- **Pruebas:** pruebas unitarias en Linux. Sin revisión visual ni prueba en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `fix: conservar intactas las fórmulas LaTeX`
- **Detalle:** `core/mathspans.py` aparta las fórmulas antes de convertir el Markdown. Se muestran como código fuente hasta integrar KaTeX.
- **Pruebas:** pruebas unitarias en Linux, incluida la de inyección de HTML. Sin revisión visual ni prueba en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: dibujar fórmulas y notación química con KaTeX`
- **Detalle:** KaTeX 0.19.1 (release oficial, huella SHA-256 verificada) y mhchem en `gui/web/vendor/katex/`, sin conexión. Licencias y avisos incluidos.
- **Pruebas:** captura en Chrome sin interfaz, en Linux, con fórmulas, química y tablas. No probado en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: ampliar el menú de escritura para redacciones académicas`
- **Detalle:** subrayado (Ctrl+U), resaltado, H4, lista de tareas; pestañas de fórmulas, química, circuitos y redes; símbolos de electricidad, química y redes.
- **Pruebas:** 36 fórmulas de las plantillas dibujadas sin errores y captura del menú en Linux. Botones no pulsados a mano. No probado en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: vista previa en vivo al editar`
- **Detalle:** editor y resultado lado a lado, con botón para ocultarla. Los enlaces de la vista previa no navegan, para no perder lo escrito.
- **Pruebas:** captura en Linux con Chrome sin interfaz. Escritura en tiempo real y desplazamiento no probados a mano. No probado en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: dibujar esquemas eléctricos desde bloques circuito`
- **Detalle:** `gui/web/circuit.js` convierte un bloque de texto en SVG (sin simulación ni dependencias nuevas). Plantilla en la pestaña Circuitos.
- **Pruebas:** unitarias (Python y Node) y captura en Linux. No probado en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: diagramas Mermaid en un marco aislado`
- **Detalle:** Mermaid 11.17.2 (huella verificada con jsDelivr) en un iframe sin acceso a la app ni a la red; el SVG se muestra como imagen. Se omite el análisis de `.js` de Eel, que retrasaba el arranque unos 2 s.
- **Pruebas:** captura en Linux y sondeo del aislamiento (lectura de la app, eel, red, websocket, ventanas y navegación bloqueados). No probado en Windows.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: avisar de alertas de seguridad y verificar librerías incluidas`
- **Detalle:** "Buscar actualizaciones" consulta los avisos de GitHub (envía solo nombres y versiones). No actualiza nada automáticamente. `vendor/manifest.json` fija versiones y huellas.
- **Pruebas:** unitarias y una consulta real desde Linux. El aviso en pantalla no se probó.

## 2026-12-23 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: calcular circuitos y mostrar el método empleado`
- **Detalle:** `gui/web/circuit-solve.js` (análisis nodal modificado, DC y AC con fasores, diodo ideal), ecuaciones LCK con supernodos o LVK por lazos, tabla de efectos y botón de inversión de polaridad. Pendiente: mallas y supermallas.
- **Pruebas:** unitarias contra resultados calculados a mano y capturas en Linux, con el botón de polaridad accionado. No probado en Windows.

## 2026-12-24 — Claude (agente IA), a petición del administrador

- **Commit:** `fix: registrar en Windows un ejecutable propio y añadir desinstalador`
- **Detalle:** El administrador informó que la app no aparecía en "Abrir con". Causa probable: se registraba `pythonw.exe`. El instalador compila `MyMDHub.exe` como lanzador. También se corrige la apertura de archivos con `%` o símbolos en el nombre.
- **Pruebas:** revisión del script; NO ejecutado en Windows (pendiente del administrador).

## 2026-12-24 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: análisis de mallas y supermallas`
- **Detalle:** `gui/web/circuit-mesh.js` obtiene las mallas del dibujo, plantea LVK (con supermallas) y contrasta con el nodal. Las ecuaciones nodales muestran además los valores.
- **Pruebas:** unitarias contra resultados a mano, plantillas del menú y captura en Linux. No probado en Windows.

## 2026-12-24 — Claude (agente IA), a petición del administrador

- **Commit:** `build: actualizar setuptools a 84.1.0`
- **Detalle:** corrige el aviso GHSA-xmj3-9gf7-h52w.
- **Pruebas:** instalación limpia de `requirements.txt` y pruebas en Linux; la consulta de avisos ya no devuelve ninguno. No probado en Windows.

## 2026-12-24 — Claude (agente IA), a petición del administrador

- **Commit:** `feat: dibujar estructuras de moléculas desde notación SMILES`
- **Detalle:** SmilesDrawer 2.4.2 (huella verificada con jsDelivr) en un iframe aislado, con la misma configuración que Mermaid. Bloques ```smiles y plantilla en Química.
- **Pruebas:** unitarias y captura en Linux, incluida una notación errónea. El sondeo de aislamiento no se repitió para este marco. No probado en Windows.
