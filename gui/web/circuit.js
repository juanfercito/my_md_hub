// ============================================================
// circuit.js — Dibuja esquemas eléctricos sencillos a partir de texto.
// Es solo para documentar: no simula ni calcula nada.
//
// Cada línea es:  TIPO x1,y1 x2,y2 etiqueta      (tierra:  GND x,y)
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

function circuitToSvg(source) {
  const parts = parseCircuit(source);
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
    parts.map(drawPart).join("") + dots.join("") + "</svg>";
}

// Sustituye cada bloque marcado por su dibujo, o explica el error
function renderCircuits(root) {
  root.querySelectorAll(".circuit").forEach((node) => {
    try {
      node.innerHTML = circuitToSvg(node.textContent);
    } catch (e) {
      node.classList.add("circuit-error");
      node.textContent = `${e.message}\n\n${node.textContent.trim()}`;
    }
  });
}
