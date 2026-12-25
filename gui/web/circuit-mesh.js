// ============================================================
// circuit-mesh.js — Análisis de mallas y supermallas.
//
// Las mallas salen de la geometría del dibujo, así que este método exige que
// los tramos no se crucen ni se toquen fuera de sus extremos. El sistema se
// resuelve aparte y se contrasta con el análisis nodal.
// ============================================================

function isOpenElement(element, { omega, conducting }) {
  return element.type === "SW" || (element.type === "C" && !omega) ||
    (element.type === "D" && !conducting.has(element));
}

const orientation = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const within = (p, q, r) => orientation(p, q, r) === 0 &&
  r[0] >= Math.min(p[0], q[0]) && r[0] <= Math.max(p[0], q[0]) &&
  r[1] >= Math.min(p[1], q[1]) && r[1] <= Math.max(p[1], q[1]);

function checkPlanar(edges) {
  const fail = () => {
    throw new Error("Para el método de mallas los tramos no pueden cruzarse, solaparse ni unirse a mitad de otro: parte el cable en el punto de unión.");
  };
  edges.forEach((first, i) => edges.slice(i + 1).forEach((second) => {
    const [a, b] = first.points;
    const [c, d] = second.points;
    const same = (p, q) => p[0] === q[0] && p[1] === q[1];
    const shared = [c, d].filter((p) => same(p, a) || same(p, b));
    if (shared.length === 2) fail();
    if (shared.length === 1) {
      const other = same(c, shared[0]) ? d : c;
      const mine = same(a, shared[0]) ? b : a;
      if (within(a, b, other) || within(c, d, mine)) fail();
      return;
    }
    const crossing = orientation(a, b, c) * orientation(a, b, d) < 0 && orientation(c, d, a) * orientation(c, d, b) < 0;
    if (crossing || within(a, b, c) || within(a, b, d) || within(c, d, a) || within(c, d, b)) fail();
  }));
}

// Recorre las regiones cerradas del dibujo, todas en sentido horario
function findFaces(edges) {
  const key = (p) => `${p}`;
  const outgoing = new Map();
  const halves = [];
  edges.forEach((edge) => {
    const [p, q] = edge.points;
    const forward = { edge, d: 1, from: p, to: q };
    const backward = { edge, d: -1, from: q, to: p };
    forward.twin = backward;
    backward.twin = forward;
    [forward, backward].forEach((half) => {
      halves.push(half);
      const list = outgoing.get(key(half.from)) || [];
      list.push(half);
      outgoing.set(key(half.from), list);
    });
  });
  const angle = (h) => Math.atan2(h.to[1] - h.from[1], h.to[0] - h.from[0]);
  outgoing.forEach((list) => list.sort((a, b) => angle(a) - angle(b)));

  const faces = [];
  const visited = new Set();
  halves.forEach((start) => {
    if (visited.has(start)) return;
    const walk = [];
    for (let half = start; !visited.has(half);) {
      visited.add(half);
      walk.push(half);
      const list = outgoing.get(key(half.to));
      half = list[(list.indexOf(half.twin) - 1 + list.length) % list.length];
    }
    const area = walk.reduce((sum, h) => sum + h.from[0] * h.to[1] - h.to[0] * h.from[1], 0);
    if (area > 1e-6) faces.push(walk); // el contorno exterior sale con área negativa
  });
  // De arriba abajo y de izquierda a derecha: I1, I2, ...
  const corner = (walk, axis) => Math.min(...walk.map((h) => h.from[axis]));
  return faces.sort((a, b) => corner(a, 1) - corner(b, 1) || corner(a, 0) - corner(b, 0));
}

