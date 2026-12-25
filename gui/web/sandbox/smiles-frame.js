// Se ejecuta dentro del iframe aislado. Recibe una notación SMILES y devuelve SVG.
let queue = Promise.resolve();

function draw({ id, source, dark }) {
  return new Promise((done) => {
    const reply = (message) => { parent.postMessage({ id, ...message }, "*"); done(); };
    const fail = () => reply({ error: "SMILES no válido: revisa paréntesis, anillos y símbolos." });

    SmilesDrawer.parse(source, (tree) => {
      try {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        document.body.replaceChildren(svg);
        new SmilesDrawer.SvgDrawer({ padding: 10 }).draw(tree, svg, dark ? "dark" : "light", false);

        // Como imagen, el SVG necesita un tamaño propio
        const [, , width, height] = svg.getAttribute("viewBox").split(/\s+/).map(Number);
        svg.setAttribute("width", width);
        svg.setAttribute("height", height);
        svg.removeAttribute("style");
        reply({ svg: new XMLSerializer().serializeToString(svg) });
      } catch (e) {
        fail(e);
      }
    }, fail);
  });
}

window.addEventListener("message", (event) => {
  if (event.source !== parent) return;
  queue = queue.then(() => draw(event.data)); // de una en una
});
window.addEventListener("load", () => parent.postMessage({ ready: true }, "*"));
