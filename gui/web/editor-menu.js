// ============================================================
// editor-menu.js — Menú unificado de Formato, Álgebra y Símbolos
// Reemplaza symbols.js. Un solo botón disparador con pestañas,
// para ahorrar espacio horizontal en el toolbar.
// Depende de wrapSelection / insertLinePrefix / insertTemplate / getEditor,
// definidas en main.js (debe cargarse ANTES que este archivo).
// ============================================================

const FORMAT_ACTIONS = [
  { label: "B", title: "Negrita (Ctrl+B)", action: () => wrapSelection("**", "**") },
  { label: "I", title: "Cursiva (Ctrl+I)", action: () => wrapSelection("_", "_") },
  { label: "S", title: "Tachado", action: () => wrapSelection("~~", "~~") },
  { label: "{ }", title: "Código en línea", action: () => wrapSelection("`", "`") },
  { label: "H1", title: "Encabezado 1", action: () => insertLinePrefix("# ") },
  { label: "H2", title: "Encabezado 2", action: () => insertLinePrefix("## ") },
  { label: "H3", title: "Encabezado 3", action: () => insertLinePrefix("### ") },
  { label: "•", title: "Lista", action: () => insertLinePrefix("- ") },
  { label: "1.", title: "Lista numerada", action: () => insertLinePrefix("1. ") },
  { label: "❝", title: "Cita", action: () => insertLinePrefix("> ") },
  { label: "🔗", title: "Enlace", action: () => insertTemplate("[texto](https://)") },
  { label: "🖼️", title: "Imagen", action: () => insertTemplate("![alt](https://)") },
  { label: "</>", title: "Bloque de código", action: () => insertTemplate("\n```\n\n```\n") },
  { label: "▦", title: "Tabla", action: () => insertTemplate("\n| Col 1 | Col 2 |\n| --- | --- |\n| A | B |\n") },
  { label: "―", title: "Línea horizontal", action: () => insertTemplate("\n---\n") },
];

function wrapVector() {
  const editor = getEditor();
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.slice(start, end) || "v";
  const wrapped = selected + "\u20D7"; // flecha combinante sobre el último carácter
  editor.value = editor.value.slice(0, start) + wrapped + editor.value.slice(end);
  editor.focus();
  editor.selectionStart = start;
  editor.selectionEnd = start + wrapped.length;
}

const ALGEBRA_ACTIONS = [
  { label: "x²", title: "Superíndice (selecciona el texto primero)", action: () => wrapSelection("<sup>", "</sup>") },
  { label: "x₂", title: "Subíndice (selecciona el texto primero)", action: () => wrapSelection("<sub>", "</sub>") },
  { label: "v⃗", title: "Vector — flecha sobre el carácter seleccionado", action: () => wrapVector() },
  { label: "∑", title: "Sumatoria con límites (edita i=1 y n)", action: () => insertTemplate("∑<sub>i=1</sub><sup>n</sup>") },
  { label: "∫", title: "Integral con límites (edita a y b)", action: () => insertTemplate("∫<sub>a</sub><sup>b</sup>") },
  { label: "lim", title: "Límite (edita x→0)", action: () => insertTemplate("lim<sub>x→0</sub>") },
  { label: "▦2×2", title: "Matriz 2×2 (bloque monoespaciado)", action: () => insertTemplate("\n```\n[ a11  a12 ]\n[ a21  a22 ]\n```\n") },
  { label: "▦3×3", title: "Matriz 3×3 (bloque monoespaciado)", action: () => insertTemplate("\n```\n[ a11  a12  a13 ]\n[ a21  a22  a23 ]\n[ a31  a32  a33 ]\n```\n") },
];

const SYMBOL_CATEGORIES = {
  "Lógica": [
    { s: "∀", t: "Para todo" }, { s: "∃", t: "Existe" }, { s: "∄", t: "No existe" },
    { s: "¬", t: "Negación" }, { s: "∧", t: "Conjunción (y)" }, { s: "∨", t: "Disyunción (o)" },
    { s: "⊕", t: "O exclusivo" }, { s: "⇒", t: "Implica" }, { s: "⇔", t: "Si y solo si" },
    { s: "∴", t: "Por lo tanto" }, { s: "∵", t: "Porque" }, { s: "∈", t: "Pertenece" },
    { s: "∉", t: "No pertenece" }, { s: "⊂", t: "Subconjunto" }, { s: "⊆", t: "Subconjunto o igual" },
    { s: "∪", t: "Unión" }, { s: "∩", t: "Intersección" }, { s: "∅", t: "Conjunto vacío" },
  ],
  "Matemáticas": [
    { s: "±", t: "Más/menos" }, { s: "∓", t: "Menos/más" }, { s: "×", t: "Multiplicación" },
    { s: "÷", t: "División" }, { s: "√", t: "Raíz cuadrada" }, { s: "∛", t: "Raíz cúbica" },
    { s: "∑", t: "Sumatoria" }, { s: "∏", t: "Productoria" }, { s: "∫", t: "Integral" },
    { s: "∬", t: "Integral doble" }, { s: "∂", t: "Derivada parcial" }, { s: "∇", t: "Nabla/gradiente" },
    { s: "∞", t: "Infinito" }, { s: "≈", t: "Aproximadamente" }, { s: "≠", t: "Distinto" },
    { s: "≤", t: "Menor o igual" }, { s: "≥", t: "Mayor o igual" }, { s: "≪", t: "Mucho menor" },
    { s: "≫", t: "Mucho mayor" }, { s: "°", t: "Grados" },
  ],
  "Griego": [
    { s: "π", t: "Pi" }, { s: "θ", t: "Theta" }, { s: "λ", t: "Lambda" }, { s: "μ", t: "Mu" },
    { s: "σ", t: "Sigma" }, { s: "Σ", t: "Sigma mayúscula" }, { s: "Δ", t: "Delta mayúscula" },
    { s: "δ", t: "Delta minúscula" }, { s: "Ω", t: "Omega mayúscula" }, { s: "α", t: "Alfa" },
    { s: "β", t: "Beta" }, { s: "γ", t: "Gamma" },
  ],
  "Flechas": [
    { s: "→", t: "Flecha derecha" }, { s: "←", t: "Flecha izquierda" }, { s: "↔", t: "Flecha doble" },
    { s: "⇒", t: "Implicación" }, { s: "⇐", t: "Implicación inversa" }, { s: "⇔", t: "Doble implicación" },
    { s: "↑", t: "Flecha arriba" }, { s: "↓", t: "Flecha abajo" }, { s: "↦", t: "Mapea a" },
  ],
  "Decoradores": [
    { s: "†", t: "Daga" }, { s: "‡", t: "Doble daga" }, { s: "§", t: "Sección" }, { s: "¶", t: "Párrafo" },
    { s: "©", t: "Copyright" }, { s: "®", t: "Marca registrada" }, { s: "™", t: "Trademark" },
    { s: "•", t: "Viñeta" }, { s: "★", t: "Estrella" }, { s: "✓", t: "Check" }, { s: "✗", t: "Cruz" },
    { s: "№", t: "Número" },
  ],
};

