// ============================================================
// circuit-solve.js — Cálculo de circuitos lineales (DC y AC senoidal).
//
// Análisis nodal modificado. Convenio pasivo en todos los elementos:
// v = V(punto 1) − V(punto 2) e i va del punto 1 al punto 2, de modo que
// P > 0 significa que el elemento absorbe potencia. En AC las magnitudes
// son fasores en valor eficaz (rms).
// ============================================================

const cx = (re, im = 0) => ({ re, im });
const add = (a, b) => cx(a.re + b.re, a.im + b.im);
const sub = (a, b) => cx(a.re - b.re, a.im - b.im);
const mul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const abs = (a) => Math.hypot(a.re, a.im);

const PREFIXES = { p: 1e-12, n: 1e-9, u: 1e-6, "µ": 1e-6, "μ": 1e-6, m: 1e-3, "": 1, k: 1e3, M: 1e6, G: 1e9 };
const UNITS = { R: ["Ω", "ohm", "Ohm"], C: ["F"], L: ["H"], V: ["V"], I: ["A"] };

// "R1 = 4,7 kΩ" → { name: "R1", value: 4700, phase: 0 }
function readValue(part, fallbackName) {
  const equals = part.label.indexOf("=");
  const name = equals >= 0 ? part.label.slice(0, equals).trim() : "";
  const text = part.label.slice(equals + 1).trim();
  const match = text.match(/^(-?\d+(?:[.,]\d+)?)\s*([pnuµμmkMG]?)\s*(Ω|ohm|Ohm|F|H|V|A)?\s*(?:[∠<]\s*(-?\d+(?:[.,]\d+)?)\s*°?)?$/);
  const number = (s) => parseFloat(s.replace(",", "."));
  if (!match || (match[3] && !UNITS[part.type].includes(match[3]))) {
    throw new Error(`Falta un valor válido para ${name || part.label || fallbackName} (ejemplo: ${fallbackName} = 10 ${UNITS[part.type][0]})`);
  }
  const value = number(match[1]) * PREFIXES[match[2]];
  if ("RCL".includes(part.type) && !(value > 0)) throw new Error(`${name || fallbackName} debe ser mayor que cero`);
  return { name: name || fallbackName, value, phase: match[4] ? number(match[4]) : 0 };
}

function unionFind() {
  const parent = new Map();
  const find = (k) => {
    if (!parent.has(k)) parent.set(k, k);
    if (parent.get(k) !== k) parent.set(k, find(parent.get(k)));
    return parent.get(k);
  };
  return { find, union: (a, b) => parent.set(find(a), find(b)) };
}

function solveLinear(matrix, rhs) {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (abs(a[r][col]) > abs(a[pivot][col])) pivot = r;
    if (abs(a[pivot][col]) < 1e-15) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    for (let r = col + 1; r < n; r++) {
      const factor = div(a[r][col], a[col][col]);
      for (let c = col; c <= n; c++) a[r][c] = sub(a[r][c], mul(factor, a[col][c]));
    }
  }
  const x = new Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let sum = a[r][n];
    for (let c = r + 1; c < n; c++) sum = sub(sum, mul(a[r][c], x[c]));
    x[r] = div(sum, a[r][r]);
  }
  return x;
}

