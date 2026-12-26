// Reúne los registros que entregan los estudiantes.
(function () {
  "use strict";
  const pedida = new URLSearchParams(location.search).get("semana");
  const M = window.Motor, semana = window.Semanas[Object.hasOwn(window.Semanas, pedida || "") ? pedida : "s01"], todos = semana.secciones.flatMap(s => s.ejercicios), sal = document.getElementById("salida");
  const el = (t, a, ...h) => { const n = document.createElement(t); for (const k in a || {}) k.startsWith("on") ? n.addEventListener(k.slice(2), a[k]) : n.setAttribute(k, a[k]); n.append(...h.flat()); return n; };
  const tabla = (cab, filas) => el("div", { class: "deslizable" }, el("table", { class: "tabla" }, el("thead", {}, el("tr", {}, cab.map(c => el("th", {}, c)))), el("tbody", {}, filas.map(f => el("tr", {}, f.map(c => el("td", {}, c)))))));

  document.getElementById("archivos").addEventListener("change", async e => {
    const porEst = {}, malos = [];
    for (const f of e.target.files) {
      try { const r = JSON.parse(await f.text()); if (!M.esRegistro(r)) throw 0; const y = porEst[r.estudiante]; if (!y || r.intentos.length > y.intentos.length) porEst[r.estudiante] = r; }
      catch { malos.push(f.name); }
    }
    const regs = Object.values(porEst).sort((a, b) => a.estudiante.localeCompare(b.estudiante));
    const errores = {};
    regs.forEach(r => r.intentos.filter(i => i.semana === semana.id && !i.correcto).forEach(i => {
      const k = i.ejercicio + "|" + i.error, x = (errores[k] = errores[k] || { i, est: new Set() }); x.est.add(r.estudiante);
    }));
    const lista = Object.values(errores).sort((a, b) => b.est.size - a.est.size).slice(0, 12), titulo = id => (todos.find(t => t.id === id) || { titulo: id }).titulo;
    sal.replaceChildren(
      el("p", {}, `${regs.length} estudiante${regs.length === 1 ? "" : "s"}.` + (malos.length ? ` No se pudieron leer: ${malos.join(", ")}.` : "")),
      ...(regs.length ? [
        el("h2", {}, "Errores más frecuentes"),
        lista.length ? tabla(["Ejercicio", "Explicación que recibió", "Tema", "Estudiantes"], lista.map(x => [titulo(x.i.ejercicio), x.i.mensaje || "", (semana.temas[x.i.tema] || [x.i.tema])[0], String(x.est.size)])) : el("p", {}, "Ningún error registrado."),
        el("h2", { style: "margin-top:1.6rem" }, "Avance por estudiante"),
        el("p", { class: "suave" }, "El número es la cantidad de intentos. En verde, los ejercicios resueltos. En rojo, los que siguen pendientes."),
        tabla(["Estudiante", ...todos.map(t => t.id)], regs.map(r => [r.estudiante, ...M.resumen(r, semana.id, todos).map(x => el("span", { class: x.resuelto ? "si" : "no", title: x.titulo }, x.intentos ? String(x.intentos) : ""))])),
        el("p", { class: "botones" }, el("button", { type: "button", onclick: () => { const a = el("a", { href: URL.createObjectURL(new Blob([M.csv(regs)], { type: "text/csv" })), download: `intentos_${semana.id}.csv` }); document.body.append(a); a.click(); a.remove(); } }, "Descargar todos los intentos para Excel")),
      ] : []));
  });
})();
