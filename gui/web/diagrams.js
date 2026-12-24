// ============================================================
// diagrams.js — Diagramas Mermaid a través de un iframe aislado.
//
// Mermaid es código de terceros: se ejecuta sin acceso a esta página (ni, por
// tanto, a las funciones de Python) y su resultado se muestra como imagen,
// donde ningún script puede ejecutarse.
// ============================================================

let diagramFrame = null;
let diagramRequestId = 0;
const diagramPending = new Map();

function getDiagramFrame() {
  if (diagramFrame) return diagramFrame;

  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts"); // nunca añadir allow-same-origin
  frame.className = "diagram-frame";
  frame.setAttribute("aria-hidden", "true");

  diagramFrame = new Promise((resolve) => {
    window.addEventListener("message", (event) => {
      if (event.source !== frame.contentWindow || !event.data) return;
      if (event.data.ready) return resolve(frame);
      diagramPending.get(event.data.id)?.(event.data);
      diagramPending.delete(event.data.id);
    });
  });

  frame.src = "sandbox/mermaid.html";
  document.body.appendChild(frame);
  return diagramFrame;
}

async function renderDiagrams(root) {
  const nodes = [...root.querySelectorAll(".diagram")];
  if (!nodes.length) return;

  const frame = await getDiagramFrame();
  const dark = isDarkEffective(document.documentElement.getAttribute("data-theme"));

  nodes.forEach((node) => {
    const source = node.textContent;
    const id = ++diagramRequestId;
    diagramPending.set(id, ({ svg, error }) => {
      if (error) {
        node.classList.add("circuit-error");
        node.textContent = `${error}\n\n${source.trim()}`;
        return;
      }
      const image = document.createElement("img");
      image.alt = "Diagrama";
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      node.replaceChildren(image);
    });
    frame.contentWindow.postMessage({ id, source, dark }, "*");
  });
}
