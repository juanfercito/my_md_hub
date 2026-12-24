let currentFilePath = null;
let originalContent = "";

function setUIState(mode) {
  const ids = [
    "btn-open", "btn-new", "btn-edit", "btn-save", "btn-restore", "btn-cancel",
    "btn-lint", "btn-autofix", "btn-preview", "btn-update", "view-mode", "editor-mode", "editor-toolbar",
    "lint-panel", "file-status-badge"
  ];

  const el = {};
  for (const id of ids) {
    el[id] = document.getElementById(id);
    if (!el[id]) {
      console.warn(`[setUIState] No se encontró el elemento #${id} en el HTML.`);
    }
  }

  // Helper: aplica una clase solo si el elemento existe
  const toggle = (id, action, className = "hidden") => {
    if (el[id]) el[id].classList[action](className);
  };

  if (mode === "READ") {
    toggle("view-mode", "remove");
    toggle("editor-mode", "add");
    toggle("editor-toolbar", "add");
    toggle("lint-panel", "add");

    toggle("btn-open", "remove");
    toggle("btn-new", "remove");
    toggle("btn-edit", "remove");
    toggle("btn-update", "remove");

    toggle("btn-save", "add");
    toggle("btn-restore", "add");
    toggle("btn-cancel", "add");
    toggle("btn-lint", "add");
    toggle("btn-autofix", "add");
    toggle("btn-preview", "add");

    if (el["file-status-badge"]) {
      el["file-status-badge"].textContent = "Lectura";
      el["file-status-badge"].className = "badge badge-read";
    }
  } else if (mode === "EDIT") {
    toggle("view-mode", "add");
    toggle("editor-mode", "remove");
    toggle("editor-toolbar", "remove");

    toggle("btn-open", "add");
    toggle("btn-new", "add");
    toggle("btn-edit", "add");
    toggle("btn-update", "add");

    toggle("btn-save", "remove");
    toggle("btn-restore", "remove");
    toggle("btn-cancel", "remove");
    toggle("btn-lint", "remove");
    toggle("btn-autofix", "remove");
    toggle("btn-preview", "remove");

    if (el["file-status-badge"]) {
      el["file-status-badge"].textContent = "Edición";
      el["file-status-badge"].className = "badge badge-edit";
    }
  }

  refreshPreviewLayout(mode === "EDIT");
}

// Obtiene el elemento del editor de texto
function getEditor() {
  return document.getElementById("editor-mode");
}

// Envuelve la selección con prefijo/sufijo (negrita, cursiva, tachado, código en línea)
function wrapSelection(prefix, suffix) {
  const editor = getEditor();
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.slice(start, end) || "texto";

  editor.value = editor.value.slice(0, start) + prefix + selected + suffix + editor.value.slice(end);
  editor.focus();
  editor.selectionStart = start + prefix.length;
  editor.selectionEnd = start + prefix.length + selected.length;
}

// Agrega un prefijo al inicio de la línea actual (encabezados, listas, citas)
function insertLinePrefix(prefix) {
  const editor = getEditor();
  const start = editor.selectionStart;
  const value = editor.value;
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;

  editor.value = value.slice(0, lineStart) + prefix + value.slice(lineStart);
  editor.focus();
  editor.selectionStart = editor.selectionEnd = start + prefix.length;
}

// Inserta una plantilla en la posición del cursor (enlaces, tablas, bloques de código, hr)
function insertTemplate(template) {
  const editor = getEditor();
  const start = editor.selectionStart;
  const end = editor.selectionEnd;

  editor.value = editor.value.slice(0, start) + template + editor.value.slice(end);
  editor.focus();
  editor.selectionStart = editor.selectionEnd = start + template.length;
}

// ---- Resaltado de sintaxis en el HTML renderizado ----
function highlightCodeBlocks(root) {
  if (window.hljs) {
    root.querySelectorAll("pre code").forEach((block) => {
      hljs.highlightElement(block);
    });
  }
}

// Dibuja con KaTeX las fórmulas que Python marcó como .math
function renderMathBlocks(root) {
  if (!window.katex) return;

  root.querySelectorAll(".math").forEach((node) => {
    if (node.closest("pre, code")) return;
    const source = node.textContent;
    const size = source.startsWith("$") && !source.startsWith("$$") ? 1 : 2;

    katex.render(source.slice(size, -size), node, {
      displayMode: node.classList.contains("math-display"),
      throwOnError: false, // una fórmula mal escrita se muestra en rojo
      trust: false,        // sin enlaces ni HTML desde la fórmula
      maxSize: 50,
    });
  });
}

// Completa en el navegador lo que Python dejó marcado
function decorate(root) {
  highlightCodeBlocks(root);
  renderMathBlocks(root);
  renderCircuits(root);
  renderDiagrams(root);
}

// ---- Vista previa en vivo mientras se edita ----
let previewEnabled = true;
let previewSource = null; // último texto dibujado
let previewBusy = false;
let previewTimer = null;

