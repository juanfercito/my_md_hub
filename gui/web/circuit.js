// ============================================================
// circuit.js — Dibuja esquemas eléctricos sencillos a partir de texto.
// Dibuja y, si el bloque lo pide, calcula (ver circuit-solve.js). No simula.
//
// Cada línea es:  TIPO x1,y1 x2,y2 etiqueta      (tierra:  GND x,y)
// Directivas opcionales:  metodo nodal | metodo mallas | metodo lvk | frecuencia 60 Hz
// Tipos: R resistencia, C condensador, L bobina, V fuente de voltaje,
//        I fuente de corriente, D diodo, SW interruptor, W cable.
// ============================================================

const CIRCUIT_UNIT = 60;   // píxeles por unidad de la cuadrícula
const CIRCUIT_BODY = 40;   // largo del dibujo de un componente
const CIRCUIT_LIMIT = 40;  // coordenada máxima
const CIRCUIT_MAX_PARTS = 200;

const CIRCUIT_SYMBOLS = {
  R: '<path d="M-20 0 L-16.7 -8 L-10 8 L-3.3 -8 L3.3 8 L10 -8 L16.7 8 L20 0"/>',
  C: '<path d="M-20 0 H-5 M5 0 H20 M-5 -13 V13 M5 -13 V13"/>',
  L: '<path d="M-20 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0"/>',
  V: '<path d="M-20 0 H-16 M16 0 H20"/><circle r="16"/>',
  I: '<path d="M-20 0 H-16 M16 0 H20 M-9 0 H9 M3 -5 L9 0 L3 5"/><circle r="16"/>',
  D: '<path d="M-20 0 H-9 M9 0 H20 M-9 -10 L9 0 L-9 10 Z M9 -10 V10"/>',
  SW: '<path d="M-20 0 H-12 M12 0 H20 M-12 0 L11 -12"/><circle cx="-12" r="2.5"/><circle cx="12" r="2.5"/>',
};

function parseCircuit(source) {
  const parts = [];
  source.split("\n").forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;

    const method = line.match(/^(?:m[eé]todo\s+(.+)|calcular)$/i);
    if (method) {
      const wanted = (method[1] || "nodal").toLowerCase();
      parts.method = { nodal: "nodal", nodos: "nodal", supernodos: "nodal", lck: "nodal",
        mallas: "mallas", supermallas: "mallas", lvk: "lvk" }[wanted];
      if (!parts.method) throw new Error(`Línea ${index + 1}: método «${wanted}» no disponible (usa nodal, mallas o lvk)`);
      return;
    }
    const frequency = line.match(/^frecuencia\s+(\d+(?:[.,]\d+)?)\s*(k|M|G)?\s*(?:Hz)?$/i);
    if (frequency) {
      parts.frequency = parseFloat(frequency[1].replace(",", ".")) * ({ k: 1e3, K: 1e3, M: 1e6, G: 1e9 }[frequency[2]] || 1);
      return;
    }

    const fail = (why) => { throw new Error(`Línea ${index + 1}: ${why}`); };
    const [first, ...rest] = line.split(/\s+/);
    const type = first.toUpperCase();
    const isGround = type === "GND";
    if (!isGround && type !== "W" && !Object.hasOwn(CIRCUIT_SYMBOLS, type)) fail(`tipo desconocido «${first}»`);

    const points = rest.splice(0, isGround ? 1 : 2).map((text) => {
      const match = text.match(/^(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
      if (!match || +match[1] > CIRCUIT_LIMIT || +match[2] > CIRCUIT_LIMIT) {
        fail(`coordenada no válida «${text}» (formato x,y entre 0 y ${CIRCUIT_LIMIT})`);
      }
      return [+match[1] * CIRCUIT_UNIT, +match[2] * CIRCUIT_UNIT];
    });
    if (points.length !== (isGround ? 1 : 2)) fail("faltan coordenadas");

    parts.push({ type, points, label: rest.join(" ") });
    if (parts.length > CIRCUIT_MAX_PARTS) fail("demasiados componentes");
  });
  if (!parts.length) throw new Error("El esquema está vacío.");
  return parts;
}