// Conecta los puntos unidos por cables y da nombre a los nodos
function buildNetwork(parts) {
  const joined = unionFind();
  const key = (p) => `${p}`;
  const grounds = [];
  parts.forEach((part) => {
    part.points.forEach((p) => joined.find(key(p)));
    if (part.type === "GND") grounds.push(key(part.points[0]));
    const closed = part.type === "SW" && /cerrado/i.test(part.label);
    if (part.type === "W" || closed) joined.union(key(part.points[0]), key(part.points[1]));
  });
  grounds.forEach((g) => joined.union(g, grounds[0]));

  const counters = {};
  const elements = [];
  parts.forEach((part) => {
    if (["W", "GND"].includes(part.type) || (part.type === "SW" && /cerrado/i.test(part.label))) return;
    counters[part.type] = (counters[part.type] || 0) + 1;
    const fallback = `${part.type}${counters[part.type]}`;
    const values = "RCLVI".includes(part.type) ? readValue(part, fallback)
      : { name: part.label.split(/[\s=]/)[0] || fallback };
    elements.push({ part, type: part.type, ...values, a: joined.find(key(part.points[0])), b: joined.find(key(part.points[1])) });
  });
  if (!elements.length) throw new Error("No hay componentes que calcular.");

  const source = elements.find((e) => e.type === "V");
  const reference = grounds.length ? joined.find(grounds[0]) : source ? source.b : elements[0].b;
  const names = new Map([[reference, "0"]]);
  elements.forEach((e) => [e.a, e.b].forEach((n) => { if (!names.has(n)) names.set(n, `N${names.size}`); }));

  // Un punto de cada nodo, para rotularlo en el dibujo
  const labels = new Map();
  parts.forEach((part) => part.points.forEach((p) => {
    const name = names.get(joined.find(key(p)));
    if (name && !labels.has(name)) labels.set(name, p);
  }));

  return { elements, reference, names, labels };
}

function solveState({ elements, reference, names }, omega, conducting) {
  const nodes = [...names.keys()].filter((n) => n !== reference);
  const index = new Map(nodes.map((n, i) => [n, i]));
  const dc = omega === 0;
  // Elementos que fijan una tensión y cuya corriente es una incógnita más
  const branches = elements.filter((e) => e.type === "V" || (e.type === "L" && dc) || (e.type === "D" && conducting.has(e)));
  const size = nodes.length + branches.length;
  const m = Array.from({ length: size }, () => Array.from({ length: size }, () => cx(0)));
  const rhs = Array.from({ length: size }, () => cx(0));
  const stamp = (r, c, value) => { if (r !== undefined && c !== undefined) m[r][c] = add(m[r][c], value); };

  const admittance = (e) => {
    if (e.type === "R") return cx(1 / e.value);
    if (e.type === "C" && !dc) return cx(0, omega * e.value);
    if (e.type === "L" && !dc) return cx(0, -1 / (omega * e.value));
    return null;
  };
  const phasor = (e) => {
    const angle = dc ? 0 : ((e.phase || 0) * Math.PI) / 180;
    return cx(e.value * Math.cos(angle), e.value * Math.sin(angle));
  };

  nodes.forEach((n, i) => stamp(i, i, cx(1e-12))); // evita nodos sin referencia
  elements.forEach((e) => {
    const [a, b] = [index.get(e.a), index.get(e.b)];
    const y = admittance(e);
    if (y) {
      stamp(a, a, y); stamp(b, b, y);
      stamp(a, b, sub(cx(0), y)); stamp(b, a, sub(cx(0), y));
    }
    if (e.type === "I") {
      if (a !== undefined) rhs[a] = sub(rhs[a], phasor(e));
      if (b !== undefined) rhs[b] = add(rhs[b], phasor(e));
    }
  });
  branches.forEach((e, k) => {
    const row = nodes.length + k;
    const [a, b] = [index.get(e.a), index.get(e.b)];
    stamp(a, row, cx(1)); stamp(row, a, cx(1));
    stamp(b, row, cx(-1)); stamp(row, b, cx(-1));
    if (e.type === "V") rhs[row] = phasor(e);
  });

  const x = solveLinear(m, rhs);
  if (!x || x.some((v) => !Number.isFinite(v.re + v.im) || abs(v) > 1e9)) return null;

  const voltage = (n) => (n === reference ? cx(0) : x[index.get(n)]);
  const results = elements.map((e) => {
    const v = sub(voltage(e.a), voltage(e.b));
    const k = branches.indexOf(e);
    let i = cx(0);
    if (k >= 0) i = x[nodes.length + k];
    else if (e.type === "I") i = phasor(e);
    else if (admittance(e)) i = mul(admittance(e), v);
    return { element: e, v, i, s: mul(v, cx(i.re, -i.im)) };
  });
  return { results, voltages: nodes.map((n) => [names.get(n), voltage(n)]), branches };
}

