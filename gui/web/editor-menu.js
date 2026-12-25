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
  { label: "U", title: "Subrayado (Ctrl+U)", action: () => wrapSelection("<u>", "</u>") },
  { label: "ab", title: "Resaltado", action: () => wrapSelection("<mark>", "</mark>") },
  { label: "S", title: "Tachado", action: () => wrapSelection("~~", "~~") },
  { label: "{ }", title: "Código en línea", action: () => wrapSelection("`", "`") },
  { label: "H1", title: "Encabezado 1", action: () => insertLinePrefix("# ") },
  { label: "H2", title: "Encabezado 2", action: () => insertLinePrefix("## ") },
  { label: "H3", title: "Encabezado 3", action: () => insertLinePrefix("### ") },
  { label: "H4", title: "Encabezado 4", action: () => insertLinePrefix("#### ") },
  { label: "☑", title: "Lista de tareas", action: () => insertLinePrefix("- [ ] ") },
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

// Plantillas LaTeX: [etiqueta, descripción, texto que se inserta]
const toActions = (templates) =>
  templates.map(([label, title, text]) => ({ label, title, action: () => insertTemplate(text) }));

const FORMULA_ACTIONS = toActions([
  ["$x$", "Fórmula en línea", String.raw`$x$`],
  ["$$", "Fórmula centrada", "\n$$\nx\n$$\n"],
  ["a/b", "Fracción", String.raw`$\frac{a}{b}$`],
  ["√", "Raíz", String.raw`$\sqrt[n]{x}$`],
  ["xⁿᵢ", "Potencia y subíndice", String.raw`$x_{i}^{n}$`],
  ["∑", "Sumatoria", String.raw`$\sum_{i=1}^{n} a_i$`],
  ["∫", "Integral", String.raw`$\int_{a}^{b} f(x)\,dx$`],
  ["lim", "Límite", String.raw`$\lim_{x \to 0} f(x)$`],
  ["d/dx", "Derivada", String.raw`$\frac{d}{dx} f(x)$`],
  ["∂", "Derivada parcial", String.raw`$\frac{\partial f}{\partial x}$`],
  ["vec", "Vector", String.raw`$\vec{v}$`],
  ["[ ]", "Matriz", "\n$$\n\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\n$$\n"],
  ["{ ⋮", "Sistema de ecuaciones", "\n$$\n\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}\n$$\n"],
]);

const CHEMISTRY_ACTIONS = toActions([
  ["⌬ Molécula", "Estructura en notación SMILES (una por línea)",
    "\n```smiles\nc1ccccc1 Benceno\nCC(=O)O Ácido acético\n```\n"],
  ["H₂O", "Fórmula química", String.raw`$\ce{H2O}$`],
  ["→", "Reacción", String.raw`$\ce{2H2 + O2 -> 2H2O}$`],
  ["⇌", "Equilibrio", String.raw`$\ce{N2 + 3H2 <=> 2NH3}$`],
  ["Δ→", "Reacción con condición", String.raw`$\ce{CaCO3 ->[\Delta] CaO + CO2 ^}$`],
  ["Ion", "Ion con carga", String.raw`$\ce{SO4^2-}$`],
  ["¹⁴C", "Isótopo", String.raw`$\ce{^{14}_{6}C}$`],
  ["↓", "Precipitado", String.raw`$\ce{Ag+ + Cl- -> AgCl v}$`],
  ["pH", "Cálculo de pH", String.raw`$\mathrm{pH} = -\log_{10}[\ce{H+}]$`],
]);

const CIRCUIT_ACTIONS = toActions([
  ["Mallas", "Dos mallas con supermalla",
    "\n```circuito\nmetodo mallas\nV 0,0 0,2 V1 = 10 V\nR 0,0 2,0 R1 = 2 Ω\nI 2,0 2,2 I1 = 2 A\nR 2,0 4,0 R2 = 3 Ω\nR 4,0 4,2 R3 = 5 Ω\nW 0,2 2,2\nW 2,2 4,2\n```\n"],
  ["AC RC", "Circuito senoidal con cálculo",
    "\n```circuito\nmetodo nodal\nfrecuencia 60 Hz\nV 0,0 0,2 V1 = 120 V ∠ 0°\nR 0,0 2,0 R1 = 1 kΩ\nC 2,0 2,2 C1 = 2.2 µF\nW 0,2 2,2\nGND 0,2\n```\n"],
  ["⎓ Esquema", "Dibujo de un circuito (edita las líneas)",
    "\n```circuito\nmetodo nodal\nV 0,0 0,2 V1 = 12 V\nSW 0,0 2,0 S1 cerrado\nR 2,0 4,0 R1 = 100 Ω\nC 4,0 4,2 C1 = 10 µF\nR 2,0 2,2 R2 = 220 Ω\nW 0,2 2,2\nW 2,2 4,2\nGND 2,2\n```\n"],
  ["Ohm", "Ley de Ohm", String.raw`$V = I \cdot R$`],
  ["P", "Potencia eléctrica", String.raw`$P = V \cdot I = I^2 R$`],
  ["LCK", "Ley de corrientes de Kirchhoff", String.raw`$\sum_{k=1}^{n} I_k = 0$`],
  ["LVK", "Ley de voltajes de Kirchhoff", String.raw`$\sum_{k=1}^{n} V_k = 0$`],
  ["R—R", "Resistencias en serie", String.raw`$R_{eq} = R_1 + R_2$`],
  ["R∥R", "Resistencias en paralelo", String.raw`$R_{eq} = \frac{R_1 R_2}{R_1 + R_2}$`],
  ["Z", "Impedancia RLC en serie", String.raw`$Z = R + j\left(\omega L - \frac{1}{\omega C}\right)$`],
  ["∠", "Fasor", String.raw`$\mathbf{V} = V_m \angle \theta$`],
  ["τ", "Constante de tiempo RC", String.raw`$\tau = R C$`],
]);

