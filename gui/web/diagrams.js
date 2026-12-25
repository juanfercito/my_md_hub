// ============================================================
// diagrams.js — Diagramas y moléculas a través de iframes aislados.
//
// Mermaid y SmilesDrawer son código de terceros: se ejecutan sin acceso a esta
// página (ni, por tanto, a las funciones de Python) y su resultado se muestra
// como imagen, donde ningún script puede ejecutarse.
// ============================================================

const sandboxFrames = new Map();
let sandboxRequestId = 0;
const sandboxPending = new Map();

function getSandbox(page) {
  if (sandboxFrames.has(page)) return sandboxFrames.get(page);

  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts"); // nunca añadir allow-same-origin
  frame.className = "diagram-frame";
  frame.setAttribute("aria-hidden", "true");

  const ready = new Promise((resolve) => {
    window.addEventListener("message", (event) => {
      if (event.source !== frame.contentWindow || !event.data) return;
      if (event.data.ready) return resolve(frame);
      sandboxPending.get(event.data.id)?.(event.data);
      sandboxPending.delete(event.data.id);
    });
  });

  frame.src = page;
  document.body.appendChild(frame);
  sandboxFrames.set(page, ready);
  return ready;
}

// Pide el dibujo al marco y lo coloca en `target` como imagen
async function drawInSandbox(page, source, target, alt) {
  const frame = await getSandbox(page);
  const dark = isDarkEffective(document.documentElement.getAttribute("data-theme"));
  const id = ++sandboxRequestId;

  sandboxPending.set(id, ({ svg, error }) => {
    if (error) {
      target.classList.add("circuit-error");
      target.textContent = `${error}\n\n${source.trim()}`;
      return;
    }
    const image = document.createElement("img");
    image.alt = alt;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    target.replaceChildren(image);
  });
  frame.contentWindow.postMessage({ id, source, dark }, "*");
}

function renderDiagrams(root) {
  root.querySelectorAll(".diagram").forEach((node) => {
    drawInSandbox("sandbox/mermaid.html", node.textContent, node, "Diagrama");
  });

  // Moléculas: una por línea, "SMILES nombre opcional"
  root.querySelectorAll(".molecule").forEach((node) => {
    const lines = node.textContent.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//"));
    node.replaceChildren(...lines.map((line) => {
      const [smiles, ...words] = line.split(/\s+/);
      const name = words.join(" ");
      const figure = document.createElement("figure");
      const drawing = figure.appendChild(document.createElement("div"));
      if (name) figure.appendChild(document.createElement("figcaption")).textContent = name;
      drawInSandbox("sandbox/smiles.html", smiles, drawing, name || smiles);
      return figure;
    }));
  });
}
