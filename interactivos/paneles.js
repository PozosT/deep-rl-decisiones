// Paneles interactivos del libro y de las diapositivas.
// Se colocan con <div class="explora" data-panel="NOMBRE"></div>.
(function () {
  "use strict";
  const U = window.Unidad, NS = "http://www.w3.org/2000/svg";
  const AZUL = "#1f4e79", ROJO = "#c0392b", VERDE = "#2f855a", OCRE = "#b7791f", GRIS = "#6b7785";
  const num = (x, d) => x.toFixed(d === undefined ? 2 : d).replace(/^-(0(\.0+)?)$/, "$1").replace("-", "−").replace(".", ",").replace(/^(\D*\d+)/, a => a.replace(/\B(?=(\d{3})+$)/g, "."));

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

  // Ejes con cuadrícula. X e Y convierten datos en posiciones; marcas son pares [valor, texto].
  function ejes(g, op) {
    const { x0, x1, y0, y1, X, Y } = op;
    op.my.forEach(([v, t]) => g.append(s("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: "#e3e8ee" }), s("text", { x: x0 - 6, y: Y(v) + 4, "text-anchor": "end", "font-size": 12, fill: GRIS }, t)));
    op.mx.forEach(([v, t]) => g.append(s("text", { x: X(v), y: y1 + 17, "text-anchor": "middle", "font-size": 12, fill: GRIS }, t)));
    g.append(s("text", { x: (x0 + x1) / 2, y: y1 + 35, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, op.rx),
             s("text", { x: 12, y: (y0 + y1) / 2, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933", transform: `rotate(-90 12 ${(y0 + y1) / 2})` }, op.ry));
  }
  const miles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const boton = (texto, al) => { const b = el("button", { type: "button", texto }); b.addEventListener("click", al); return b; };

  // 5. Q-learning paso a paso en el servicio de dos estados (semana 2).
  paneles.actualizacion = function (caja) {
    const A = window.Aprendizaje, X = A.SERVICIO.exacto; let semilla = 1, alfa = .5, eps = .2, e, filas;
    const tab = el("div"), cuenta = el("p", { class: "lectura-panel", "aria-live": "polite" }), sist = { T: "Tranquilo", C: "Congestionado" };
    const nom = f => f.s === "T" ? "seguir" : ["seguir", "refuerzo"][f.a];
    const empezar = () => { e = A.servicio(semilla, alfa, eps); filas = []; pintar(); };
    const correr = k => { for (let i = 0; i < k; i++) filas.push(Object.assign(e.paso(), { q: [e.q.T[0], e.q.C[0], e.q.C[1]] })); pintar(); };
    caja.append(el("div", { class: "controles" }, [boton("Un día", () => correr(1)), boton("100 días", () => correr(100)), boton("Empezar de nuevo", () => { semilla++; empezar(); }),
      deslizador("Paso α", .05, 1, .05, alfa, v => { alfa = v; empezar(); }, num), deslizador("Exploración ε", 0, 1, .1, eps, v => { eps = v; empezar(); }, v => num(v, 1))]), cuenta, tab);
    function pintar() {
      const u = filas[filas.length - 1], n = filas.length;
      cuenta.textContent = u ? `Día ${miles(n)}. ${sist[u.s]}, ${nom(u)}${u.explora ? " (explorando)" : ""}. Objetivo: ${u.c} + 0,8 × ${num(u.sig)} = ${num(u.objetivo)}. Nuevo valor: ${num(u.antes)} + ${num(alfa)} × (${num(u.objetivo)} − ${num(u.antes)}) = ${num(u.nuevo)}.`
        : "La tabla empieza en cero y el servicio amanece congestionado. Pulse «Un día».";
      const t = el("table"); t.append(el("tr", {}, ["Día", "Estado", "Decisión", "Costo", "Mañana", "q(T, seguir)", "q(C, seguir)", "q(C, refuerzo)"].map(x => el("th", { texto: x }))));
      filas.slice(-5).forEach((f, i, v) => { const k = f.s === "T" ? 0 : 1 + f.a;
        t.append(el("tr", {}, [miles(n - v.length + i + 1), sist[f.s], nom(f), f.c, sist[f.s2]].map(x => el("td", { texto: x })).concat(f.q.map((x, j) => { const d = el("td", { texto: num(x) }); if (j === k) { d.style.fontWeight = 700; d.style.color = ROJO; } return d; })))); });
      t.append(el("tr", {}, ["", "Valor exacto", "", "", "", num(X.T[0]), num(X.C[0]), num(X.C[1])].map(x => { const d = el("td", { texto: x }); d.style.color = GRIS; return d; })));
      tab.replaceChildren(t);
    }
    empezar();
  };

  // 6. Monte Carlo y TD(0) con el mismo registro (semana 2).
  paneles.estimacion = function (caja) {
    const A = window.Aprendizaje, m = U.modelo(), pi = U.reserva(m, 1), exacto = 59.56; let semilla = 1, anos = 10, w = .6;
    const g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    caja.append(el("div", { class: "controles" }, [deslizador("Años de registro", 2, 40, 2, anos, v => { anos = v; pintar(); }),
      deslizador("Exponente del paso de TD(0)", .5, 1, .1, w, v => { w = v; pintar(); }, v => num(v, 1)), boton("Otro registro", () => { semilla++; pintar(); })]), g, lee);
    function pintar() {
      const D = anos * 365, r = A.evaluar({}, pi, D, semilla, [7, 5], w), an = 700, x0 = 48, x1 = an - 110, y0 = 12, y1 = 218;
      const X = d => x0 + d / D * (x1 - x0), Y = v => y1 - Math.max(0, Math.min(v, 120)) / 120 * (y1 - y0), svg = lienzo(an, 258, "Estimaciones de v(7, 5)");
      const salto = Math.ceil(anos / 6 / 2) * 2;
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [0, 30, 60, 90, 120].map(v => [v, v]), mx: Array.from({ length: Math.floor(anos / salto) + 1 }, (_, k) => [k * salto * 365, k * salto]), rx: "Años de operación", ry: "Estimación de v(7, 5)" });
      svg.append(s("line", { x1: x0, x2: x1, y1: Y(exacto), y2: Y(exacto), stroke: GRIS, "stroke-dasharray": "6 5", "stroke-width": 1.6 }));
      const cada = Math.ceil(D / 600), linea = (d, col) => { let p = "", ini = true; d.forEach((v, t) => { if (v !== null && t % cada === 0) { p += (ini ? "M" : "L") + X(t).toFixed(1) + "," + Y(v).toFixed(1); ini = false; } }); svg.append(s("path", { d: p, fill: "none", stroke: col, "stroke-width": 2 })); };
      linea(r.mc, OCRE); linea(r.td, AZUL);
      const mc = r.mc[r.mc.length - 1], td = r.td[r.td.length - 1];
      const rot = [["Exacto", exacto, GRIS], ["Monte Carlo", mc === null ? 5 : mc, OCRE], ["TD(0)", td, AZUL]].map(([t, v, c]) => ({ t, c, y: Y(v) })).sort((a, b) => a.y - b.y);
      for (let k = 1; k < 3; k++) rot[k].y = Math.max(rot[k].y, rot[k - 1].y + 15);
      rot.forEach(q => svg.append(s("text", { x: x1 + 6, y: q.y + 4, "font-size": 12.5, "font-weight": 700, fill: q.c }, q.t)));
      g.replaceChildren(svg);
      lee.textContent = `Registro ${semilla}. En ${anos} años la unidad amaneció ${r.visitas} veces en (7, 5). Monte Carlo estima ${mc === null ? "nada todavía" : num(mc, 1)} y TD(0) estima ${num(td, 1)}. El valor exacto es 59,6.`;
    }
    pintar();
  };

  // 7. Q-learning en la unidad de 10 camas frente al óptimo (semana 2).
  paneles.qlearning = function (caja) {
    const A = window.Aprendizaje, op = U.optimo(), m = op.m, regla = U.costoDiario(m, U.reserva(m, 1)), opt = U.costoDiario(m, op.pi);
    let semilla = 1, eps = .1, w = .6, q, traza; const TOPE = 1e6;
    const izq = el("div"), der = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const empezar = () => { q = A.qLearning({}, { semilla }); traza = []; hasta(1000); };
    const siguiente = () => { const d = traza[traza.length - 1].dias; return [2000, 5000, 1e4, 2e4, 5e4, 1e5, 2e5, 3e5, 5e5, 7e5, 1e6].find(x => x > d) || TOPE; };
    function hasta(d) { const ya = traza.length ? traza[traza.length - 1].dias : 0; if (d <= ya) return; const r = q.avanzar(d - ya, eps, w), pi = q.politica(); traza.push({ dias: d, pagado: r.pagado, costo: U.costoDiario(m, pi), pi }); pintar(); }
    let cola = null; const todo = () => { clearTimeout(cola); const u = traza[traza.length - 1].dias; if (u < TOPE) { hasta(siguiente()); cola = setTimeout(todo, 60); } };
    const reiniciar = () => { clearTimeout(cola); empezar(); };
    caja.append(el("div", { class: "controles" }, [boton("Más días", () => hasta(siguiente())), boton("Hasta un millón", todo), boton("Otra semilla", () => { semilla++; reiniciar(); }),
      deslizador("Exploración ε", 0, 1, .05, eps, v => { eps = v; reiniciar(); }, num), deslizador("Exponente del paso", .5, 1, .1, w, v => { w = v; reiniciar(); }, v => num(v, 1))]), el("div", { class: "dos" }, [izq, der]), lee);
    function pintar() {
      const u = traza[traza.length - 1], an = 470, x0 = 50, x1 = an - 20, y0 = 12, y1 = 300, X = d => x0 + (Math.log10(d) - 3) / 3 * (x1 - x0), Y = c => y1 - (Math.min(c, 4.5) - 1.5) / 3 * (y1 - y0), svg = lienzo(an, 342, "Costo por día de la política aprendida");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [1.5, 2, 2.5, 3, 3.5, 4, 4.5].map(v => [v, num(v, 1)]), mx: [1000, 1e4, 1e5, 1e6].map(v => [v, miles(v)]), rx: "Días simulados (escala logarítmica)", ry: "Costo por día" });
      [[regla, OCRE, "Dejar una cama libre", -6], [opt, VERDE, "Óptima", 15]].forEach(([v, c, t, dy]) => svg.append(s("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: c, "stroke-width": 1.8, "stroke-dasharray": "6 4" }), s("text", { x: x0 + 6, y: Y(v) + dy, "font-size": 12, "font-weight": 700, fill: c }, t)));
      svg.append(s("path", { d: "M" + traza.map(t => X(t.dias) + "," + Y(t.costo)).join("L"), fill: "none", stroke: AZUL, "stroke-width": 2.2 }));
      traza.forEach(t => svg.append(s("circle", { cx: X(t.dias), cy: Y(t.costo), r: 3.6, fill: AZUL })));
      izq.replaceChildren(el("p", { class: "rotulo", texto: "Costo por día de la política aprendida" }), svg);
      let dif = 0; const marca = (o, z) => u.pi[o][z] !== op.pi[o][z]; u.pi.forEach((f, o) => f.forEach((_, z) => (dif += marca(o, z))));
      der.replaceChildren(el("p", { class: "rotulo", texto: "Admisiones aprendidas; en rojo, distintas de la óptima" }), mapa(u.pi, { titulo: "Política aprendida", max: 8, marca }));
      lee.textContent = `Semilla ${semilla}, ${miles(u.dias)} días (${u.dias < 3650 ? num(u.dias / 365, 1) : miles(Math.round(u.dias / 365))} años). La política aprendida cuesta ${num(u.costo)} por día, y mientras se aprendía se pagó en promedio ${num(u.pagado)}. Difiere de la óptima en ${dif} de 121 estados.`;
    }
    empezar();
  };

  // 8. Suma de dos neuronas ReLU ajustada a mano (semana 3).
  paneles.neuronas = function (caja) {
    const op = U.optimo(), pts = Array.from({ length: 20 }, (_, n) => [n, Math.min(...op.V.flatMap((f, o) => f.filter((_, w) => o + w === n)))]);
    const e = { c: 27, a1: 2, k1: 4, a2: 3, k2: 10 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const d = (t, k, a, b, p, dec) => deslizador(t, a, b, p, e[k], v => { e[k] = v; pintar(); }, v => num(v, dec));
    caja.append(el("div", { class: "controles" }, [d("Nivel c", "c", 20, 40, 1, 0), d("Peso v₁", "a1", 0, 10, .5, 1), d("Quiebre 1", "k1", 0, 19, 1, 0), d("Peso v₂", "a2", 0, 10, .5, 1), d("Quiebre 2", "k2", 0, 19, 1, 0)]), g, lee);
    function pintar() {
      const f = n => e.c + e.a1 * Math.max(n - e.k1, 0) + e.a2 * Math.max(n - e.k2, 0), an = 640, x0 = 48, x1 = an - 20, y0 = 12, y1 = 250, X = n => x0 + n / 19 * (x1 - x0), Y = v => y1 - Math.max(0, Math.min(v, 140)) / 140 * (y1 - y0), svg = lienzo(an, 290, "Ajuste con dos neuronas");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [0, 20, 40, 60, 80, 100, 120, 140].map(v => [v, v]), mx: [0, 3, 6, 9, 12, 15, 18].map(v => [v, v]), rx: "Pacientes en total, hospitalizados y en espera", ry: "Valor" });
      svg.append(s("path", { d: "M" + Array.from({ length: 20 }, (_, n) => X(n) + "," + Y(f(n))).join("L"), fill: "none", stroke: AZUL, "stroke-width": 2.4 }));
      pts.forEach(([n, v]) => svg.append(s("circle", { cx: X(n), cy: Y(v), r: 4, fill: OCRE })));
      g.replaceChildren(svg);
      lee.textContent = `Predicción: ${num(e.c, 0)} + ${num(e.a1, 1)} · max(n − ${e.k1}, 0) + ${num(e.a2, 1)} · max(n − ${e.k2}, 0). Error (raíz del cuadrático medio): ${num(Math.sqrt(pts.reduce((a, [n, v]) => a + (f(n) - v) ** 2, 0) / pts.length))}. Los puntos son los valores exactos.`;
    }
    pintar();
  };

  // 9. Descenso de gradiente con un solo peso (semana 3).
  paneles.tasa = function (caja) {
    let eta = .2; const g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), L = t => ((t - 2) ** 2 + (2 * t - 6) ** 2) / 4;
    caja.append(el("div", { class: "controles" }, [deslizador("Tasa de aprendizaje η", .05, .95, .05, eta, v => { eta = v; pintar(); }, num)]), g, lee);
    function pintar() {
      const th = [1]; for (let k = 0; k < 12; k++) th.push(th[k] - eta * (2.5 * th[k] - 7));
      const an = 640, x0 = 48, x1 = an - 20, y0 = 12, y1 = 240, X = t => x0 + (Math.max(-2, Math.min(t, 8)) + 2) / 10 * (x1 - x0), Y = v => y1 - Math.min(v, 14) / 14 * (y1 - y0), svg = lienzo(an, 280, "Pérdida y pasos del descenso");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [0, 2, 4, 6, 8, 10, 12, 14].map(v => [v, v]), mx: [-2, 0, 2, 4, 6, 8].map(v => [v, String(v).replace("-", "−")]), rx: "Peso θ", ry: "Pérdida" });
      const curva = Array.from({ length: 101 }, (_, i) => i / 10 - 2).filter(t => L(t) <= 14); svg.append(s("path", { d: "M" + curva.map(t => X(t) + "," + Y(L(t))).join("L"), fill: "none", stroke: GRIS, "stroke-width": 1.8 }));
      const vis = th.findIndex(t => t < -2 || t > 8 || L(t) > 14), q = vis < 0 ? th : th.slice(0, vis); svg.append(s("path", { d: "M" + q.map(t => X(t) + "," + Y(L(t))).join("L"), fill: "none", stroke: ROJO, "stroke-width": 1.5 }));
      q.forEach(t => svg.append(s("circle", { cx: X(t), cy: Y(L(t)), r: 4.2, fill: ROJO }))); g.replaceChildren(svg);
      lee.textContent = `Pasos: ${th.slice(0, 5).map(t => num(t)).join("; ")}… Después de 12 pasos, θ = ${num(th[12])}. El mínimo está en 2,8. ` + (Math.abs(1 - 2.5 * eta) < 1 - 1e-9 ? `La distancia al mínimo se multiplica por ${num(Math.abs(1 - 2.5 * eta), 3)} en cada paso.` : "El descenso no converge, porque η no es menor que 0,8.");
    }
    pintar();
  };

  // 10. Entrenamiento de una red en el navegador (semana 3).
  paneles.entrenamiento = function (caja) {
    const R = window.Red, op = { exactos: caja.dataset.datos !== "retornos", n: 40, anos: 10, ancho: 16, semilla: 1, capas: 2, act: "relu", tasa: .01 }, elige = "seleccion" in caja.dataset; let p, h, cola = null;
    const izq = el("div"), der = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const medir = () => { const r = p.medir(); r.pasos = h.length ? h.at(-1).pasos + 25 : 0; h.push(r); };
    const empezar = () => { clearTimeout(cola); p = R.problema(op); h = []; medir(); pintar(); };
    const correr = fin => { clearTimeout(cola); const f = () => { for (let i = 0; i < (fin - h.at(-1).pasos > 200 ? 4 : 1) && h.at(-1).pasos < fin; i++) { p.avanzar(25, op.exactos ? op.tasa : .005); medir(); } pintar(); if (h.at(-1).pasos < fin) cola = setTimeout(f, 30); }; f(); };
    const lista = (texto, pares, cambio) => { const c = el("select", { "aria-label": texto }, pares.map(([v, t]) => el("option", { value: v, texto: t }))); c.addEventListener("change", () => { cambio(c.value); empezar(); }); return el("div", { class: "control" }, [el("span", { texto }), c]); };
    caja.append(el("div", { class: "controles" }, [boton("25 pasos", () => correr(h.at(-1).pasos + 25)), boton("Hasta 1.000 pasos", () => correr(1000)), boton("Otra semilla", () => { op.semilla++; empezar(); }),
      op.exactos ? deslizador("Estados para entrenar", 10, 100, 10, op.n, v => { op.n = v; empezar(); }) : deslizador("Años de registro", 5, 40, 5, op.anos, v => { op.anos = v; empezar(); }),
      deslizador("Neuronas por capa", 2, 32, 2, op.ancho, v => { op.ancho = v; empezar(); })].concat(elige ? [deslizador("Capas ocultas", 1, 4, 1, op.capas, v => { op.capas = v; empezar(); }),
        lista("Activación", [["relu", "ReLU"], ["tanh", "Tangente hiperbólica"], ["sigmoide", "Sigmoide"], ["ninguna", "Ninguna"]], v => (op.act = v)), lista("Tasa", [[.01, "0,01"], [.001, "0,001"], [.03, "0,03"]], v => (op.tasa = +v))] : [])), el("div", { class: "dos" }, [izq, der]), lee);
    function pintar() {
      const u = h.at(-1), an = 470, x0 = 50, x1 = an - 20, y0 = 12, y1 = 300, tope = op.exactos ? 25 : 35, fin = Math.max(1000, u.pasos), X = k => x0 + k / fin * (x1 - x0), Y = v => y1 - Math.min(v, tope) / tope * (y1 - y0), svg = lienzo(an, 342, "Error durante el entrenamiento");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: Array.from({ length: tope / 5 + 1 }, (_, i) => [5 * i, 5 * i]), mx: [0, .25, .5, .75, 1].map(v => [v * fin, miles(Math.round(v * fin))]), rx: "Pasos de entrenamiento", ry: "Error (raíz del cuadrático medio)" });
      const lin = [["ent", GRIS, "Entrenamiento"], ["val", ROJO, op.exactos ? "Estados no usados" : "Validación"]].concat(op.exactos ? [] : [["real", AZUL, "Frente al valor exacto"]]);
      lin.forEach(([c, col, t], i) => { svg.append(s("path", { d: "M" + h.map(r => X(r.pasos) + "," + Y(r[c])).join("L"), fill: "none", stroke: col, "stroke-width": 2 })); svg.append(s("text", { x: x1 - 8, y: (op.exactos ? 30 : 100) + 17 * i, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: col }, `${t}: ${num(u[c], 1)}`)); });
      izq.replaceChildren(el("p", { class: "rotulo", texto: "Error durante el entrenamiento" }), svg);
      const E = U.matriz(11, 11, 0), us = new Set(p.usados); u.v.forEach((x, k) => (E[Math.floor(k / 11)][k % 11] = Math.abs(x - p.meta[k])));
      der.replaceChildren(el("p", { class: "rotulo", texto: op.exactos ? "Error absoluto; en rojo, estados de entrenamiento" : "Error absoluto; en rojo, estados con datos" }), mapa(E, { titulo: "Error absoluto por estado", max: op.exactos ? 10 : 40, formato: v => num(v, v < 9.95 ? 1 : 0), chico: true, marca: (o, w) => us.has(o * 11 + w) }));
      const mejor = h.reduce((a, r) => r.val < a.val ? r : a), costo = v => num(U.costoDiario(p.m, R.decidir(p.m, v)));
      lee.textContent = `Semilla ${op.semilla}, ${miles(u.pasos)} pasos. ` + (elige ? `La red tiene ${miles(R.parametros(p.red))} parámetros. ` : "") + `La política que se obtiene con estos valores cuesta ${costo(u.v)} por día.` + (op.exactos ? ` La óptima cuesta 1,84.` : ` El menor error de validación ocurrió en el paso ${miles(mejor.pasos)}, y con esa red la política cuesta ${costo(mejor.v)}. La regla de una cama cuesta 1,92.`);
    }
    empezar();
  };

  // 11. TD(0) con un solo parámetro y dos procedencias de los datos (semana 4).
  paneles.parametro = function (caja) {
    const op = { semilla: 1, inicio: 1, pasos: 3000, alfa: .002, propios: 0, copia: 0 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    caja.append(el("div", { class: "controles" }, [deslizador("Días de operación entre los datos", 0, 1, .1, op.propios, v => { op.propios = v; pintar(); }, v => num(100 * v, 0) + " %"),
      deslizador("Paso α", .0005, .005, .0005, op.alfa, v => { op.alfa = v; pintar(); }, v => num(v, 4)),
      deslizador("Días entre copias del parámetro", 0, 200, 20, op.copia, v => { op.copia = v; pintar(); }, v => v ? v : "sin copia"), boton("Otra semilla", () => { op.semilla++; pintar(); })]), g, lee);
    function pintar() {
      const r = window.QRed.parametro(op), an = 640, x0 = 60, x1 = an - 20, y0 = 12, y1 = 240, tope = 40, X = t => x0 + t / op.pasos * (x1 - x0), Y = v => y1 - v / tope * (y1 - y0), svg = lienzo(an, 280, "Parámetro durante el entrenamiento");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [0, 10, 20, 30, 40].map(v => [v, v]), mx: [0, 1000, 2000, 3000].map(v => [v, miles(v)]), rx: "Transiciones", ry: "Parámetro θ" });
      svg.append(s("line", { x1: x0, x2: x1, y1: Y(4.14), y2: Y(4.14), stroke: VERDE, "stroke-width": 1.8, "stroke-dasharray": "6 4" }), s("text", { x: x1 - 4, y: Y(4.14) + 16, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: VERDE }, "Límite con los datos de operación, 4,14"));
      const sale = r.th.findIndex(v => v > tope), q = (sale < 0 ? r.th : r.th.slice(0, sale)).map((v, t) => [t, Math.max(v, 0)]).filter((_, t) => t % 5 === 0);
      if (q.length) svg.append(s("path", { d: "M" + q.map(([t, v]) => X(t).toFixed(1) + "," + Y(v).toFixed(1)).join("L"), fill: "none", stroke: sale < 0 ? AZUL : ROJO, "stroke-width": 2 }));
      g.replaceChildren(svg); const fin = r.th.at(-1);
      lee.textContent = `Promedio de x(0,95x′ − x) en los datos: ${num(r.tendencia, 1)}. ` + (r.tendencia > 0 ? "Es positivo, y el parámetro crece sin límite. " : "Es negativo, y el parámetro se queda cerca de un valor. ") + `Después de ${miles(op.pasos)} transiciones θ = ${fin > 1000 ? miles(Math.round(fin)) : num(fin, 1)}` + (sale < 0 ? "." : `, y salió de la gráfica en la transición ${miles(sale)}.`);
    }
    pintar();
  };

  // 12. Q-learning con una red en la unidad (semana 4).
  paneles.qred = function (caja) {
    const op = U.optimo(), m = op.m, regla = U.costoDiario(m, U.reserva(m, 1)), opt = U.costoDiario(m, op.pi), TOPE = 20000, CADA = 500; let semilla = 1, memoria = false, copia = false, q, h, cola = null;
    const izq = el("div"), der = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), idM = "m" + (++serie), idC = "c" + (++serie);
    const medir = () => { const r = q.medir(); r.costo = U.costoDiario(m, r.pi); h.push(r); };
    const empezar = () => { clearTimeout(cola); q = window.QRed.qRed({ semilla, memoria: memoria ? 20000 : 0, copia: copia ? 500 : 0 }); h = []; medir(); pintar(); };
    const correr = fin => { clearTimeout(cola); const f = () => { q.avanzar(CADA); medir(); pintar(); if (h.at(-1).dias < Math.min(fin, TOPE)) cola = setTimeout(f, 20); }; if (h.at(-1).dias < TOPE) f(); };
    const casilla = (id, texto, cambio) => { const c = el("input", { type: "checkbox", id }); c.addEventListener("change", () => { cambio(c.checked); empezar(); }); return el("div", { class: "control casilla" }, [c, el("label", { for: id, texto })]); };
    caja.append(el("div", { class: "controles" }, [boton("500 días", () => correr(h.at(-1).dias + CADA)), boton("Hasta 20.000 días", () => correr(TOPE)), boton("Otra semilla", () => { semilla++; empezar(); }),
      casilla(idM, "Memoria de 20.000 transiciones", v => (memoria = v)), casilla(idC, "Red objetivo, copia cada 500 días", v => (copia = v))]), el("div", { class: "dos" }, [izq, der]), lee);
    function pintar() {
      const u = h.at(-1), an = 470, x0 = 50, x1 = an - 20, y0 = 12, y1 = 300, X = d => x0 + d / TOPE * (x1 - x0), Y = c => y1 - (Math.min(c, 5) - 1.5) / 3.5 * (y1 - y0), svg = lienzo(an, 342, "Costo por día de la política de la red");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [1.5, 2, 3, 4, 5].map(v => [v, num(v, 1)]), mx: [0, 5000, 1e4, 15000, 2e4].map(v => [v, miles(v)]), rx: "Días simulados", ry: "Costo por día" });
      [[regla, OCRE, `Dejar una cama libre, ${num(regla)}`, 26], [opt, VERDE, `Óptima, ${num(opt)}`, 43]].forEach(([v, c, t, y]) => svg.append(s("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: c, "stroke-width": 1.8, "stroke-dasharray": "6 4" }), s("text", { x: x1 - 6, y, "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: c }, t)));
      svg.append(s("path", { d: "M" + h.map(t => X(t.dias) + "," + Y(t.costo)).join("L"), fill: "none", stroke: AZUL, "stroke-width": 2 })); h.forEach(t => svg.append(s("circle", { cx: X(t.dias), cy: Y(t.costo), r: 2.6, fill: AZUL })));
      izq.replaceChildren(el("p", { class: "rotulo", texto: "Costo por día de la política de la red" }), svg);
      let dif = 0; const marca = (o, w) => u.pi[o][w] !== op.pi[o][w]; u.pi.forEach((f, o) => f.forEach((_, w) => (dif += marca(o, w))));
      der.replaceChildren(el("p", { class: "rotulo", texto: "Admisiones; en rojo, distintas de la óptima" }), mapa(u.pi, { titulo: "Política de la red", max: 8, marca }));
      const cola10 = h.slice(-10).map(t => t.costo), v = h.slice(-10).map(t => t.v[82]);
      lee.textContent = `Semilla ${semilla}, ${miles(u.dias)} días. La política cuesta ${num(u.costo)} por día y difiere de la óptima en ${dif} estados. La red estima ${num(u.v[82], 0)} en (7, 5), donde el valor óptimo es 56.` + (h.length > 10 ? ` En los últimos 5.000 días el costo estuvo entre ${num(Math.min(...cola10))} y ${num(Math.max(...cola10))}, y la estimación, entre ${num(Math.min(...v), 0)} y ${num(Math.max(...v), 0)}.` : "");
    }
    empezar();
  };

  // 13. Intervalos de la mejora con números comunes o distintos (semana 5).
  paneles.comparar = function (caja) {
    const C = window.Comparar, op = { rival: "red", anos: 5, comunes: false, semilla: 1 }, VECES = 20, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const nombres = { red: "Red", sin: "Sin reserva", dos: "Dos camas libres" }, idC = "n" + (++serie), chk = el("input", { type: "checkbox", id: idC }), sel = el("select", { "aria-label": "Política que se compara con la regla de una cama" }, Object.keys(nombres).map(k => el("option", { value: k, texto: nombres[k] })));
    chk.addEventListener("change", () => { op.comunes = chk.checked; pintar(); }); sel.addEventListener("change", () => { op.rival = sel.value; pintar(); });
    caja.append(el("div", { class: "controles" }, [el("div", { class: "control" }, [el("span", { texto: "Comparar con la regla" }), sel]), deslizador("Años de cada experimento", 2, 40, 1, op.anos, v => { op.anos = v; pintar(); }),
      el("div", { class: "control casilla" }, [chk, el("label", { for: idC, texto: "Las mismas llegadas y altas" })]), boton("Otra semilla", () => { op.semilla++; pintar(); })]), g, lee);
    function pintar() {
      const real = C.exacto("regla") - C.exacto(op.rival), E = C.experimentos(op.rival, op.anos, VECES, op.semilla, op.comunes);
      const an = 680, x0 = 20, x1 = an - 20, y0 = 26, y1 = 236, X = v => x0 + (Math.max(-1.2, Math.min(1.2, v)) + 1.2) / 2.4 * (x1 - x0), svg = lienzo(an, 280, "Intervalos de la mejora frente a la regla de una cama");
      [-1, -.5, 0, .5, 1].forEach(v => svg.append(s("line", { x1: X(v), x2: X(v), y1: y0, y2: y1, stroke: v ? "#e3e8ee" : "#6b7785", "stroke-width": v ? 1 : 1.6 }), s("text", { x: X(v), y: y1 + 17, "text-anchor": "middle", "font-size": 12, fill: GRIS }, num(v, 1))));
      svg.append(s("line", { x1: X(real), x2: X(real), y1: y0 - 6, y2: y1, stroke: VERDE, "stroke-width": 2, "stroke-dasharray": "6 4" }), s("text", { x: X(real) + (real < 0 ? -6 : 6), y: y0 - 10, "text-anchor": real < 0 ? "end" : "start", "font-size": 12.5, "font-weight": 700, fill: VERDE }, "Mejora exacta, " + num(real)),
        s("text", { x: (x0 + x1) / 2, y: y1 + 36, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Mejora por día frente a la regla de una cama"));
      E.forEach((r, i) => { const y = y0 + (i + .5) * (y1 - y0) / VECES, c = r.bajo > 0 ? AZUL : r.alto < 0 ? ROJO : "#9aa5b1"; svg.append(s("line", { x1: X(r.bajo), x2: X(r.alto), y1: y, y2: y, stroke: c, "stroke-width": 3 }), s("circle", { cx: X(r.media), cy: y, r: 3.4, fill: c })); });
      g.replaceChildren(svg);
      const mejor = E.filter(r => r.bajo > 0).length, peor = E.filter(r => r.alto < 0).length, cubre = E.filter(r => r.bajo <= real && real <= r.alto).length, medio = E.reduce((a, r) => a + (r.alto - r.bajo) / 2, 0) / VECES;
      lee.textContent = `De ${VECES} experimentos, en ${mejor} la otra política resulta mejor que la regla (azul), en ${peor} resulta peor (rojo) y en ${VECES - mejor - peor} no se puede concluir (gris). El intervalo mide en promedio ±${num(medio)}, y ${cubre} de los ${VECES} contienen la mejora exacta.`;
    }
    pintar();
  };

  // 14. Costo de los meses y CVaR (semana 5).
  paneles.riesgo = function (caja) {
    const C = window.Comparar, op = { otra: "red", nivel: .95 }, MESES = 6000, nombres = { red: "Red", sin: "Sin reserva", dos: "Dos camas libres" }, datos = {}, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const sel = el("select", { "aria-label": "Política que se compara" }, Object.keys(nombres).map(k => el("option", { value: k, texto: nombres[k] }))); sel.addEventListener("change", () => { op.otra = sel.value; pintar(); });
    const de = k => datos[k] || (datos[k] = C.simular([C.POLITICAS[k]], MESES, 30, 3, true)[0]);
    caja.append(el("div", { class: "controles" }, [el("div", { class: "control" }, [el("span", { texto: "Comparar la regla con" }), sel]), deslizador("Meses más costosos", .01, .5, .01, .05, v => { op.nivel = 1 - v; pintar(); }, v => num(100 * v, 0) + " %")]), g, lee);
    function pintar() {
      const an = 680, x0 = 30, x1 = an - 20, TOPE = 340, X = v => x0 + Math.min(v, TOPE) / TOPE * (x1 - x0), svg = lienzo(an, 316, "Costo de un mes con cada política"), r = {};
      [["regla", "Regla de una cama", OCRE, 130], [op.otra, nombres[op.otra], AZUL, 270]].forEach(([k, t, c, base]) => {
        const x = de(k), h = new Array(TOPE / 10).fill(0); x.forEach(v => h[Math.min(Math.floor(v / 10), h.length - 1)]++); const q = r[k] = C.cola(x, op.nivel); q.media = x.reduce((a, b) => a + b, 0) / MESES;
        h.forEach((n, i) => svg.append(s("rect", { x: X(i * 10) + .5, width: X(10) - X(0) - 1, y: base - n / MESES * 640, height: n / MESES * 640, fill: c, opacity: (i + 1) * 10 > q.cuantil ? 1 : .35 })));
        svg.append(s("line", { x1: x0, x2: x1, y1: base, y2: base, stroke: "#9aa5b1" }), s("line", { x1: X(q.cvar), x2: X(q.cvar), y1: base - 62, y2: base, stroke: ROJO, "stroke-width": 2.2 }), s("text", { x: X(q.cvar) + 5, y: base - 50, "font-size": 12.5, "font-weight": 700, fill: ROJO }, "CVaR " + num(q.cvar, 0)), s("text", { x: x1, y: base - 88, "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: c }, t));
      });
      [0, 50, 100, 150, 200, 250, 300].forEach(v => svg.append(s("text", { x: X(v), y: 287, "text-anchor": "middle", "font-size": 12, fill: GRIS }, v))); svg.append(s("text", { x: (x0 + x1) / 2, y: 307, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Costo de un mes de 30 días"));
      g.replaceChildren(svg); const a = r.regla, b = r[op.otra], p = num(100 * (1 - op.nivel), 0);
      lee.textContent = `Con ${miles(MESES)} meses simulados, el costo medio de un mes es ${num(a.media, 1)} con la regla y ${num(b.media, 1)} con la otra política. En el ${p} % de los meses más costosos los promedios son ${num(a.cvar, 1)} y ${num(b.cvar, 1)}.`;
    }
    pintar();
  };

  // 15. Menor de varias estimaciones y dos estimaciones independientes (semana 6).
  paneles.minimo = function (caja) {
    const S = window.Sesgo, op = { n: 10, sd: 3, paso: 0, semilla: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    caja.append(el("div", { class: "controles" }, [deslizador("Decisiones", 1, 21, 1, op.n, v => { op.n = v; pintar(); }), deslizador("Desviación del error", 0, 6, .5, op.sd, v => { op.sd = v; pintar(); }, v => num(v, 1)),
      deslizador("Diferencia de costo entre decisiones seguidas", 0, 5, .5, op.paso, v => { op.paso = v; pintar(); }, v => num(v, 1)), boton("Otra semilla", () => { op.semilla++; pintar(); })]), g, lee);
    function pintar() {
      const r = S.simular(op), VECES = r.simple.length, an = 680, x0 = 30, x1 = an - 20, L = 18, X = v => x0 + (Math.max(-L, Math.min(L, v)) + L) / (2 * L) * (x1 - x0), svg = lienzo(an, 316, "Distribución del valor asignado a la decisión escogida");
      [["simple", "La misma estimación escoge y valora", ROJO, 130, r.mediaSimple], ["doble", "Una estimación escoge y otra valora", AZUL, 262, r.mediaDoble]].forEach(([k, t, c, base, m]) => {
        const h = new Array(2 * L).fill(0); r[k].forEach(v => h[Math.max(0, Math.min(2 * L - 1, Math.floor(v + L)))]++); const alto = 78 / Math.max(...h);
        h.forEach((q, i) => svg.append(s("rect", { x: X(i - L) + .5, width: X(1) - X(0) - 1, y: base - q * alto, height: q * alto, fill: c, opacity: .45 })));
        svg.append(s("line", { x1: x0, x2: x1, y1: base, y2: base, stroke: "#9aa5b1" }), s("line", { x1: X(m), x2: X(m), y1: base - 88, y2: base, stroke: c, "stroke-width": 2.4 }), s("text", { x: x0, y: base - 92, "font-size": 13, "font-weight": 700, fill: c }, `${t}. Promedio ${num(m, 1)}`));
      });
      svg.append(s("line", { x1: X(0), x2: X(0), y1: 34, y2: 262, stroke: VERDE, "stroke-width": 2, "stroke-dasharray": "6 4" }), s("text", { x: x1, y: 30, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: VERDE }, "Menor costo verdadero, 0"));
      [-15, -10, -5, 0, 5, 10, 15].forEach(v => svg.append(s("text", { x: X(v), y: 279, "text-anchor": "middle", "font-size": 12, fill: GRIS }, num(v, 0)))); svg.append(s("text", { x: (x0 + x1) / 2, y: 301, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Valor asignado a la decisión escogida"));
      g.replaceChildren(svg); const b = Math.max(-r.mediaSimple, 0);
      lee.textContent = `En ${miles(VECES)} repeticiones, la menor estimación queda en promedio ${num(b, 1)} por debajo del menor costo. La decisión que se escoge cuesta en promedio ${num(r.costoEscogida, 1)}, igual en los dos casos. Si ese mínimo se usa en cada objetivo con γ = 0,95, el valor de un estado queda ${num(S.acumulado(b, .95), 0)} por debajo.`;
    }
    pintar();
  };

  // 16. Gradiente de política con un parámetro (semana 7).
  paneles.gradiente = function (caja) {
    const P = window.Politica, op = { pasos: 120, grupo: 5, referencia: false, alfa: .1, semilla: 1, inicio: 7, sigma: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), idR = "r" + (++serie), chk = el("input", { type: "checkbox", id: idR });
    chk.addEventListener("change", () => { op.referencia = chk.checked; pintar(); });
    caja.append(el("div", { class: "controles" }, [deslizador("Meses por paso", 1, 40, 1, op.grupo, v => { op.grupo = v; pintar(); }), deslizador("Paso α", .02, .3, .02, op.alfa, v => { op.alfa = v; pintar(); }, v => num(v)),
      el("div", { class: "control casilla" }, [chk, el("label", { for: idR, texto: "Restar el costo de referencia" })]), boton("Otra semilla", () => { op.semilla++; pintar(); })]), g, lee);
    function pintar() {
      const r = P.entrenar(op), an = 680, x0 = 56, x1 = an - 20, y0 = 12, y1 = 250, X = k => x0 + k / op.pasos * (x1 - x0), Y = v => y1 - Math.max(0, Math.min(10, v)) / 10 * (y1 - y0), svg = lienzo(an, 292, "Camas libres durante el entrenamiento");
      ejes(svg, { x0, x1, y0, y1, X, Y, my: [0, 2, 4, 6, 8, 10].map(v => [v, v]), mx: [0, 30, 60, 90, 120].map(v => [v, v]), rx: "Pasos", ry: "Camas que se dejan libres" });
      const cada = Math.ceil(r.meses.length / 1200); r.meses.filter((_, i) => i % cada === 0).forEach(m => svg.append(s("circle", { cx: X(m.paso), cy: Y(m.r), r: 2.2, fill: m.c > 6 ? ROJO : AZUL, opacity: .35 })));
      svg.append(s("line", { x1: x0, x2: x1, y1: Y(3), y2: Y(3), stroke: VERDE, "stroke-width": 1.8, "stroke-dasharray": "6 4" }), s("path", { d: "M" + r.mu.map((v, k) => X(k) + "," + Y(v)).join("L"), fill: "none", stroke: "#1f2933", "stroke-width": 2.4 }), s("text", { x: x1 - 6, y: 28, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: ROJO }, "Meses de más de 6 por día"), s("text", { x: x1 - 6, y: 45, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: AZUL }, "Meses de 6 por día o menos"), s("text", { x: x1 - 6, y: 62, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: "#1f2933" }, "Centro de la política"));
      g.replaceChildren(svg); const u = r.mu.slice(-60), m = u.reduce((a, b) => a + b, 0) / u.length, sd = Math.sqrt(u.reduce((a, b) => a + (b - m) ** 2, 0) / u.length), D = P.dispersion({ mu: 7, referencia: op.referencia, veces: 800 });
      lee.textContent = `Se operaron ${miles(op.pasos * op.grupo)} meses. En los últimos 60 pasos el centro estuvo en promedio en ${num(m, 1)} camas, con una desviación de ${num(sd)}. La mejor regla fija deja 3. Al comenzar, el gradiente que se calcula con un solo mes tiene una desviación de ${num(D.sd, 0)}, ${op.referencia ? "con" : "sin"} referencia.`;
    }
    pintar();
  };

  // 17. Escenarios comunes al simular cada decisión (semana 8).
  paneles.comunes = function (caja) {
    const P = window.Planeacion, op = { o: 12, w: 6, M: 10, comunes: false, semilla: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), id = "r" + (++serie), chk = el("input", { type: "checkbox", id }); let C;
    chk.addEventListener("change", () => { op.comunes = chk.checked; pintar(); });
    const simular = () => { C = P.simular({ o: op.o, w: op.w, n: 3000, semilla: op.semilla }); pintar(); };
    caja.append(el("div", { class: "controles" }, [deslizador("Camas ocupadas", 5, 18, 1, op.o, v => { op.o = v; simular(); }), deslizador("Pacientes en espera", 1, 12, 1, op.w, v => { op.w = v; simular(); }), deslizador("Escenarios por decisión", 5, 300, 5, op.M, v => { op.M = v; pintar(); }),
      el("div", { class: "control casilla" }, [chk, el("label", { for: id, texto: "Las mismas llegadas y altas para todas" })]), boton("Otra semilla", () => { op.semilla++; simular(); })]), g, lee);
    function pintar() {
      const r = P.escoger(C, op.M, op.comunes, 400, op.semilla), n = C.length, an = 680, x0 = 56, x1 = an - 20, y0 = 34, y1 = 236, paso = (x1 - x0) / n, X = a => x0 + (a + .5) * paso, Y = v => y1 - v * (y1 - y0), svg = lienzo(an, 300, "Frecuencia con que se escoge cada decisión"), ancho = Math.min(paso * .7, 56);
      [0, .5, 1].forEach(v => svg.append(s("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: v ? "#e3e8ee" : "#9aa5b1" }), s("text", { x: x0 - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 12, fill: GRIS }, num(100 * v, 0) + " %")));
      r.frec.forEach((f, a) => svg.append(s("rect", { x: X(a) - ancho / 2, width: ancho, y: Y(f), height: y1 - Y(f), fill: a === r.mejor ? VERDE : AZUL, opacity: a === r.mejor ? .85 : .5 }), s("text", { x: X(a), y: y1 + 18, "text-anchor": "middle", "font-size": 13, "font-weight": a === r.mejor ? 700 : 400, fill: a === r.mejor ? VERDE : "#1f2933" }, a),
        s("text", { x: X(a), y: y1 + 34, "text-anchor": "middle", "font-size": 11.5, fill: GRIS }, a === r.mejor ? "menor" : "+" + num(r.medias[a] - r.medias[r.mejor], 1))));
      svg.append(s("text", { x: x0, y: 18, "font-size": 13, "font-weight": 700, fill: AZUL }, "Veces que se escoge cada decisión"), s("text", { x: (x0 + x1) / 2, y: y1 + 56, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Pacientes que se admiten hoy, y costo adicional con 3.000 escenarios"));
      g.replaceChildren(svg); const otra = r.mejor === n - 1 ? r.mejor - 1 : r.mejor + 1;
      lee.textContent = `La elección se repitió 400 veces con ${op.M} escenarios ${op.comunes ? "comunes" : "distintos para cada decisión"}. Se escogió la mejor en el ${num(100 * r.frec[r.mejor], 0)} % de las veces, y la decisión escogida cuesta en promedio ${num(r.extra)} más que la mejor. La diferencia de costo entre admitir a ${r.mejor} y a ${otra} tiene una desviación de ${num(P.desviacion(C, r.mejor, otra, op.comunes), 1)}.`;
    }
    simular();
  };

  // 18. Opciones de hoy con otros supuestos (semana 9).
  paneles.uso = function (caja) {
    const P = window.Uso, op = { o: 13, w: 14, c: 15, camas: 20, prog: 4.5 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }); let sol, base, espera;
    const resolver = () => { clearTimeout(espera); espera = setTimeout(() => { sol = P.resolver({ camas: op.camas, prog: op.prog, cRemision: op.c }); base = base || sol.costo; pintar(); }, 60); };
    caja.append(el("div", { class: "controles" }, [deslizador("Camas ocupadas hoy", 0, 18, 1, op.o, v => { op.o = v; pintar(); }), deslizador("Pacientes en espera", 1, 30, 1, op.w, v => { op.w = v; pintar(); }), deslizador("Costo de remitir una urgencia", 5, 40, 1, op.c, v => { op.c = v; resolver(); }),
      deslizador("Camas de la unidad", 18, 24, 1, op.camas, v => { op.camas = v; resolver(); }), deslizador("Programados por día", 3.5, 5, .1, op.prog, v => { op.prog = v; resolver(); }, v => num(v, 1))]), g, lee);
    function pintar() {
      const r = P.opciones(sol, Math.min(op.o, op.camas), op.w), n = r.length, an = 680, x0 = 118, x1 = an - 14, paso = (x1 - x0) / n, X = i => x0 + (i + .5) * paso, ancho = Math.min(paso * .66, 46), svg = lienzo(an, 300, "Costo adicional y probabilidad de remitir una urgencia hoy con cada decisión"), mejor = r.reduce((b, x) => x.extra < b.extra ? x : b), tope = 8;
      const fila = (base, alto, f, color, rot, texto) => { svg.append(s("line", { x1: x0, x2: x1, y1: base, y2: base, stroke: "#9aa5b1" })); rot.forEach((t, k) => svg.append(s("text", { x: x0 - 12, y: base - alto / 2 + 16 * k, "text-anchor": "end", "font-size": 12.5, "font-weight": 700, fill: color }, t)));
        r.forEach((x, i) => { const h = Math.max(1, f(x) * alto); svg.append(s("rect", { x: X(i) - ancho / 2, width: ancho, y: base - h, height: h, fill: x === mejor ? VERDE : color, opacity: .75 }), s("text", { x: X(i), y: base - h - 5, "text-anchor": "middle", "font-size": 11.5, fill: "#1f2933" }, texto(x))); }); };
      fila(126, 96, x => Math.min(x.extra, tope) / tope, AZUL, ["Costo", "adicional"], x => num(x.extra, 1)); fila(250, 88, x => x.remitir, ROJO, ["Probabilidad de", "remitir hoy"], x => num(100 * x.remitir, 0) + " %");
      r.forEach((x, i) => svg.append(s("text", { x: X(i), y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": x === mejor ? 700 : 400, fill: x === mejor ? VERDE : "#1f2933" }, x.a))); svg.append(s("text", { x: (x0 + x1) / 2, y: 290, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Pacientes que se admiten hoy"));
      g.replaceChildren(svg); const cerca = r.filter(x => x !== mejor && x.extra < .5).map(x => x.a);
      lee.textContent = `Bien operada, la unidad cuesta ${num(sol.costo)} por día con estos supuestos${Math.abs(sol.costo - base) > .005 ? `, y ${num(base)} con los originales` : ""}. Hoy la mejor decisión es admitir a ${mejor.a}, con una probabilidad de ${num(100 * mejor.remitir, 0)} % de remitir una urgencia. ${cerca.length ? `Admitir a ${cerca.join(" o a ")} cuesta menos de 0,5 adicional. La elección depende del riesgo que se acepte.` : "Las demás decisiones cuestan al menos 0,5 adicional."}`;
    }
    resolver();
  };

  // 19. Regla de pedido con entrega en dos semanas (semana 10).
  paneles.bodega = function (caja) {
    const P = window.Aplicaciones10, op = { S: 19, tope: 12, media: 5, alquilar: 9, semilla: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }); let espera;
    const luego = () => { clearTimeout(espera); espera = setTimeout(pintar, 60); };
    caja.append(el("div", { class: "controles" }, [deslizador("Nivel", 12, 28, 1, op.S, v => { op.S = v; luego(); }), deslizador("Tope del pedido", 3, 12, 1, op.tope, v => { op.tope = v; luego(); }), deslizador("Fallas por semana", 4, 6, .1, op.media, v => { op.media = v; luego(); }, v => num(v, 1)),
      deslizador("Costo de alquilar", 4, 20, 1, op.alquilar, v => { op.alquilar = v; luego(); }), boton("Otra semilla", () => { op.semilla++; pintar(); })]), g, lee);
    function pintar() {
      const r = P.recorrido(op), n = r.length, an = 680, x0 = 56, x1 = an - 14, paso = (x1 - x0) / n, X = t => x0 + (t + .5) * paso, svg = lienzo(an, 312, "Transformadores en la bodega, alquilados y pedidos en 40 semanas"), max = Math.max(14, ...r.map(q => q.x)), Y = v => 176 - v / max * 150, Z = v => 286 - v / 12 * 74;
      [0, 5, 10, 15, 20].filter(v => v <= max).forEach(v => svg.append(s("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: v ? "#e3e8ee" : "#9aa5b1" }), s("text", { x: x0 - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 12, fill: GRIS }, v)));
      [0, 6, 12].forEach(v => svg.append(s("line", { x1: x0, x2: x1, y1: Z(v), y2: Z(v), stroke: v ? "#e3e8ee" : "#9aa5b1" }), s("text", { x: x0 - 8, y: Z(v) + 4, "text-anchor": "end", "font-size": 12, fill: GRIS }, v)));
      r.forEach((q, t) => { svg.append(s("rect", { x: X(t) - paso * .36, width: paso * .72, y: Y(q.quedan), height: Y(0) - Y(q.quedan), fill: AZUL, opacity: .7 }), s("rect", { x: X(t) - paso * .36, width: paso * .72, y: Z(q.z), height: Z(0) - Z(q.z), fill: OCRE, opacity: .75 })); if (q.alquilados) svg.append(s("rect", { x: X(t) - paso * .36, width: paso * .72, y: Y(q.alquilados), height: Y(0) - Y(q.alquilados), fill: ROJO, opacity: .85 })); });
      svg.append(s("text", { x: x0, y: 14, "font-size": 12.5, "font-weight": 700, fill: AZUL }, "Quedan al final de la semana"), s("text", { x: x0 + 200, y: 14, "font-size": 12.5, "font-weight": 700, fill: ROJO }, "Alquilados"), s("text", { x: x0, y: 204, "font-size": 12.5, "font-weight": 700, fill: OCRE }, "Pedido"), s("text", { x: (x0 + x1) / 2, y: 306, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Semana, de 1 a 40"));
      g.replaceChildren(svg); const c = P.costoRegla(op), m = P.mejorRegla(op), alq = r.reduce((a, q) => a + q.alquilados, 0);
      lee.textContent = `En estas 40 semanas se alquilaron ${alq} equipos. En el largo plazo, pedir hasta ${op.S} sin pasar de ${op.tope} por semana cuesta ${num(c)}. Con estos supuestos, la mejor regla de este tipo es pedir hasta ${m.S} con un tope de ${m.tope}, y cuesta ${num(m.costo)}.`;
    }
    pintar();
  };

  // 20. Mantenimiento de la línea de envasado (semana 10).
  paneles.linea = function (caja) {
    const P = window.Aplicaciones10, op = { reparar: 60, preventivo: 5, faltante: 20, factor: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), NOM = ["Parar", "Producir", "Mantener"], COL = ["#d9e0e8", "#5b88b5", OCRE];
    caja.append(el("div", { class: "controles" }, [deslizador("Costo de una reparación", 10, 150, 10, op.reparar, v => { op.reparar = v; pintar(); }), deslizador("Costo del mantenimiento", 1, 30, 1, op.preventivo, v => { op.preventivo = v; pintar(); }), deslizador("Costo de un lote faltante", 2, 40, 2, op.faltante, v => { op.faltante = v; pintar(); }),
      deslizador("Probabilidades de falla multiplicadas por", .5, 2, .1, op.factor, v => { op.factor = v; pintar(); }, v => num(v, 1))]), g, lee);
    function pintar() {
      const r = P.resolverLinea(op), L = 52, A = 34, an = 680, x0 = 96, y0 = 34, svg = lienzo(an, 268, "Mejor decisión según el desgaste y los lotes en el almacén");
      for (let w = 0; w < 5; w++) { svg.append(s("text", { x: x0 - 10, y: y0 + (4 - w) * A + A / 2 + 4, "text-anchor": "end", "font-size": 13, fill: "#1f2933" }, w)); for (let i = 0; i < 9; i++) { const a = r.pi[w * 9 + i]; svg.append(s("rect", { x: x0 + i * L, y: y0 + (4 - w) * A, width: L - 2, height: A - 2, fill: COL[a] }), s("text", { x: x0 + i * L + L / 2 - 1, y: y0 + (4 - w) * A + A / 2 + 4, "text-anchor": "middle", "font-size": 12.5, fill: a ? "#fff" : "#1f2933" }, ["–", "P", "M"][a])); } }
      for (let i = 0; i < 9; i++) svg.append(s("text", { x: x0 + i * L + L / 2 - 1, y: y0 + 5 * A + 16, "text-anchor": "middle", "font-size": 13, fill: "#1f2933" }, i));
      NOM.forEach((t, a) => svg.append(s("rect", { x: x0 + a * 112, y: 8, width: 14, height: 14, fill: COL[a] }), s("text", { x: x0 + a * 112 + 20, y: 20, "font-size": 12.5, fill: "#1f2933" }, t)));
      svg.append(s("text", { x: x0 + 4.5 * L, y: y0 + 5 * A + 38, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933" }, "Lotes en el almacén"), s("text", { x: 40, y: y0 + 2.5 * A, "text-anchor": "middle", "font-size": 12.5, fill: "#1f2933", transform: `rotate(-90 40 ${y0 + 2.5 * A})` }, "Desgaste"));
      g.replaceChildren(svg); const a = P.resolverLinea(op, P.porSuma(3, 2)).costo, b = P.resolverLinea(op, P.porDesgaste(2, 2)).costo;
      lee.textContent = `La mejor política cuesta ${num(r.costo)} por turno. Mantener cuando el desgaste y los lotes suman 3 o más cuesta ${num(a)}, y mantener desde el desgaste 2 sin mirar el almacén, ${num(b)}. En los estados con muchos lotes la decisión puede variar sin efecto, porque la línea casi nunca llega a ellos.`;
    }
    pintar();
  };

  // 21. Despacho de ambulancias (semana 11).
  paneles.ambulancias = function (caja) {
    const P = window.Aplicaciones11, op = { ocupadas: 0, zona: 0, urgente: 1, tarde: 200, llamadas: 2 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), POS = [[330, 128], [330, 44], [330, 218], [510, 128], [150, 128], [150, 34]];
    const de = i => (i < 3 ? "del " : "de ") + P.ZONAS[i], zona = el("select", {}, P.ZONAS.map((z, i) => el("option", { value: i, texto: z }))), tipo = el("select", {}, [el("option", { value: 1, texto: "Urgente" }), el("option", { value: 0, texto: "No urgente" })]);
    zona.onchange = () => { op.zona = +zona.value; pintar(); }; tipo.onchange = () => { op.urgente = +tipo.value; pintar(); };
    caja.append(el("div", { class: "controles" }, [el("label", {}, ["Llamada desde ", zona]), el("label", {}, ["Tipo ", tipo]), deslizador("Minutos que equivalen a una urgencia tarde", 0, 400, 20, op.tarde, v => { op.tarde = v; pintar(); }), deslizador("Llamadas por hora", 1, 4, .5, op.llamadas, v => { op.llamadas = v; pintar(); }, v => num(v, 1))]), el("p", { class: "lectura-panel", texto: "Pulse una ambulancia para marcarla como ocupada o como libre." }), g, lee);
    function pintar() {
      const r = P.resolverCiudad(op), q = 2 * op.zona + (op.urgente ? 0 : 1), b = op.ocupadas, a = r.adicional(b, q), mejor = r.decidir(b, q), cerca = P.conRecargo([0, 0, 0, 0, 0])(b, q), svg = lienzo(680, 262, "Zonas de la ciudad, ambulancias libres y llamada en espera"), [cx, cy] = POS[op.zona];
      POS.forEach(([x, y], i) => svg.append(s("rect", { x: x - 78, y: y - 32, width: 156, height: 64, rx: 6, fill: i === op.zona ? (op.urgente ? "#fbe9e7" : "#fdf6e7") : "#f4f6f9", stroke: i === op.zona ? (op.urgente ? ROJO : OCRE) : "#d3dae2", "stroke-width": i === op.zona ? 2.5 : 1 }), s("text", { x, y: y - 14, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "#1f2933" }, P.ZONAS[i])));
      for (let i = 0; i < 5; i++) {
        const [x, y] = POS[i], libre = !(b >> i & 1), G = s("g", { style: "cursor:pointer", tabindex: 0, role: "button", "aria-label": `Ambulancia de ${P.ZONAS[i]}, ${libre ? "libre" : "ocupada"}` }), cambia = () => { op.ocupadas ^= 1 << i; pintar(); };
        G.append(s("rect", { x: x - 66, y: y - 4, width: 132, height: 28, rx: 5, fill: !libre ? "#c9d1da" : i === mejor ? VERDE : AZUL }), s("text", { x, y: y + 15, "text-anchor": "middle", "font-size": 12.5, fill: libre ? "#fff" : "#4a5663" }, libre ? `${P.MINUTOS[i][op.zona]} min · +${num(a[i], 1)}` : "Ocupada"));
        G.addEventListener("click", cambia); G.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cambia(); } }); svg.append(G);
      }
      g.replaceChildren(svg);
      lee.textContent = mejor < 0 ? "No hay ambulancias libres. La llamada la atiende el municipio vecino, que llega en 20 minutos." : `Cada ambulancia libre muestra sus minutos hasta la llamada y el costo adicional de enviarla. La mejor decisión es enviar la ${de(mejor)}${mejor === cerca ? ", que es también la más cercana." : `. La más cercana es la ${de(cerca)}, y enviarla cuesta ${num(a[cerca], 1)} minutos equivalentes más.`} En el largo plazo la mejor política cuesta ${num(r.costo, 1)} por llamada, y enviar siempre la más cercana, ${num(P.resolverCiudad(op, P.conRecargo([0, 0, 0, 0, 0])).costo, 1)}.`;
    }
    pintar();
  };

  // 22. Bandas de rebalanceo de un fondo (semana 11).
  paneles.fondo = function (caja) {
    const P = window.Aplicaciones11, op = { b0: 5, a0: 0, b1: 5, a1: 0, semilla: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }); let espera; const luego = () => { clearTimeout(espera); espera = setTimeout(pintar, 60); };
    caja.append(el("div", { class: "controles" }, [["Calmado, operar desde", "b0", 1, 8], ["Calmado, dejar en", "a0", 0, 3], ["Volátil, operar desde", "b1", 1, 8], ["Volátil, dejar en", "a1", 0, 3]].map(([t, k, a, b]) => deslizador(t, a, b, 1, op[k], v => { op[k] = v; luego(); })).concat(boton("Otra semilla", () => { op.semilla++; pintar(); }))), g, lee);
    function pintar() {
      const regla = [[op.b0, Math.min(op.a0, op.b0 - 1)], [op.b1, Math.min(op.a1, op.b1 - 1)]], A = P.anos(regla, { cuantos: 10000, semilla: op.semilla }), c = P.costoFondo(regla), R = A.recorrido, an = 680, x0 = 50, x1 = an - 12, paso = (x1 - x0) / R.length, X = t => x0 + (t + .5) * paso, Y = d => 92 - d * 8, svg = lienzo(an, 356, "Desviación del fondo en tres años y distribución del costo anual");
      R.forEach((q, t) => { if (q.v) svg.append(s("rect", { x: X(t) - paso / 2, width: paso, y: 12, height: 160, fill: "#fdf1dc" })); });
      [-8, 0, 8].forEach(d => svg.append(s("line", { x1: x0, x2: x1, y1: Y(d), y2: Y(d), stroke: d ? ROJO : "#9aa5b1", "stroke-dasharray": d ? "5 4" : "none" }), s("text", { x: x0 - 8, y: Y(d) + 4, "text-anchor": "end", "font-size": 12, fill: GRIS }, d < 0 ? "−8" : d)));
      R.forEach((q, t) => { if (q.e !== q.d) svg.append(s("line", { x1: X(t), x2: X(t), y1: Y(q.d), y2: Y(q.e), stroke: OCRE, "stroke-width": 3 })); if (t) svg.append(s("line", { x1: X(t - 1), y1: Y(R[t - 1].e), x2: X(t), y2: Y(q.d), stroke: AZUL, "stroke-width": 1.6 })); svg.append(s("circle", { cx: X(t), cy: Y(q.d), r: 3, fill: AZUL })); });
      svg.append(s("text", { x: x0 + 4, y: 10, "font-size": 12, fill: "#1f2933" }, "Desviación en puntos, 36 meses. Fondo claro, mercado volátil. En ocre, las operaciones"));
      const H = new Array(36).fill(0); A.costos.forEach(v => H[Math.min(35, Math.floor(v / 5))]++); const m = Math.max(...H), bw = (x1 - x0) / 36, B = v => 316 - Math.sqrt(v / m) * 106;
      H.forEach((v, i) => { if (v) svg.append(s("rect", { x: x0 + i * bw + 1, width: bw - 2, y: B(v), height: 316 - B(v), fill: i >= 20 ? ROJO : AZUL, opacity: .75 })); });
      svg.append(s("line", { x1: x0, x2: x1, y1: 316, y2: 316, stroke: "#9aa5b1" }), s("text", { x: x0 + 4, y: 200, "font-size": 12, fill: "#1f2933" }, "Costo de un año, en millones. La altura usa una escala de raíz cuadrada")); [0, 50, 100, 150].forEach(v => svg.append(s("text", { x: x0 + v / 5 * bw, y: 332, "text-anchor": "middle", "font-size": 12, fill: GRIS }, v)));
      g.replaceChildren(svg); lee.textContent = `La regla cuesta ${num(c, 3)} millones por mes en el largo plazo. En 10.000 años simulados, el 5 % de los años más costosos promedia ${num(A.cvar, 1)} millones, y en el ${num(100 * A.multa, 1)} % de los años se paga alguna multa.`;
    }
    pintar();
  };

  // 23. Diagrama de Gantt de una planta con varias reglas y con la red de grafos (semana 12).
  paneles.planta = function (caja) {
    const P = window.Aplicaciones12, op = { regla: "vence", semilla: 4, llegadas: .52 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" });
    const reglas = { llegada: ["Primero la que llegó", P.reglas.llegada], corta: ["Primero la más corta", P.reglas.corta], vence: ["Primero la que vence", P.reglas.vence], urgencia: ["Índice de urgencia", P.reglas.urgencia(2)], red: ["Red de grafos", P.red] }, botones = {};
    let espera, R; const calcula = () => { const O = P.ordenes(60, { semilla: op.semilla, llegadas: op.llegadas }); R = Object.fromEntries(Object.entries(reglas).map(([k, r]) => [k, P.simular(O, r[1])])); pintar(); };
    Object.entries(reglas).forEach(([k, r]) => { botones[k] = boton(r[0], () => { op.regla = k; pintar(); }); });
    caja.append(el("div", { class: "controles" }, [...Object.values(botones), deslizador("Órdenes por hora", .4, .6, .02, op.llegadas, v => { op.llegadas = v; clearTimeout(espera); espera = setTimeout(calcula, 80); }, v => num(v)), boton("Otras órdenes", () => { op.semilla++; calcula(); })]), g, lee);
    function pintar() {
      const r = R[op.regla], an = 760, x0 = 92, fin = 96, X = t => x0 + Math.min(t, fin) / fin * (an - x0 - 12), svg = lienzo(an, 330, "Órdenes en cada máquina durante cuatro días y costo con cada regla");
      Object.entries(botones).forEach(([k, b]) => b.setAttribute("aria-pressed", k === op.regla));
      P.MAQUINAS.forEach((m, i) => svg.append(s("text", { x: x0 - 8, y: 34 + i * 30, "text-anchor": "end", "font-size": 12.5, fill: "#1f2933" }, m), s("line", { x1: x0, x2: an - 12, y1: 44 + i * 30, y2: 44 + i * 30, stroke: "#e3e8ee" })));
      r.plan.forEach(b => { if (b.desde >= fin) return; const o = r.O[b.orden], tarde = o.fin > o.vence + 1e-9, c = s("rect", { x: X(b.desde), y: 18 + b.m * 30, width: Math.max(X(b.hasta) - X(b.desde) - 1, 1), height: 24, fill: tarde ? ROJO : AZUL, opacity: { 1: .4, 2: .65, 4: .95 }[o.peso] }); c.append(s("title", {}, `Orden ${b.orden + 1}, ${P.TIPOS[o.tipo][0].toLowerCase()}, peso ${o.peso}. Plazo en la hora ${num(o.vence, 1)}, termina en la ${num(o.fin, 1)}`)); svg.append(c); if (X(b.hasta) - X(b.desde) > 17) { const n = s("text", { x: (X(b.desde) + X(b.hasta)) / 2, y: 34 + b.m * 30, "text-anchor": "middle", "font-size": 11, fill: o.peso === 1 ? "#1f2933" : "#fff" }, b.orden + 1); n.style.pointerEvents = "none"; svg.append(n); } });
      for (let h = 0; h <= fin; h += 12) svg.append(s("text", { x: X(h), y: 184, "text-anchor": "middle", "font-size": 11.5, fill: GRIS }, h)); svg.append(s("text", { x: x0, y: 12, "font-size": 12, fill: "#1f2933" }, "Primeras 96 horas. En rojo, las órdenes que terminan tarde. El color es más fuerte si pesan más"));
      const m = Math.max(...Object.values(R).map(x => x.costo), .1); Object.entries(reglas).forEach(([k, q], i) => { const y = 202 + i * 25, w = R[k].costo / m * (an - 330); svg.append(s("text", { x: 158, y: y + 13, "text-anchor": "end", "font-size": 12.5, "font-weight": k === op.regla ? 700 : 400, fill: "#1f2933" }, q[0]), s("rect", { x: 166, y, width: Math.max(w, 1), height: 18, fill: k === op.regla ? OCRE : "#9fb3c8" }), s("text", { x: 172 + w, y: y + 13, "font-size": 12, fill: "#1f2933" }, `${num(R[k].costo)}, ${num(100 * R[k].tarde, 0)} % tarde`)); });
      g.replaceChildren(svg); lee.textContent = `Las barras de abajo comparan el costo por orden de las cinco maneras de decidir, con las mismas 60 órdenes. Con «${reglas[op.regla][0].toLowerCase()}» el costo es ${num(r.costo)} y termina tarde el ${num(100 * r.tarde, 0)} % de las órdenes. Una sola planta no permite escoger entre reglas parecidas. Pruebe con otras órdenes y cuente cuántas veces gana cada una.`;
    }
    calcula();
  };

  // 24. Recorrido de un camión por veinte fincas, parada por parada (semana 13).
  paneles.ruta = function (caja) {
    const P = window.Aplicaciones13, op = { modo: "red", semilla: 3, varia: .35, paso: 99 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), modos = { fija: "Ruta fija con los promedios", cuenta: "Un orden y la cuenta en cada parada", red: "Modelo de atención" }, botones = {}; let R, reg, espera;
    Object.entries(modos).forEach(([k, t]) => { botones[k] = boton(t, () => { op.modo = k; op.paso = 99; pintar(); }); });
    const parada = deslizador("Parada", 0, 30, 1, 30, v => { op.paso = v; pintar(true); });
    caja.append(el("div", { class: "controles" }, [...Object.values(botones), parada, deslizador("Variación de la leche", 0, .6, .05, op.varia, v => { op.varia = v; clearTimeout(espera); espera = setTimeout(calcula, 60); }, v => num(v)), boton("Otra región", () => { op.semilla++; calcula(); })]), g, lee);
    function calcula() { reg = P.region({ semilla: op.semilla, varia: op.varia || 1e-3 }); const { xy, m, q } = reg, D = P.distancias(xy); R = { fija: P.seguir(D, m, q, P.fija(P.ahorros(D, m))), cuenta: P.seguir(D, m, q, P.cuenta(P.ahorros(D, m, 1e9)[0])), red: P.seguir(D, m, q, P.red(xy, m)) }; op.paso = 99; pintar(); }
    function pintar(mueve) {
      const r = R[op.modo], n = r.pasos.length; if (!mueve) op.paso = parada.fijar(n, n); const k = Math.min(op.paso, n), an = 700, L = 430, X = p => 14 + p[0] / P.LADO * (L - 28), Y = p => 14 + (1 - p[1] / P.LADO) * (L - 28), svg = lienzo(an, L, "Mapa de las fincas y recorrido del camión"), C = [AZUL, OCRE, VERDE, "#7b4397", "#0f8b8d", "#8d5a2b", ROJO, GRIS]; let v = 0; const lleva = new Set();
      Object.entries(botones).forEach(([q, b]) => b.setAttribute("aria-pressed", q === op.modo));
      r.pasos.slice(0, k).forEach((p, i) => { const a = reg.xy[p.de], b = reg.xy[p.a]; svg.append(s("line", { x1: X(a), y1: Y(a), x2: X(b), y2: Y(b), stroke: C[v % C.length], "stroke-width": i === k - 1 && k < n ? 4 : 2, "stroke-dasharray": p.a ? "none" : "6 4" })); if (!p.a) v++; lleva.add(p.a); });
      const sig = r.pasos[k], prob = sig && sig.p;
      reg.xy.forEach((c, i) => { if (prob && prob[i] > .01) svg.append(s("circle", { cx: X(c), cy: Y(c), r: 9 + 22 * Math.sqrt(prob[i]), fill: OCRE, opacity: .28 })); if (!i) { svg.append(s("rect", { x: X(c) - 8, y: Y(c) - 8, width: 16, height: 16, fill: "#1f2933" })); return; } const falla = r.pasos.slice(0, k).some(p => p.a === i && p.falla), z = s("circle", { cx: X(c), cy: Y(c), r: 4 + 22 * reg.m[i], fill: lleva.has(i) ? "#fff" : "#9fb3c8", stroke: falla ? ROJO : "#1f2933", "stroke-width": falla ? 3 : 1.2 }); z.append(s("title", {}, `Finca ${i}. En promedio ${num(100 * reg.m[i], 0)} % del camión, hoy ${num(100 * reg.q[i], 0)} %`)); svg.append(z, s("text", { x: X(c), y: Y(c) + 4, "text-anchor": "middle", "font-size": 10, fill: "#1f2933" }, i)); });
      const texto = (y, t, f, neg) => svg.append(s("text", { x: L + 14, y, "font-size": 13, fill: f || "#1f2933", "font-weight": neg ? 700 : 400 }, t)), ult = r.pasos[k - 1], libre = ult ? (ult.a ? ult.espacio : 1) : 1;
      texto(28, `Parada ${k} de ${n}`, null, true); texto(50, `${num(ult ? ult.km : 0, 0)} km recorridos`); texto(74, "Espacio en el camión"); svg.append(s("rect", { x: L + 14, y: 82, width: 210, height: 16, fill: "#e3e8ee" }), s("rect", { x: L + 14, y: 82, width: 210 * (1 - libre), height: 16, fill: AZUL })); texto(116, `Libre el ${num(100 * libre, 0)} %`, GRIS);
      if (sig) texto(142, sig.a ? `Sigue la finca ${sig.a}` : "Vuelve a la planta", OCRE, true); if (prob) texto(162, `con probabilidad ${num(prob[sig.a])}`, OCRE);
      texto(210, "Kilómetros hoy", null, true); const mx = Math.max(...Object.values(R).map(x => x.km)); Object.entries(modos).forEach(([q, t], i) => { const y = 232 + i * 46; texto(y, t, q === op.modo ? "#1f2933" : GRIS, q === op.modo); svg.append(s("rect", { x: L + 14, y: y + 6, width: 170 * R[q].km / mx, height: 14, fill: q === op.modo ? OCRE : "#9fb3c8" }), s("text", { x: L + 20 + 170 * R[q].km / mx, y: y + 18, "font-size": 12.5, fill: "#1f2933" }, num(R[q].km, 0))); });
      texto(396, "Cuadro negro, la planta. Borde rojo,", GRIS); texto(412, "finca donde la leche no cupo", GRIS);
      g.replaceChildren(svg); lee.textContent = `El camión fue ${r.vueltas} veces a la planta y en ${r.fallas} ${r.fallas === 1 ? "finca" : "fincas"} la leche no cupo.${op.modo === "red" ? " Mueva el control de paradas para ver, en ocre, la probabilidad que la red da a cada lugar." : ""} Cada color es un viaje. Un solo día no permite escoger entre dos métodos parecidos.`;
    }
    calcula();
  };

  // 25. Días sin ayuda de ocho municipios con seis políticas (semana 14).
  paneles.ayuda = function (caja) {
    const P = window.Aplicaciones14, op = { modo: "peor", semilla: 2, factor: 1 }, g = el("div"), lee = el("p", { class: "lectura-panel", "aria-live": "polite" }), modos = { proporcional: ["Según la población", P.reglas.proporcional], peor: ["El que lleva más días", P.reglas.peor], reserva: ["Reserva según la vía", P.reglas.reserva(.5, 6)], fondo: ["Reserva y fondo de bodega", P.reglas.fondo(1.5, 10, 3)], valor: ["Aproximación del valor", P.valor], ppo: ["PPO", P.ppo] }, botones = {}; let R, espera;
    Object.entries(modos).forEach(([k, m]) => { botones[k] = boton(m[0], () => { op.modo = k; pintar(); }); });
    caja.append(el("div", { class: "controles" }, [...Object.values(botones), deslizador("Cierres de vías, frente a lo normal", 0, 2, .25, op.factor, v => { op.factor = v; clearTimeout(espera); espera = setTimeout(calcula, 60); }, v => num(v) + " veces"), boton("Otra emergencia", () => { op.semilla++; calcula(); })]), g, lee);
    function calcula() { const E = P.emergencia(op.semilla, op.factor); R = Object.fromEntries(Object.entries(modos).map(([k, m]) => [k, P.simular(E, m[1])])); pintar(); }
    function pintar() {
      const r = R[op.modo], an = 760, x0 = 112, L = 17.3, F = 26, x1 = x0 + 30 * L + 8, svg = lienzo(an, 420, "Días sin ayuda de cada municipio en treinta días"); Object.entries(botones).forEach(([k, b]) => b.setAttribute("aria-pressed", k === op.modo));
      const peor = Math.max(...Object.values(R).flatMap(q => q.costo.map((c, i) => c / P.GENTE[i])), 1); svg.append(s("text", { x: x1 + 4, y: 14, "font-size": 11.5, fill: "#1f2933" }, "Costo por mil"));
      P.MUNICIPIOS.forEach((m, i) => { const y = 22 + i * F; svg.append(s("text", { x: x0 - 8, y: y + 16, "text-anchor": "end", "font-size": 12.5, fill: "#1f2933" }, `${m}, ${P.GENTE[i]}`)); r.dias.forEach((d, t) => { const k = Math.min(d.sin[i] / 6, 1), c = [[238, 243, 248], [192, 57, 43]].reduce((a, b) => a.map((z, j) => Math.round(z + (b[j] - z) * k))), q = s("rect", { x: x0 + t * L, y, width: L - 1.5, height: F - 3, fill: `rgb(${c})` }); q.append(s("title", {}, `${m}, día ${t + 1}. ${d.x[i]} cargas, ${num(d.sin[i], 1)} días sin ayuda, vía ${d.via[i] ? "abierta" : "cerrada"}`)); svg.append(q); if (!d.via[i]) svg.append(s("line", { x1: x0 + t * L, x2: x0 + (t + 1) * L - 1.5, y1: y + F - 5, y2: y + F - 5, stroke: "#1f2933", "stroke-width": 3 })); if (d.x[i]) { const n = s("text", { x: x0 + (t + .5) * L - 1, y: y + 15, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: AZUL }, d.x[i]); n.style.pointerEvents = "none"; svg.append(n); } }); const v = r.costo[i] / P.GENTE[i]; svg.append(s("rect", { x: x1 + 4, y: y + 3, width: Math.max(62 * v / peor, 1), height: F - 9, fill: ROJO, opacity: .75 }), s("text", { x: x1 + 9 + 62 * v / peor, y: y + 16, "font-size": 11.5, fill: "#1f2933" }, num(v, 0))); });
      svg.append(s("text", { x: x0, y: 14, "font-size": 11.5, fill: "#1f2933" }, "Número, cargas entregadas. Rojo, días sin ayuda. Línea negra, vía cerrada"));
      const mx = Math.max(...Object.values(R).map(q => q.total), 1); Object.entries(modos).forEach(([k, m], i) => { const y = 246 + i * 28, w = 420 * R[k].total / mx; svg.append(s("text", { x: 174, y: y + 14, "text-anchor": "end", "font-size": 12.5, "font-weight": k === op.modo ? 700 : 400, fill: "#1f2933" }, m[0]), s("rect", { x: 182, y, width: Math.max(w, 1), height: 19, fill: k === op.modo ? OCRE : "#9fb3c8" }), s("text", { x: 188 + w, y: y + 14, "font-size": 12.5, fill: "#1f2933" }, num(R[k].total, 0))); });
      const c = r.costo.map((v, i) => v / P.GENTE[i]), j = c.indexOf(Math.max(...c)); g.replaceChildren(svg); lee.textContent = `Con «${modos[op.modo][0].toLowerCase().replace("ppo", "PPO")}» el costo de esta emergencia es ${num(r.total, 0)}. El municipio que queda peor, por habitante, es ${P.MUNICIPIOS[j]}. Las barras de abajo comparan las seis políticas con el mismo azar.`;
    }
    calcula();
  };

  function montar() {
    document.querySelectorAll("[data-panel]").forEach(c => {
      if (c.dataset.listo || !paneles[c.dataset.panel]) return;
      c.dataset.listo = "1"; paneles[c.dataset.panel](c);
    });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", montar) : montar();
})();
