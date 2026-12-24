// Se ejecuta dentro del iframe aislado. Solo recibe texto y devuelve SVG.
let counter = 0;
let queue = Promise.resolve();

async function draw({ id, source, dark }) {
  try {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      htmlLabels: false,
      flowchart: { htmlLabels: false },
      theme: dark ? "dark" : "default",
    });
    const { svg } = await mermaid.render(`diagram-${++counter}`, source);

    // Como imagen, el SVG necesita un tamaño propio
    const holder = document.createElement("div");
    holder.innerHTML = svg;
    const root = holder.querySelector("svg");
    const [, , width, height] = root.getAttribute("viewBox").split(/\s+/).map(Number);
    root.setAttribute("width", width);
    root.setAttribute("height", height);
    root.style.maxWidth = "";

    parent.postMessage({ id, svg: new XMLSerializer().serializeToString(root) }, "*");
  } catch (e) {
    parent.postMessage({ id, error: String(e.message || e) }, "*");
  }
}

window.addEventListener("message", (event) => {
  if (event.source !== parent) return;
  queue = queue.then(() => draw(event.data)); // de uno en uno
});
window.addEventListener("load", () => parent.postMessage({ ready: true }, "*"));
