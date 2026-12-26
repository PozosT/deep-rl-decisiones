// Paneles interactivos del libro y de las diapositivas.
// Se colocan con <div class="explora" data-panel="NOMBRE"></div>.
(function () {
  "use strict";
  const U = window.Unidad, NS = "http://www.w3.org/2000/svg";
  const AZUL = "#1f4e79", ROJO = "#c0392b", VERDE = "#2f855a", OCRE = "#b7791f", GRIS = "#6b7785";
  const num = (x, d) => x.toFixed(d === undefined ? 2 : d).replace("-", "−").replace(".", ",");

  function el(tipo, atr, hijos) {
    const n = document.createElement(tipo);
    for (const k in atr || {}) k === "texto" ? (n.textContent = atr[k]) : n.setAttribute(k, atr[k]);
    (hijos || []).forEach(h => n.append(h));
    return n;
  }
  function s(tipo, atr, texto) {
    const n = document.createElementNS(NS, tipo);
    for (const k in atr) n.setAttribute(k, atr[k]);
    if (texto !== undefined) n.textContent = texto;
    return n;
  }
  function lienzo(an, al, titulo) {
    const g = s("svg", { viewBox: `0 0 ${an} ${al}`, role: "img", "aria-label": titulo });
    g.style.width = "100%"; g.style.maxWidth = document.querySelector(".reveal") ? "none" : an + "px"; g.style.height = "auto";
    return g;
  }
  let serie = 0;
  function deslizador(rotulo, min, max, paso, valor, alCambiar, formato) {
    const id = "d" + (++serie), sal = el("output", { for: id, texto: (formato || String)(valor) });
    const e = el("input", { type: "range", id, min, max, step: paso, value: valor });
    e.addEventListener("input", () => { sal.textContent = (formato || String)(+e.value); alCambiar(+e.value); });
    const caja = el("div", { class: "control" }, [el("label", { for: id, texto: rotulo }), e, sal]);
    caja.fijar = (v, tope) => { if (tope !== undefined) e.max = tope; e.value = v; sal.textContent = (formato || String)(+e.value); return +e.value; };
    return caja;
  }

  // Mapa de estados: filas = camas ocupadas (0 abajo), columnas = pacientes en espera.
  function mapa(datos, op) {
    const L = 30, x0 = 46, y0 = 12, n = datos.length, m = datos[0].length, an = x0 + L * m + 8, al = y0 + L * n + 42;
    const g = lienzo(an, al, op.titulo), max = op.max || Math.max(...datos.flat()) || 1;
    for (let o = 0; o < n; o++) for (let w = 0; w < m; w++) {
      const v = datos[o][w], q = Math.min(v / max, 1), x = x0 + w * L, y = y0 + (n - 1 - o) * L;
      const c = [[238, 243, 248], [31, 78, 121]].reduce((a, b) => a.map((z, i) => Math.round(z + (b[i] - z) * q)));
      const r = s("rect", { x, y, width: L - 1.5, height: L - 1.5, fill: `rgb(${c})` });
      const t = s("text", { x: x + L / 2 - 1, y: y + L / 2 + 4, "text-anchor": "middle", "font-size": op.chico ? 10 : 12.5,
                            fill: q > 0.45 ? "#fff" : "#1f2933" }, op.formato ? op.formato(v) : v);
      t.style.pointerEvents = "none";
      g.append(r, t);
      if (op.marca && op.marca(o, w)) g.append(s("rect", { x: x + 1, y: y + 1, width: L - 3.5, height: L - 3.5, fill: "none", stroke: ROJO, "stroke-width": 2.2 }));
      if (op.elegido && op.elegido[0] === o && op.elegido[1] === w)
        g.append(s("rect", { x: x - .5, y: y - .5, width: L - .5, height: L - .5, fill: "none", stroke: OCRE, "stroke-width": 3.5 }));
      if (op.clic) { r.style.cursor = "pointer"; r.addEventListener("click", () => op.clic(o, w)); }
    }
    for (let o = 0; o < n; o++) g.append(s("text", { x: x0 - 7, y: y0 + (n - 1 - o) * L + L / 2 + 4, "text-anchor": "end", "font-size": 11.5, fill: GRIS }, o));
    for (let w = 0; w < m; w++) g.append(s("text", { x: x0 + w * L + L / 2 - 1, y: y0 + n * L + 14, "text-anchor": "middle", "font-size": 11.5, fill: GRIS }, w));
    g.append(s("text", { x: x0 + m * L / 2, y: al - 6, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Pacientes en espera"));
    g.append(s("text", { x: 12, y: y0 + n * L / 2, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933", transform: `rotate(-90 12 ${y0 + n * L / 2})` }, "Camas ocupadas"));
    return g;
  }

  const paneles = {};

  // 1. Costo de cada decisión: solo hoy, o hoy más el futuro.
  paneles.decision = function (caja) {
    const op = U.optimo(), m = op.m, est = { o: 7, w: 5, fut: caja.dataset.futuro === "si" };
    const graf = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const cO = deslizador("Camas ocupadas", 0, 10, 1, 7, v => { est.o = v; pintar(); });
    const cW = deslizador("Pacientes en espera", 0, 10, 1, 5, v => { est.w = v; pintar(); });
    const chk = el("input", { type: "checkbox", id: "fut" + (++serie) }); chk.checked = est.fut;
    chk.addEventListener("change", () => { est.fut = chk.checked; pintar(); });
    const controles = el("div", { class: "controles" }, [cO, cW]);
    if (caja.dataset.futuro !== "no") controles.append(el("div", { class: "control casilla" }, [chk, el("label", { for: chk.id, texto: "Sumar el costo futuro" })]));
    caja.append(controles, graf, lee);
    function pintar() {
      const as = Array.from({ length: Math.min(est.w, 10 - est.o) + 1 }, (_, a) => a);
      const filas = as.map(a => {
        const y = est.o + a, z = est.w - a;
        return { a, e: z, r: m.R[y], l: m.Lw[z], f: est.fut ? m.p.gamma * op.F[y][z] : 0 };
      });
      filas.forEach(f => (f.total = f.e + f.r + f.l + f.f));
      const min = Math.min(...filas.map(f => f.total)), mejor = filas.find(f => f.total < min + 1e-9);
      const AL = 30, an = 640, x0 = 92, al = filas.length * AL + 34, g = lienzo(an, al, "Costo esperado de cada decisión");
      // Con el futuro, los totales son grandes y parecidos: se dibuja lo que cada opción cuesta de más.
      const val = f => est.fut ? f.total - min : f.total, tope = Math.max(...filas.map(val), 1), esc = v => v / tope * (an - x0 - 92);
      filas.forEach((f, i) => {
        const y = i * AL + 6;
        g.append(s("text", { x: x0 - 8, y: y + 15, "text-anchor": "end", "font-size": 13, fill: "#1f2933", "font-weight": f === mejor ? 700 : 400 }, "Admitir " + f.a));
        let x = x0;
        const piezas = est.fut ? [[val(f), f === mejor ? VERDE : AZUL]] : [[f.e, AZUL], [f.r, ROJO], [f.l, OCRE]];
        piezas.forEach(([v, c]) => { const an2 = esc(v); if (an2 > .3) g.append(s("rect", { x, y, width: an2, height: 21, fill: c })); x += an2; });
        g.append(s("text", { x: x + 6, y: y + 15, "font-size": 12.5, fill: "#1f2933", "font-weight": f === mejor ? 700 : 400 },
                   est.fut ? (f === mejor ? "la mejor" : "+" + num(val(f))) : num(f.total)));
      });
      const yl = filas.length * AL + 24;
      if (est.fut) g.append(s("text", { x: x0, y: yl, "font-size": 12, fill: GRIS }, "Costo adicional, en días de espera, frente a la mejor decisión"));
      else [["espera", AZUL], ["remisión", ROJO], ["lista llena", OCRE]].forEach(([t, c], i) => {
        g.append(s("rect", { x: x0 + i * 110, y: yl - 10, width: 11, height: 11, fill: c }), s("text", { x: x0 + 16 + i * 110, y: yl, "font-size": 12, fill: GRIS }, t));
      });
      graf.replaceChildren(g);
      lee.textContent = est.fut
        ? `Con el costo de hoy y el futuro, conviene admitir a ${mejor.a}. El costo descontado desde este estado es ${num(min)}.`
        : `Con el costo de hoy solamente, conviene admitir a ${mejor.a}, con un costo esperado de ${num(min)}.`;
    }
    pintar();
  };

  // 2. Iteración de valor barrido por barrido.
  paneles.iteracion = function (caja) {
    const m = U.modelo(), fin = U.optimo(), K = 100, hist = [];
    let V = U.matriz(11, 11, 0);
    for (let k = 0; k < K; k++) { const r = U.barrido(m, V); hist.push(r); V = r.V; }
    const g1 = el("div"), g2 = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const c = deslizador("Barridos", 1, K, 1, 1, pintar);
    caja.append(el("div", { class: "controles" }, [c]), el("div", { class: "dos" }, [
      el("div", {}, [el("p", { class: "rotulo", texto: "Cuántos admitir según ese barrido" }), g1]),
      el("div", {}, [el("p", { class: "rotulo", texto: "Costo descontado estimado" }), g2])]), lee);
    function pintar(k) {
      const h = hist[k - 1]; let dif = 0;
      h.pi.forEach((f, o) => f.forEach((a, w) => { if (a !== fin.pi[o][w]) dif++; }));
      g1.replaceChildren(mapa(h.pi, { titulo: "Política", max: 8, marca: (o, w) => h.pi[o][w] !== fin.pi[o][w] }));
      g2.replaceChildren(mapa(h.V, { titulo: "Valor", max: 128, chico: true, formato: v => v.toFixed(0) }));
      lee.textContent = `Tras ${k} barrido${k > 1 ? "s" : ""}, ${dif === 0 ? "la política ya es la óptima" : dif + " estados tienen una decisión distinta de la óptima (en rojo)"}. ` +
        `En el estado (7, 5) el costo estimado es ${num(h.V[7][5])} y el exacto es ${num(fin.V[7][5])}. El último barrido cambió algún valor en ${num(h.cambio, h.cambio < .1 ? 4 : 2)}.`;
    }
    pintar(1);
  };

  // 3. Sensibilidad de la política óptima a los costos y a la demanda.
  paneles.sensibilidad = function (caja) {
    const est = { cRemision: 15, urg: 1 }, base = U.optimo();
    const g = el("div"), tabla = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    caja.append(el("div", { class: "controles" }, [
      deslizador("Costo de remitir una urgencia", 1, 60, 1, 15, v => { est.cRemision = v; pintar(); }),
      deslizador("Urgencias por día", 0.2, 3, 0.1, 1, v => { est.urg = v; pintar(); }, v => num(v, 1))]),
      el("div", { class: "dos" }, [el("div", {}, [el("p", { class: "rotulo", texto: "Política óptima" }), g]), tabla]), lee);
    function pintar() {
      const op = U.optimo(est, 1e-5); let dif = 0;
      op.pi.forEach((f, o) => f.forEach((a, w) => { if (a !== base.pi[o][w]) dif++; }));
      g.replaceChildren(mapa(op.pi, { titulo: "Política óptima", max: 8, marca: (o, w) => op.pi[o][w] !== base.pi[o][w] }));
      const c0 = U.costoDiario(op.m, op.pi);
      const filas = [["Óptima", c0]].concat([0, 1, 2, 3].map(r => [`Reservar ${r}`, U.costoDiario(op.m, U.reserva(op.m, r))]), [["Miope", U.costoDiario(op.m, U.miope(op.m))]]);
      const cuerpo = el("tbody"); filas.forEach(([n, c]) => cuerpo.append(el("tr", {}, [el("td", { texto: n }), el("td", { texto: num(c) }), el("td", { texto: n === "Óptima" ? "" : "+" + num(100 * (c / c0 - 1), 1) + " %" })])));
      tabla.replaceChildren(el("p", { class: "rotulo", texto: "Costo promedio por día" }),
        el("table", {}, [el("thead", {}, [el("tr", {}, ["Regla", "Costo", "Exceso"].map(t => el("th", { texto: t })))]), cuerpo]));
      lee.textContent = dif === 0 ? "Con estos parámetros la política es la del caso base." : `La decisión cambia en ${dif} de los 121 estados frente al caso base (en rojo).`;
    }
    pintar();
  };

  // 4. Tres reglas frente al mismo escenario.
  paneles.simulacion = function (caja) {
    const op = U.optimo(), reglas = [["Óptima", op.pi, VERDE], ["Sin reserva", U.reserva(op.m, 0), ROJO], ["Miope", U.miope(op.m), OCRE]];
    let semilla = 1; const dias = 120, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const b = el("button", { type: "button", texto: "Otro escenario" });
    b.addEventListener("click", () => { semilla++; pintar(); });
    caja.append(el("div", { class: "controles" }, [b]), g, lee);
    function pintar() {
      const esc = U.escenario({}, dias, semilla), tr = reglas.map(r => U.simular({}, r[1], esc));
      const an = 680, al = 260, x0 = 44, y0 = 12, xd = 118, h = al - y0 - 34, tope = Math.max(...tr.map(t => t[dias - 1].acum)) * 1.05;
      const X = t => x0 + t / dias * (an - x0 - xd), Y = v => y0 + h - v / tope * h, svg = lienzo(an, al, "Costo acumulado");
      const paso = [10, 20, 50, 100, 200].find(p => tope / p <= 6) || 500;
      for (let v = 0; v <= tope; v += paso) svg.append(s("line", { x1: x0, x2: an - xd, y1: Y(v), y2: Y(v), stroke: "#e3e8ee" }), s("text", { x: x0 - 6, y: Y(v) + 4, "text-anchor": "end", "font-size": 11.5, fill: GRIS }, v));
      [0, 30, 60, 90, 120].forEach(t => svg.append(s("text", { x: X(t), y: y0 + h + 16, "text-anchor": "middle", "font-size": 11.5, fill: GRIS }, t)));
      svg.append(s("text", { x: X(60), y: al - 3, "text-anchor": "middle", "font-size": 12.5 }, "Día"));
      const fin = tr.map((t, i) => ({ i, y: Y(t[dias - 1].acum) })).sort((a, c) => a.y - c.y);
      for (let k = 1; k < fin.length; k++) fin[k].y = Math.max(fin[k].y, fin[k - 1].y + 15);
      const exceso = fin[2].y - (y0 + h); if (exceso > 0) fin.forEach(f => (f.y -= exceso));
      tr.forEach((t, i) => svg.append(s("path", { d: "M" + X(0) + "," + Y(0) + t.map((d, k) => `L${X(k + 1)},${Y(d.acum)}`).join(""), fill: "none", stroke: reglas[i][2], "stroke-width": 2 })));
      fin.forEach(f => svg.append(s("text", { x: an - xd + 6, y: f.y + 4, "font-size": 12, fill: reglas[f.i][2], "font-weight": 700 }, `${reglas[f.i][0]}`)));
      g.replaceChildren(svg);
      lee.textContent = `Escenario ${semilla}. Costo acumulado en ${dias} días: ` + tr.map((t, i) => `${reglas[i][0].toLowerCase()} ${num(t[dias - 1].acum, 0)}`).join(", ") + ". Las tres políticas reciben las mismas urgencias y los mismos programados.";
    }
    pintar();
  };

  function montar() {
    document.querySelectorAll("[data-panel]").forEach(c => {
      if (c.dataset.listo || !paneles[c.dataset.panel]) return;
      c.dataset.listo = "1"; paneles[c.dataset.panel](c);
    });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", montar) : montar();
})();