function escapeSvg(text) {
  return text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

function drawPart({ type, points, label }) {
  if (type === "GND") {
    const [x, y] = points[0];
    return `<path d="M${x} ${y} v14 m-13 0 h26 m-21 6 h16 m-11 6 h6"/>`;
  }

  const [[x1, y1], [x2, y2]] = points;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  let svg = "";

  if (type === "W") {
    svg += `<path d="M${x1} ${y1} L${x2} ${y2}"/>`;
  } else {
    const lead = Math.max((length - CIRCUIT_BODY) / 2, 0);
    svg += `<g transform="translate(${x1} ${y1}) rotate(${angle})">` +
      `<path d="M0 0 H${lead} M${length - lead} 0 H${length}"/>` +
      `<g transform="translate(${length / 2} 0)">${CIRCUIT_SYMBOLS[type]}</g></g>`;
  }

  // Polaridad de la fuente: el primer punto es el positivo
  if (type === "V" && length > 0) {
    const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
    const [px, py] = [mx - ux * 7, my - uy * 7];
    const [nx, ny] = [mx + ux * 7, my + uy * 7];
    svg += `<path d="M${px - 4} ${py} h8 M${px} ${py - 4} v8 M${nx - 4} ${ny} h8"/>`;
  }

  if (label) {
    const vertical = Math.abs(y2 - y1) > Math.abs(x2 - x1);
    const [tx, ty, anchor] = vertical ? [mx + 23, my + 5, "start"] : [mx, my - 23, "middle"];
    svg += `<text x="${tx}" y="${ty}" text-anchor="${anchor}">${escapeSvg(label)}</text>`;
  }
  return svg;
}

// Cambia el sentido de todas las fuentes (en AC equivale a desfasar 180°)
function invertSources(parts) {
  const flipped = parts.map((p) => ("VI".includes(p.type) ? { ...p, points: [p.points[1], p.points[0]] } : p));
  return Object.assign(flipped, { method: parts.method, frequency: parts.frequency });
}

function circuitToSvg(source) {
  return drawCircuit(parseCircuit(source));
}

function drawCircuit(parts, nodeLabels = new Map(), meshCenters = []) {
  const points = parts.flatMap((p) => p.points);

  // Punto de unión donde se juntan tres o más extremos
  const uses = new Map();
  parts.forEach((p) => p.points.forEach((pt) => uses.set(`${pt}`, (uses.get(`${pt}`) || 0) + 1)));
  const dots = [...uses].filter(([, count]) => count >= 3)
    .map(([key]) => `<circle cx="${key.split(",")[0]}" cy="${key.split(",")[1]}" r="3.5" fill="currentColor"/>`);

  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const longest = Math.max(0, ...parts.map((p) => p.label.length));
  const margin = { left: 50, right: 50 + longest * 8, top: 45, bottom: 45 };
  const left = Math.min(...xs) - margin.left;
  const top = Math.min(...ys) - margin.top;
  const width = Math.max(...xs) + margin.right - left;
  const height = Math.max(...ys) + margin.bottom - top;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}" width="${width}" ` +
    `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
    parts.map(drawPart).join("") + dots.join("") +
    [...nodeLabels].map(([name, [x, y]]) => `<text class="node-label" x="${x - 6}" y="${y - 7}" text-anchor="end">${escapeSvg(name)}</text>`).join("") +
    meshCenters.map(([x, y], i) => `<text class="mesh-label" x="${x}" y="${y + 32}" text-anchor="middle">↻ J${i + 1}</text>`).join("") +
    "</svg>";
}

// ---- Presentación en la página ----

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function formula(tex) {
  const node = element("div", tex, "circuit-formula");
  if (window.katex) katex.render(tex, node, { throwOnError: false, displayMode: true, trust: false });
  return node;
}

function resultsTable(analysis) {
  const { omega, results } = analysis;
  const table = element("table");
  const headers = ["Elemento", "Tensión", "Corriente", omega ? "P / Q" : "Potencia", "Efecto"];
  table.appendChild(element("tr")).append(...headers.map((h) => element("th", h)));
  results.forEach((r) => {
    const power = omega
      ? `${formatNumber(r.s.re, "W")} / ${formatNumber(r.s.im, "var")}`
      : formatNumber(r.s.re, "W");
    const cells = [r.element.name, formatPhasor(r.v, "V", omega), formatPhasor(r.i, "A", omega), power,
      describeEffect(r, analysis)];
    table.appendChild(element("tr")).append(...cells.map((c) => element("td", c)));
  });
  return table;
}

function analysisReport(analysis, method, mesh) {
  const { omega, frequency, voltages, results } = analysis;
  const report = element("div", undefined, "circuit-report");
  const regime = omega ? `AC senoidal, f = ${formatNumber(frequency, "Hz")} (valores eficaces)` : "DC, régimen permanente";

  const titles = {
    nodal: "Método: análisis nodal (LCK, nodos y supernodos)",
    mallas: "Método: análisis de mallas (LVK, mallas y supermallas)",
    lvk: "Método: ley de voltajes de Kirchhoff (LVK)",
  };
  const laws = {
    nodal: String.raw`\sum_{\text{nodo}} I_k = 0`,
    mallas: String.raw`\sum_{\text{malla}} V_k = 0`,
    lvk: String.raw`\sum_{\text{lazo}} V_k = 0`,
  };
  report.appendChild(element("h4", titles[method]));
  report.appendChild(element("p", `Régimen: ${regime}.`));
  report.appendChild(formula(laws[method]));
  if (omega) report.appendChild(formula(String.raw`\omega = 2\pi f, \quad Z_R = R, \quad Z_L = j\omega L, \quad Z_C = \frac{1}{j\omega C}`));

  const equations = method === "mallas" ? mesh.equations
    : method === "lvk" ? loopEquations(analysis) : nodalEquations(analysis);
  equations.forEach(({ title, tex, values, text }) => {
    report.appendChild(element("p", `${title}:`, "circuit-step"));
    report.appendChild(formula(tex));
    if (values) report.appendChild(formula(values));
    if (text) report.appendChild(element("p", text, "circuit-values"));
  });

  if (method === "nodal") {
    report.appendChild(element("p", `Tensiones de nodo: ${voltages.map(([n, v]) => `${n} = ${formatPhasor(v, "V", omega)}`).join(" · ")}`));
  }
  if (method === "mallas") {
    report.appendChild(element("p", `Corrientes de malla: ${mesh.currents.map((c, i) => `J${i + 1} = ${formatPhasor(c, "A", omega)}`).join(" · ")}`));
  }
  report.appendChild(resultsTable(analysis));

  const total = results.reduce((sum, r) => sum + r.s.re, 0);
  report.appendChild(element("p", `Balance de potencia: ΣP = ${formatNumber(Math.abs(total) < 1e-6 ? 0 : total, "W")}. ` +
    "Potencia positiva: el elemento absorbe; negativa: entrega.", "circuit-note"));
  return report;
}

function showCircuit(node, parts, inverted) {
  const shown = inverted ? invertSources(parts) : parts;
  const children = [];
  let labels;
  let centers;
  let report;

  if (shown.method) {
    try {
      const analysis = analyzeCircuit(shown, shown.frequency);
      const mesh = shown.method === "mallas" ? meshAnalysis(shown, analysis) : null;
      labels = mesh ? undefined : analysis.labels;
      centers = mesh?.centers;
      report = analysisReport(analysis, shown.method, mesh);
    } catch (e) {
      report = element("p", e.message, "circuit-error");
    }
  }

  const drawing = element("div");
  drawing.innerHTML = drawCircuit(shown, labels, centers); // las etiquetas van escapadas
  children.push(drawing);

  if (shown.some((p) => "VI".includes(p.type))) {
    const button = element("button", inverted ? "⇄ Restaurar polaridad" : "⇄ Invertir polaridad");
    button.type = "button";
    button.addEventListener("click", () => showCircuit(node, parts, !inverted));
    children.push(button);
    if (inverted) children.push(element("span", " Polaridad invertida (solo en pantalla; el documento no cambia).", "circuit-note"));
  }
  if (report) children.push(report);
  node.replaceChildren(...children);
}

// Sustituye cada bloque marcado por su dibujo, o explica el error
function renderCircuits(root) {
  root.querySelectorAll(".circuit").forEach((node) => {
    const source = node.textContent;
    try {
      showCircuit(node, parseCircuit(source), false);
    } catch (e) {
      node.classList.add("circuit-error");
      node.textContent = `${e.message}\n\n${source.trim()}`;
    }
  });
}