function analyzeCircuit(parts, frequency = 0) {
  const network = buildNetwork(parts);
  const omega = 2 * Math.PI * frequency;
  const diodes = network.elements.filter((e) => e.type === "D");
  if (diodes.length && omega) throw new Error("Los diodos solo se calculan en DC.");
  if (diodes.length > 8) throw new Error("Se admiten como máximo 8 diodos.");

  // Diodo ideal: se prueban los estados hasta hallar uno coherente
  for (let mask = 0; mask < 1 << diodes.length; mask++) {
    const conducting = new Set(diodes.filter((_, i) => mask & (1 << i)));
    const state = solveState(network, omega, conducting);
    if (!state) continue;
    const coherent = state.results.every(({ element, v, i }) =>
      element.type !== "D" || (conducting.has(element) ? i.re >= -1e-9 : v.re <= 1e-9));
    if (coherent) return { ...network, ...state, omega, frequency, conducting };
  }
  throw new Error("No se puede resolver: revisa cortocircuitos, fuentes en conflicto o fuentes de corriente sin camino.");
}

// ---- Texto de resultados ----

function formatNumber(x, unit) {
  if (Math.abs(x) < 1e-9) return `0 ${unit}`;
  const scales = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"]];
  const [factor, prefix] = scales.find(([f]) => Math.abs(x) >= f * 0.9995) || scales[scales.length - 1];
  return `${parseFloat((x / factor).toPrecision(4))} ${prefix}${unit}`;
}

function formatPhasor(z, unit, omega) {
  if (!omega) return formatNumber(z.re, unit);
  const angle = abs(z) < 1e-9 ? 0 : (Math.atan2(z.im, z.re) * 180) / Math.PI;
  return `${formatNumber(abs(z), unit)} ∠ ${parseFloat(angle.toFixed(2))}°`;
}

function describeEffect({ element, v, i, s }, { omega, conducting }) {
  if (element.type === "D") return conducting.has(element) ? "conduce" : "bloqueado (polarización inversa)";
  if (element.type === "SW") return "abierto";
  if (element.type === "C" && !omega) return "en DC no pasa corriente (cargado)";
  if (element.type === "L" && !omega) return "en DC se comporta como cable";
  if (abs(i) < 1e-9) return "sin corriente";
  if (element.type === "C") return "la corriente adelanta 90° a la tensión";
  if (element.type === "L") return "la corriente atrasa 90° a la tensión";
  return s.re > 0 ? "absorbe potencia" : "entrega potencia";
}

