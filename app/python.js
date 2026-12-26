// Python en un hilo aparte. Si un ciclo no termina, la página lo puede detener.
import { loadPyodide } from "./pyodide/pyodide.mjs";
let py;
const listo = (async () => {
  py = await loadPyodide({ indexURL: new URL("./pyodide/", self.location).href });
  py.runPython(await (await fetch(new URL("./revisor.py", self.location))).text());
  self.postMessage({ tipo: "listo" });
})().catch(e => self.postMessage({ tipo: "fallo", detalle: String(e) }));
self.onmessage = async ({ data }) => {
  await listo;
  if (!py) return;
  self.postMessage({ tipo: "inicio" });
  const revisar = py.globals.get("revisar");
  self.postMessage({ tipo: "resultado", r: JSON.parse(revisar(data.codigo, data.funcion, data.prueba)) });
  revisar.destroy();
};