function meshAnalysis(parts, analysis) {
  const { omega, results } = analysis;
  const byPart = new Map(results.map((r) => [r.element.part, r]));

  const grounds = parts.filter((p) => p.type === "GND").map((p) => `${p.points[0]}`);
  if (new Set(grounds).size > 1) throw new Error("Para el método de mallas usa un solo símbolo de tierra y une el resto con cables.");

  const edges = parts.filter((p) => p.type !== "GND").map((part) => ({ part, points: part.points, result: byPart.get(part) }))
    .filter((e) => !(e.result && isOpenElement(e.result.element, analysis)) &&
      !(e.part.type === "SW" && !/cerrado/i.test(e.part.label)));
  checkPlanar(edges);

  const faces = findFaces(edges);
  if (!faces.length) throw new Error("No hay ninguna malla cerrada por la que circule corriente.");
  const faceOf = new Map();
  faces.forEach((walk, i) => walk.forEach((half) => faceOf.set(half, i)));

  const count = faces.length;
  const zeros = () => Array.from({ length: count }, () => cx(0));
  const phasor = (e) => {
    const angle = omega ? ((e.phase || 0) * Math.PI) / 180 : 0;
    return cx(e.value * Math.cos(angle), e.value * Math.sin(angle));
  };
  const name = (i) => `J_{${i + 1}}`; // J: no se confunde con las fuentes I

  // Las mallas que comparten una fuente de corriente forman una supermalla
  const groups = unionFind();
  faces.forEach((_, i) => groups.find(i));
  const constraints = [];
  const fixed = [];
  edges.filter((e) => e.part.type === "I").forEach((edge) => {
    const sides = faces.flatMap((walk, i) => walk.filter((h) => h.edge === edge).map((h) => ({ i, d: h.d })));
    const element = edge.result.element;
    if (!sides.length || (sides.length === 2 && sides[0].i === sides[1].i)) {
      throw new Error(`${element.name} no forma parte de ninguna malla.`);
    }
    const row = zeros();
    sides.forEach(({ i, d }) => { row[i] = cx(d); });
    const tex = sides.map(({ i, d }, k) => `${d < 0 ? "-" : k ? "+" : ""} ${name(i)}`).join(" ");
    constraints.push({ row, rhs: phasor(element), title: "Condición de la fuente de corriente",
      tex: `${tex} = ${latexName(element.name)}`, values: `${tex} = \\text{${formatPhasor(phasor(element), "A", omega)}}` });
    if (sides.length === 2) groups.union(sides[0].i, sides[1].i);
    else fixed.push(sides[0].i);
  });

  const members = new Map();
  faces.forEach((_, i) => members.set(groups.find(i), [...(members.get(groups.find(i)) || []), i]));
  const fixedGroups = new Set(fixed.map((i) => groups.find(i)));

  const loops = [];
  members.forEach((list, root) => {
    if (fixedGroups.has(root)) return; // su corriente ya la fija una fuente exterior
    const row = zeros();
    let rhs = cx(0);
    const symbols = [];
    const numbers = [];
    const push = (sign, symbol, number) => {
      symbols.push(`${sign < 0 ? "-" : symbols.length ? "+" : ""} ${symbol}`);
      numbers.push(`${sign < 0 ? "-" : numbers.length ? "+" : ""} ${number}`);
    };
    list.forEach((i) => faces[i].forEach((half) => {
      const element = half.edge.result?.element;
      if (!element || element.type === "I") return;
      const other = faceOf.get(half.twin);
      // Un elemento interior a la (super)malla se recorre dos veces y se anula
      if (other !== undefined && groups.find(other) === root) return;
      const current = other === undefined ? name(i) : `(${name(i)} - ${name(other)})`;

      if (element.type === "V") {
        const source = phasor(element);
        rhs = sub(rhs, mul(cx(half.d), source));
        push(half.d, latexName(element.name), `\\text{${formatPhasor(source, "V", omega)}}`);
        return;
      }
      let z = null;
      let symbol;
      const value = (unit) => `\\text{${formatNumber(element.value, unit)}}`;
      let number;
      if (element.type === "R") { z = cx(element.value); symbol = latexName(element.name); number = value("Ω"); }
      if (element.type === "L" && omega) { z = cx(0, omega * element.value); symbol = `j\\omega ${latexName(element.name)}`; number = `j\\omega\\,${value("H")}`; }
      if (element.type === "C") { z = cx(0, -1 / (omega * element.value)); symbol = `\\frac{1}{j\\omega ${latexName(element.name)}}`; number = `\\frac{1}{j\\omega\\,${value("F")}}`; }
      if (!z) return; // cable, bobina en DC o diodo que conduce
      row[i] = add(row[i], z);
      if (other !== undefined) row[other] = sub(row[other], z);
      push(1, `${symbol}\\,${current}`, `${number}\\,${current}`);
    }));
    const label = list.map(name).join(", ");
    loops.push({ row, rhs, title: list.length > 1 ? `LVK en la supermalla {${list.map((i) => `J${i + 1}`).join(", ")}}` : `LVK en la malla ${list[0] + 1}`,
      tex: `${symbols.join(" ") || "0"} = 0`, values: `${numbers.join(" ") || "0"} = 0`, label });
  });

  const equations = [...constraints, ...loops];
  const currents = equations.length === count ? solveLinear(equations.map((e) => e.row), equations.map((e) => e.rhs)) : null;
  if (!currents) throw new Error("Las mallas no tienen solución única: revisa cables en paralelo o fuentes en conflicto.");

  // Contraste con el análisis nodal
  edges.filter((e) => e.result).forEach((edge) => {
    let total = cx(0);
    faces.forEach((walk, i) => walk.forEach((h) => { if (h.edge === edge) total = add(total, mul(cx(h.d), currents[i])); }));
    if (abs(sub(total, edge.result.i)) > 1e-6 * (1 + abs(edge.result.i))) {
      throw new Error("El resultado por mallas no coincide con el nodal; revisa las uniones del dibujo.");
    }
  });

  // Posición de cada corriente dentro de su malla, para rotular el dibujo
  const centers = faces.map((walk) => [0, 1].map((axis) => {
    const values = walk.map((h) => h.from[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  }));
  return { equations, currents, centers };
}