function latexName(name) {
  const clean = name.replace(/[\\{}$%&#^~_]/g, "");
  const match = clean.match(/^([A-Za-z]+)(\d+)$/);
  return match ? `${match[1]}_{${match[2]}}` : `\\mathrm{${clean}}`;
}

// Ecuaciones de LCK por nodo, agrupando en supernodos cuando hay fuentes entre nodos
function nodalEquations({ elements, reference, names, branches, omega }) {
  const groups = unionFind();
  names.forEach((_, n) => groups.find(n));
  branches.forEach((e) => groups.union(e.a, e.b));
  const node = (n) => (n === reference ? "0" : `V_{${names.get(n)}}`);
  const drop = (a, b) => (b === reference ? node(a) : a === reference ? `(-${node(b)})` : `(${node(a)} - ${node(b)})`);
  const constraint = (e) => {
    const left = e.b === reference ? node(e.a) : e.a === reference ? `-${node(e.b)}` : `${node(e.a)} - ${node(e.b)}`;
    return `${left} = ${e.type === "V" ? latexName(e.name) : "0"} \\quad (\\text{por } ${latexName(e.name)})`;
  };

  const equations = branches.map((e) => ({ title: "Condición", tex: constraint(e) }));
  const members = new Map();
  names.forEach((name, n) => {
    const root = groups.find(n);
    members.set(root, [...(members.get(root) || []), n]);
  });

  members.forEach((list, root) => {
    if (root === groups.find(reference)) return; // tensiones ya fijadas
    const inside = new Set(list);
    let tex = "";
    let values = "";
    elements.forEach((e) => {
      if (branches.includes(e) || inside.has(e.a) === inside.has(e.b)) return;
      if (e.type === "C" && !omega) return;
      const [from, to] = inside.has(e.a) ? [e.a, e.b] : [e.b, e.a];
      let sign = "+";
      const value = (unit) => `\\text{${formatNumber(e.value, unit)}}`;
      let term;
      let number;
      if (e.type === "R") {
        term = `\\frac{${drop(from, to)}}{${latexName(e.name)}}`;
        number = `\\frac{${drop(from, to)}}{${value("Ω")}}`;
      } else if (e.type === "C") {
        term = `j\\omega ${latexName(e.name)}\\,${drop(from, to)}`;
        number = `j\\omega\\,${value("F")}\\,${drop(from, to)}`;
      } else if (e.type === "L") {
        term = `\\frac{${drop(from, to)}}{j\\omega ${latexName(e.name)}}`;
        number = `\\frac{${drop(from, to)}}{j\\omega\\,${value("H")}}`;
      } else if (e.type === "I") {
        term = latexName(e.name);
        number = value("A");
        sign = from === e.a ? "+" : "-";
      } else return;
      const prefix = tex || sign === "-" ? ` ${sign} ` : "";
      tex += prefix + term;
      values += prefix + number;
    });
    const label = list.map((n) => names.get(n)).join(", ");
    equations.push({ title: list.length > 1 ? `LCK en el supernodo {${label}}` : `LCK en ${label}`,
      tex: `${tex || "0"} = 0`, values: `${values || "0"} = 0` });
  });
  return equations;
}

// Un lazo independiente por cada elemento que no está en el árbol de expansión
function loopEquations({ results, names, reference, omega }) {
  const tree = new Map([[reference, null]]);
  const used = new Set();
  const queue = [reference];
  while (queue.length) {
    const node = queue.shift();
    results.forEach((r) => {
      const { a, b } = r.element;
      const next = a === node ? b : b === node ? a : null;
      if (next === null || tree.has(next)) return;
      tree.set(next, { from: node, r });
      used.add(r);
      queue.push(next);
    });
  }
  const pathToRoot = (n) => {
    const path = [];
    while (tree.get(n)) { path.push({ r: tree.get(n).r, start: n, end: tree.get(n).from }); n = tree.get(n).from; }
    return path;
  };

  return results.filter((r) => !used.has(r) && tree.has(r.element.a)).map((closing, index) => {
    const { a, b } = closing.element;
    const down = pathToRoot(b);
    const up = pathToRoot(a);
    while (down.length && up.length && down[down.length - 1].r === up[up.length - 1].r) { down.pop(); up.pop(); }
    const walk = [{ r: closing, start: a }, ...down, ...up.reverse().map((s) => ({ r: s.r, start: s.end }))];

    const terms = walk.map(({ r, start }) => ({ sign: start === r.element.a ? 1 : -1, r }));
    const symbols = terms.map(({ sign, r }, i) => `${sign < 0 ? "-" : i ? "+" : ""} V_{${latexName(r.element.name)}}`).join(" ");
    const values = terms.map(({ sign, r }) => `(${formatPhasor(cx(sign * r.v.re, sign * r.v.im), "V", omega)})`).join(" + ");
    return { title: `Lazo ${index + 1}`, tex: `${symbols} = 0`, text: `${values} = 0` };
  });
}