const NETWORK_ACTIONS = toActions([
  ["Topología", "Diagrama de red (Mermaid)",
    "\n```mermaid\nflowchart LR\n  I((Internet)) --- R1[Router R1]\n  R1 --- S1[Switch S1]\n  S1 --- PC1[PC 1]\n  S1 --- PC2[PC 2]\n```\n"],
  ["Secuencia", "Intercambio de mensajes (Mermaid)",
    "\n```mermaid\nsequenceDiagram\n  Cliente->>Servidor: SYN\n  Servidor-->>Cliente: SYN-ACK\n  Cliente->>Servidor: ACK\n```\n"],
  ["CIDR", "Dirección con prefijo", "`192.168.1.0/24`"],
  ["Hosts", "Hosts por subred", String.raw`$2^{32-n} - 2$`],
  ["C", "Capacidad de Shannon", String.raw`$C = B \log_2(1 + \mathrm{SNR})$`],
  ["Nyq", "Tasa de Nyquist", String.raw`$C = 2B \log_2 M$`],
  ["dB", "Decibelios", String.raw`$\mathrm{dB} = 10 \log_{10}\frac{P_2}{P_1}$`],
  ["λ", "Longitud de onda", String.raw`$\lambda = \frac{c}{f}$`],
  ["t", "Retardo de transmisión", String.raw`$t = \frac{L}{R}$`],
  ["▦IP", "Tabla de direccionamiento", "\n| Dispositivo | Interfaz | IP | Máscara | Gateway |\n| --- | --- | --- | --- | --- |\n| R1 | G0/0 | 192.168.1.1 | /24 | — |\n"],
  ["OSI", "Tabla del modelo OSI", "\n| Capa | Nombre | PDU |\n| --- | --- | --- |\n| 7 | Aplicación | Datos |\n| 6 | Presentación | Datos |\n| 5 | Sesión | Datos |\n| 4 | Transporte | Segmento |\n| 3 | Red | Paquete |\n| 2 | Enlace | Trama |\n| 1 | Física | Bits |\n"],
]);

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
  "Electricidad": [
    { s: "Ω", t: "Ohmio" }, { s: "kΩ", t: "Kiloohmio" }, { s: "µF", t: "Microfaradio" },
    { s: "nF", t: "Nanofaradio" }, { s: "pF", t: "Picofaradio" }, { s: "mH", t: "Milihenrio" },
    { s: "µA", t: "Microamperio" }, { s: "mA", t: "Miliamperio" }, { s: "mV", t: "Milivoltio" },
    { s: "⏚", t: "Tierra" }, { s: "⎓", t: "Corriente continua" }, { s: "∿", t: "Corriente alterna" },
    { s: "∥", t: "En paralelo" }, { s: "∠", t: "Ángulo / fase" }, { s: "φ", t: "Fi" },
    { s: "ω", t: "Frecuencia angular" }, { s: "τ", t: "Tau" }, { s: "η", t: "Rendimiento" },
  ],
  "Química": [
    { s: "→", t: "Produce" }, { s: "⇌", t: "Equilibrio" }, { s: "↑", t: "Gas" }, { s: "↓", t: "Precipitado" },
    { s: "Δ", t: "Calor" }, { s: "°C", t: "Grados Celsius" }, { s: "Å", t: "Ángstrom" }, { s: "·", t: "Hidrato" },
    { s: "⁺", t: "Carga positiva" }, { s: "⁻", t: "Carga negativa" }, { s: "≡", t: "Triple enlace" }, { s: "⌬", t: "Anillo bencénico" },
  ],
  "Redes": [
    { s: "⇄", t: "Ida y vuelta" }, { s: "⇆", t: "Intercambio" }, { s: "⟶", t: "Envío" }, { s: "⟵", t: "Recepción" },
    { s: "⟷", t: "Enlace bidireccional" }, { s: "📶", t: "Señal" }, { s: "📡", t: "Antena" }, { s: "🖧", t: "Red" },
    { s: "🖥", t: "Equipo" }, { s: "☁", t: "Nube" }, { s: "🔒", t: "Cifrado" }, { s: "λ", t: "Longitud de onda" },
  ],
};

const ACTION_TABS = {
  "Escritura": FORMAT_ACTIONS,
  "Álgebra": ALGEBRA_ACTIONS,
  "Fórmulas": FORMULA_ACTIONS,
  "Química": CHEMISTRY_ACTIONS,
  "Circuitos": CIRCUIT_ACTIONS,
  "Redes": NETWORK_ACTIONS,
};
const MENU_TABS = [...Object.keys(ACTION_TABS), "Símbolos"];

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
      if (name === "Símbolos") showSymbolSubTabs();
      else { hideSymbolSubTabs(); renderActionGrid(ACTION_TABS[name]); }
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