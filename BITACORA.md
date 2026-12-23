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