function refreshPreviewLayout(editing) {
  const visible = editing && previewEnabled;
  document.getElementById("preview-pane").classList.toggle("hidden", !visible);
  document.querySelector(".content-container").classList.toggle("previewing", visible);

  // Se compara el texto cada cierto tiempo: así también se detectan los cambios
  // hechos por los botones, que no disparan el evento "input"
  clearInterval(previewTimer);
  if (visible) {
    previewSource = null;
    updatePreview();
    previewTimer = setInterval(updatePreview, 400);
  }
}

async function updatePreview() {
  const source = getEditor().value;
  if (previewBusy || source === previewSource) return;

  previewBusy = true;
  try {
    const html = await eel.render_markdown_live(source)();
    const pane = document.getElementById("preview-pane");
    pane.innerHTML = html;
    decorate(pane);
    previewSource = source;
    syncPreviewScroll();
  } finally {
    previewBusy = false;
  }
}

function syncPreviewScroll() {
  const editor = getEditor();
  const pane = document.getElementById("preview-pane");
  const range = editor.scrollHeight - editor.clientHeight;
  if (range > 0) {
    pane.scrollTop = (editor.scrollTop / range) * (pane.scrollHeight - pane.clientHeight);
  }
}

function togglePreview() {
  previewEnabled = !previewEnabled;
  refreshPreviewLayout(true);
}

// Determina si el tema actual es oscuro o claro, considerando la preferencia del sistema
function isDarkEffective(theme) {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyHljsTheme(theme) {
  const dark = isDarkEffective(theme);
  document.getElementById("hljs-theme-light").disabled = dark;
  document.getElementById("hljs-theme-dark").disabled = !dark;
}

// Aplica los datos devueltos por Python (misma forma en las 4 vías: abrir, cargar, guardar, restaurar)
function applyFileData(data) {
  if (!data) return;
  currentFilePath = data.path;
  originalContent = data.raw_markdown;

  document.getElementById("file-name").textContent = data.file_name || "Sin título";
  document.getElementById("view-mode").innerHTML = data.html_content;
  document.getElementById("editor-mode").value = data.raw_markdown;

  decorate(document.getElementById("view-mode"));

  setUIState("READ");
}

async function openFileDialog() {
  const data = await eel.select_file_dialog()();
  if (data.canceled) return;
  if (!data.success) {
    showToast(data.error || "No se pudo abrir el archivo", "error");
    return;
  }
  applyFileData(data);
}

async function loadFile(filePath) {
  const data = await eel.load_markdown_file(filePath)();
  if (!data.success) {
    showToast(data.error, "error");
    return;
  }
  applyFileData(data);
}

// Invocado por Python cuando se abre la app con un archivo asociado (doble clic en el SO)
eel.expose(renderMarkdown);
function renderMarkdown(data) {
  if (!data || !data.success) {
    if (data && data.error) showToast(data.error, "error");
    return;
  }
  applyFileData(data);
}

function enableEditMode() {
  setUIState("EDIT");
}

function cancelEditMode() {
  document.getElementById("editor-mode").value = originalContent;
  setUIState("READ");
}

function createNewFile() {
  currentFilePath = null;
  originalContent = "";
  document.getElementById("file-name").textContent = "Nuevo Documento.md";
  document.getElementById("view-mode").innerHTML = "";
  document.getElementById("editor-mode").value = "";
  setUIState("EDIT");
}

// Guarda el archivo actual, si tiene ruta asignada
async function saveCurrentFile() {
  const content = document.getElementById("editor-mode").value;

  if (!currentFilePath) {
    const suggestedName = document.getElementById("file-name").textContent || "Nuevo Documento.md";
    const dialogResult = await eel.select_save_path(suggestedName)();

    if (dialogResult.canceled) return;
    if (!dialogResult.success) {
      showToast(dialogResult.error || "No se pudo seleccionar la ruta.", "error");
      return;
    }
    currentFilePath = dialogResult.path;
  }

  const result = await eel.save_markdown_file(currentFilePath, content)();

  if (result.success) {
    applyFileData(result);
    showToast("Archivo guardado con éxito.", "success");
  } else {
    showToast(result.error || "Error al guardar el archivo", "error");
  }
}
// Restaura el respaldo del archivo actual
async function restoreBackup() {
  if (!currentFilePath) {
    showToast("No hay respaldo disponible para un archivo nuevo no guardado.", "warning");
    return;
  }
  const result = await eel.restore_backup_file(currentFilePath)();
  if (result.success) {
    applyFileData(result);
    showToast("Respaldo restaurado correctamente.", "success");
  } else {
    showToast(result.error, "error");
  }
}

// Busca cambios en GitHub y, si el usuario acepta, los instala
async function checkUpdates() {
  const button = document.getElementById("btn-update");
  const label = button.textContent;
  button.disabled = true;

  try {
    button.textContent = "⏳ Buscando...";
    const found = await eel.check_for_updates()();
    if (!found.success) {
      showToast(found.error, "error");
      return;
    }
    if (found.advisories?.length) {
      alert(`⚠️ Avisos de seguridad en componentes de la app:\n\n${found.advisories.slice(0, 8).join("\n\n")}`);
    }
    if (found.changes.length === 0) {
      showToast("Ya tienes la última versión.", "success");
      return;
    }

    const list = found.changes.slice(0, 10).map((c) => `• ${c}`).join("\n");
    if (!confirm(`Hay ${found.changes.length} cambio(s) nuevo(s):\n\n${list}\n\n¿Instalar ahora?`)) return;

    button.textContent = "⏳ Actualizando...";
    const result = await eel.install_updates()();
    if (result.success) {
      alert("Actualización instalada. Cierra y vuelve a abrir My MD Hub para aplicarla.");
    } else {
      showToast(result.error, "error");
    }
  } finally {
    button.textContent = label;
    button.disabled = false;
  }
}

// Muestra un mensaje tipo toast en la esquina inferior derecha
function showToast(message, type = "info") {
  const toast = document.getElementById("toast-notification");
  toast.textContent = message;
  toast.className = `toast toast-${type}`;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3000);
}

