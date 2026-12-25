# My MD Hub
***version 1.0***

Visor y editor de archivos Markdown para escritorio — local, ligero y
100% funcional sin conexión a internet. Construido con Python (Eel) +
HTML/CSS/JS puro, sin frameworks pesados de por medio.

No pretende competir con visores maduros como Obsidian o Typora — nace de
una necesidad concreta: tener un motor propio, simple y extensible, para
trabajar con Markdown técnico (documentación, notas de matemáticas/álgebra,
contexto para herramientas de IA) directamente desde el sistema operativo,
con doble clic en cualquier `.md`.

## Características

- Render de Markdown con estilo tipo GitHub (tablas, listas de tareas, citas, código con resaltado de sintaxis offline).
- Esquemas eléctricos sencillos escritos como texto en un bloque ```` ```circuito ````:
  cada línea es `TIPO x1,y1 x2,y2 etiqueta` (`R`, `C`, `L`, `V`, `I`, `D`, `SW`, `W`) o `GND x,y`.
  Con `metodo nodal` (incluye supernodos), `metodo mallas` (incluye supermallas; los tramos no
  pueden cruzarse) o `metodo lvk` muestra ecuaciones, tensiones, corrientes,
  potencias y efectos; `frecuencia 60 Hz` calcula en AC. Hay un botón para invertir la polaridad.
  Valores: `R1 = 4,7 kΩ`, `10 µF`, `V1 = 12 V ∠ 30°`. Un interruptor está abierto salvo que diga `cerrado`.
- Vista previa en vivo mientras editas.
- Estructuras de moléculas en bloques ```` ```smiles ```` (una notación SMILES por línea, con nombre opcional).
- Diagramas Mermaid (redes, secuencias, flujo) en bloques ```` ```mermaid ````, sin conexión y aislados.
- "Buscar actualizaciones" avisa además de alertas de seguridad de los componentes de terceros.
- Fórmulas LaTeX y notación química (`\ce{}`) dibujadas con KaTeX, sin conexión.
- Editor con barra de formato desplegable: escritura básica, notación algebraica (sub/superíndices, vectores, matrices), y una biblioteca de símbolos matemáticos, lógicos y griegos.
- Linter ligero de formato Markdown, con sugerencias y autocorrección segura de problemas mecánicos (encabezados mal formados, bloques de código sin cerrar, espacios sobrantes).
- Respaldo automático (`.bak`) y restauración con un clic antes de sobrescribir un archivo.
- Tema claro/oscuro/automático según el sistema.
- Se integra al sistema operativo: aparece en "Abrir con" para archivos `.md`.

## Instalación

### Requisitos previos

- Python 3.10+
- Un navegador basado en Chromium instalado (Chrome, Chromium o Edge) para la ventana en modo app; si no lo tienes, la app cae automáticamente al navegador predeterminado.

### Linux (Ubuntu/Debian)
Dentro de la carpeta del proyecto:

```bash
sudo apt install git python3-tk python3-venv chromium-browser
bash packaging/linux/install_linux.sh
```

### Windows
Requiere [Git](https://git-scm.com/download/win) y Python. Dentro de la carpeta del proyecto:

```powershell
packaging\windows\install_windows.bat
```

Para abrir los `.md` con doble clic: clic derecho → **Abrir con** → **Elegir otra
aplicación** → **My MD Hub** → **Siempre** (Windows exige elegirlo a mano).

No hace falta activar ningún `venv`: el instalador crea el suyo en
`%LOCALAPPDATA%\MyMDHub`. Para quitar la instalación (sin tocar la carpeta del
proyecto ni tus documentos): `packaging\windows\uninstall_windows.bat`.

## Actualizaciones

El botón **🔄 Buscar actualizaciones** consulta la rama `main` del repositorio en
GitHub, muestra los cambios pendientes y los instala si aceptas. No hace falta
reinstalar; basta con cerrar y volver a abrir la app. Sin conexión, todo lo demás
funciona igual.

## Uso en modo desarrollo (sin empaquetar)

```bash
pip install -r requirements.txt
python main.py                    # lienzo en blanco
python main.py ruta/al/archivo.md # abre un archivo directamente
```

## ¿Para qué sirve esta herramienta?

- Documentación técnica y notas con notación matemática/algebraica, sin depender de un editor de ecuaciones pesado como el de Word.
- Contexto Markdown para flujos de trabajo con IA (prompts, bases de conocimiento, RAG) que necesitas revisar o editar localmente antes de usarlos.
- Escritura offline: sin cuenta, sin sincronización en la nube, sin conexión requerida.

## Estructura del proyecto

core/ Lógica pura: parseo de Markdown, manejo de archivos, linter.
gui/ Puente Eel (Python) y la interfaz web (HTML/CSS/JS).
packaging/ Scripts de instalación y registro en el sistema operativo.
assets/ Íconos de la aplicación.


## Roadmap / ideas abiertas

Este proyecto se mantiene intencionalmente simple. Algunas direcciones
posibles si quieres extenderlo:

- Renderizado de ecuaciones LaTeX reales vía KaTeX (offline).
- Conectores opcionales hacia herramientas externas (Notion, Slack) mediante variables de entorno (`.env`, ver `.env.example`).
- Exportación a PDF/HTML standalone.

## Licencia

Código propio bajo licencia MIT — ver `LICENSE`.
Este proyecto empaqueta software de terceros; ver `THIRD_PARTY_NOTICES.md`.