const MENU_TABS = ["Escritura", "Álgebra", "Símbolos"];

function buildEditorMenu() {
  const toolbar = document.getElementById("editor-toolbar");
  if (!toolbar) {
    console.warn("[editor-menu.js] No se encontró #editor-toolbar; el menú no se montó.");
    return;
  }

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.id = "btn-editor-menu";
  trigger.title = "Formato, álgebra y símbolos";
  trigger.textContent = "✎ Formato ▾";
  toolbar.appendChild(trigger);

  const panel = document.createElement("div");
  panel.id = "editor-menu-panel";
  panel.className = "symbol-panel hidden";

  const tabsRow = document.createElement("div");
  tabsRow.className = "symbol-tabs";

  const subTabsRow = document.createElement("div");
  subTabsRow.className = "symbol-tabs sub-tabs hidden";

  const grid = document.createElement("div");
  grid.className = "symbol-grid";

  function renderActionGrid(actions) {
    grid.className = "symbol-grid action-grid";
    grid.innerHTML = "";
    actions.forEach(({ label, title, action }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "symbol-btn action-btn";
      btn.title = title;
      btn.textContent = label;
      btn.onclick = action;
      grid.appendChild(btn);
    });
  }

  function renderSymbolCategory(name) {
    grid.className = "symbol-grid";
    grid.innerHTML = "";
    SYMBOL_CATEGORIES[name].forEach(({ s, t }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "symbol-btn";
      btn.title = t;
      btn.textContent = s;
      btn.onclick = () => insertTemplate(s);
      grid.appendChild(btn);
    });
  }

  function showSymbolSubTabs() {
    subTabsRow.classList.remove("hidden");
    subTabsRow.innerHTML = "";
    Object.keys(SYMBOL_CATEGORIES).forEach((name, i) => {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "symbol-tab" + (i === 0 ? " active" : "");
      t.textContent = name;
      t.onclick = () => {
        subTabsRow.querySelectorAll(".symbol-tab").forEach((x) => x.classList.remove("active"));
        t.classList.add("active");
        renderSymbolCategory(name);
      };
      subTabsRow.appendChild(t);
    });
    renderSymbolCategory(Object.keys(SYMBOL_CATEGORIES)[0]);
  }

  function hideSymbolSubTabs() {
    subTabsRow.classList.add("hidden");
  }

  MENU_TABS.forEach((name, index) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "symbol-tab" + (index === 0 ? " active" : "");
    tab.textContent = name;
    tab.onclick = () => {
      tabsRow.querySelectorAll(".symbol-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      if (name === "Escritura") { hideSymbolSubTabs(); renderActionGrid(FORMAT_ACTIONS); }
      else if (name === "Álgebra") { hideSymbolSubTabs(); renderActionGrid(ALGEBRA_ACTIONS); }
      else if (name === "Símbolos") { showSymbolSubTabs(); }
    };
    tabsRow.appendChild(tab);
  });

  panel.appendChild(tabsRow);
  panel.appendChild(subTabsRow);
  panel.appendChild(grid);
  document.body.appendChild(panel);

  renderActionGrid(FORMAT_ACTIONS); // pestaña inicial

  function positionPanel() {
    const rect = trigger.getBoundingClientRect();
    panel.style.top = `${rect.bottom + window.scrollY + 4}px`;
    panel.style.left = `${rect.left + window.scrollX}px`;
  }

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const wasHidden = panel.classList.contains("hidden");
    panel.classList.toggle("hidden");
    if (wasHidden) positionPanel();
  });

  document.addEventListener("click", (e) => {
    if (!panel.contains(e.target) && e.target !== trigger) panel.classList.add("hidden");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") panel.classList.add("hidden");
  });
}

document.addEventListener("DOMContentLoaded", buildEditorMenu);