// Escapa caracteres HTML para evitar inyección de código en el panel de linting
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Funciones para el panel de linting
async function checkFormatting() {
  const content = document.getElementById("editor-mode").value;
  const issues = await eel.lint_markdown(content)();
  renderLintPanel(issues);
}

// Función para aplicar correcciones automáticas de formato
async function autofixFormatting() {
  const content = document.getElementById("editor-mode").value;
  const result = await eel.autofix_markdown(content)();
  document.getElementById("editor-mode").value = result.content;

  if (result.fixes_applied > 0) {
    showToast(`Se aplicaron ${result.fixes_applied} correcciones automáticas.`, "success");
    checkFormatting();
  } else {
    showToast("No se encontraron correcciones automáticas para aplicar.", "info");
  }
}

// Renderiza el panel de linting con los problemas detectados
function renderLintPanel(issues) {
  const panel = document.getElementById("lint-panel");

  if (!issues || issues.length === 0) {
    panel.innerHTML = `<p class="lint-empty">✅ No se detectaron problemas de formato.</p>`;
    panel.classList.remove("hidden");
    return;
  }

  const items = issues.map(issue => `
    <li class="lint-item lint-${issue.severity}">
      <span class="lint-line">L${issue.line}</span>
      <span class="lint-message">${escapeHtml(issue.message)}</span>
      <span class="lint-tag ${issue.autofixable ? "" : "lint-tag-manual"}">
        ${issue.autofixable ? "Autocorregible" : "Sugerencia"}
      </span>
    </li>
  `).join("");

  panel.innerHTML = `<ul class="lint-list">${items}</ul>`;
  panel.classList.remove("hidden");
}

// Al cargar la página: aplica el tema y, si viene un archivo por query string (?file=...), lo carga
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const theme = await eel.get_theme()();
    document.documentElement.setAttribute("data-theme", theme);
    applyHljsTheme(theme);
  } catch (e) {
    console.warn("No se pudo obtener el tema:", e);
  }

  const params = new URLSearchParams(window.location.search);
  const file = params.get("file");
  if (file) loadFile(decodeURIComponent(file));

  const editor = document.getElementById("editor-mode");

  editor.addEventListener("scroll", syncPreviewScroll);

  // Un enlace de la vista previa no debe sacarte de la app y perder lo escrito
  document.getElementById("preview-pane").addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (link && !link.getAttribute("href")?.startsWith("#")) e.preventDefault();
  });

  editor.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === "b") {
      e.preventDefault();
      wrapSelection("**", "**");
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "i") {
      e.preventDefault();
      wrapSelection("_", "_");
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "u") {
      e.preventDefault();
      wrapSelection("<u>", "</u>");
      return;
    }

    if (e.key === "Enter") {
      const value = editor.value;
      const pos = editor.selectionStart;
      const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
      const currentLine = value.slice(lineStart, pos);

      const bulletMatch = currentLine.match(/^(\s*)([-*+])\s+/);
      const numberedMatch = currentLine.match(/^(\s*)(\d+)([.)])\s+/);

      if (bulletMatch && currentLine.trim() !== bulletMatch[0].trim()) {
        e.preventDefault();
        insertTemplate(`\n${bulletMatch[1]}${bulletMatch[2]} `);
      } else if (numberedMatch && currentLine.trim() !== numberedMatch[0].trim()) {
        e.preventDefault();
        const nextNum = parseInt(numberedMatch[2], 10) + 1;
        insertTemplate(`\n${numberedMatch[1]}${nextNum}${numberedMatch[3]} `);
      }
      // Si la línea de lista está vacía y el usuario presiona Enter de nuevo,
      // se deja el comportamiento normal para "salir" de la lista.
    }
  });
});