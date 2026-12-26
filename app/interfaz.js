// Pantallas de la app. La lógica de calificación está en motor.js.
(function () {
  "use strict";
  const pedida = new URLSearchParams(location.search).get("semana");
  const cual = Object.hasOwn(window.Semanas, pedida || "") ? pedida : "s01";   // app/index.html?semana=s02
  const M = window.Motor, semana = window.Semanas[cual], CLAVE = "deep-rl-registro" + (cual === "s01" ? "" : "-" + cual), $ = id => document.getElementById(id);
  const todos = semana.secciones.flatMap(s => s.ejercicios);
  let reg = null, sinGuardar = false;
  const borradores = {}, versiones = {}, ultimo = {};

  function el(tipo, atr, ...hijos) {
    const n = document.createElement(tipo);
    for (const k in atr || {}) {
      if (k === "html") n.innerHTML = atr[k];              // solo textos de los archivos de ejercicios
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), atr[k]);
      else if (atr[k] !== false && atr[k] != null) n.setAttribute(k, atr[k] === true ? "" : atr[k]);
    }
    n.append(...hijos.flat().filter(h => h != null && h !== false));
    return n;
  }

  // ---------- Guardar en este navegador ----------
  function leer() { try { const r = JSON.parse(localStorage.getItem(CLAVE)); return M.esRegistro(r) ? r : null; } catch { return null; } }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(reg)); sinGuardar = false; } catch { sinGuardar = true; } }
  function bajar(nombre, texto, tipo) {
    const a = el("a", { href: URL.createObjectURL(new Blob([texto], { type: tipo })), download: nombre });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Python ----------
  let hilo = null, pyListo = false, pendiente = null;
  function python() {
    if (hilo) return hilo;
    pyListo = false;
    hilo = new Worker("python.js", { type: "module" });
    hilo.onmessage = ({ data }) => {
      if (data.tipo === "listo") pyListo = true;
      if (!pendiente) return;
      if (data.tipo === "inicio") pendiente.reloj = setTimeout(() => { hilo.terminate(); hilo = null; terminar({ ok: false, error: "sin_fin" }); }, 10000);
      if (data.tipo === "resultado") terminar(data.r);
      if (data.tipo === "fallo") { hilo = null; terminar(null); }
    };
    hilo.onerror = () => { hilo = null; terminar(null); };
    return hilo;
  }
  function terminar(r) { if (!pendiente) return; clearTimeout(pendiente.reloj); const p = pendiente; pendiente = null; p.listo(r); }
  const correr = (ej, codigo) => new Promise(listo => {
    pendiente = { listo };
    python().postMessage({ codigo: (ej.ayuda || "") + codigo, funcion: ej.funcion, prueba: ej.prueba });
  });

  // ---------- Resultado de un intento ----------
  function mostrar(caja, r, ej) {
    if (r.incompleta) { caja.replaceChildren(el("div", { class: "respuesta aviso" }, el("p", {}, r.incompleta))); return; }
    if (r.ok) { caja.replaceChildren(el("div", { class: "respuesta bien" }, el("p", {}, el("strong", {}, "Correcto.")))); }
    else {
      const [nombre, enlace] = semana.temas[r.tema];
      caja.replaceChildren(el("div", { class: "respuesta" }, el("p", {}, el("strong", {}, "Todavía no. "), r.mensaje),
        el("p", {}, "Repase: ", el("a", { href: enlace, target: "_blank", rel: "noopener" }, nombre), ".")));
    }
    if (r.impreso) caja.append(el("details", {}, el("summary", {}, "Lo que imprimió su código"), el("pre", {}, r.impreso)));
    if (sinGuardar) caja.append(el("p", { class: "no" }, "Este navegador no permitió guardar el intento. Descargue su registro antes de cerrar la página."));
  }
  function textoEstado(ej) {
    const x = M.resumen(reg, semana.id, [ej])[0];
    return x.resuelto ? [`Resuelto en el intento ${x.alIntento}`, true] : x.intentos ? [`${x.intentos} intento${x.intentos > 1 ? "s" : ""}`, false] : ["", false];
  }

  function historial(ej) {
    const its = reg.intentos.filter(i => i.semana === semana.id && i.ejercicio === ej.id);
    if (!its.length) return null;
    const ver = i => typeof i.respuesta === "string" ? el("pre", {}, i.respuesta) : Array.isArray(i.respuesta) ? i.respuesta.join("; ") : String(i.respuesta);
    return el("details", {}, el("summary", {}, `Sus intentos (${its.length})`),
      its.slice().reverse().map(i => el("div", {}, el("h3", {}, `Intento ${i.intento} · ${new Date(i.fecha).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })} · ${i.correcto ? "correcto" : "con error"}`),
        el("div", {}, ver(i)), i.mensaje ? el("p", { class: "suave" }, i.mensaje) : null)));
  }

  function ejercicio(ej, k) {
    const caja = el("section", { class: "ejercicio", id: "ej-" + ej.id });
    function pintar() {
      const v = versiones[ej.id] || 0, datos = M.datosDe(ej, reg.estudiante, v), res = el("div", { "aria-live": "polite" });
      const [te, listo] = textoEstado(ej), enun = typeof ej.enunciado === "function" ? ej.enunciado(datos) : ej.enunciado;
      let campos, leerRespuesta, legible;
      const previo = borradores[ej.id];
      if (ej.tipo === "clasificar") {
        const sel = ej.elementos.map((e, i) => el("select", { "aria-label": e.texto }, el("option", { value: "" }, "Escoja"), Object.entries(ej.categorias).map(([c, n]) => el("option", { value: c, selected: previo && previo[i] === c }, n))));
        const filas = ej.elementos.map((e, i) => el("tr", {}, el("td", {}, e.texto), el("td", {}, sel[i])));
        campos = el("table", { class: "clasificar" }, el("tbody", {}, filas));
        campos.marcar = mal => filas.forEach((f, i) => f.classList.toggle("mal", mal.includes(i)));
        leerRespuesta = () => sel.map(s => s.value);
        legible = r => r.map((x, i) => `${ej.elementos[i].texto}: ${ej.categorias[x]}`);
      } else if (ej.tipo === "opcion") {
        campos = el("div", { class: "opciones" }, ej.opciones.map((o, i) => el("label", {}, el("input", { type: "radio", name: ej.id, value: i, checked: previo === i }), el("span", {}, o.texto))));
        leerRespuesta = () => { const c = campos.querySelector(":checked"); return c ? +c.value : null; };
        legible = r => ej.opciones[r].texto;
      } else if (ej.tipo === "numero") {
        const ins = ej.casillas.map((_, i) => el("input", { type: "text", inputmode: "decimal", autocomplete: "off", value: previo ? previo[i] : "" }));
        campos = el("div", { class: "casillas" }, ej.casillas.map((c, i) => el("label", {}, c, ins[i])));
        leerRespuesta = () => ins.map(i => i.value);
        legible = r => r;
      } else {
        const t = el("textarea", { rows: Math.max(9, ej.inicial.split("\n").length + 2), spellcheck: "false", autocapitalize: "off", "aria-label": "Código de " + ej.titulo });
        t.value = previo !== undefined ? previo : ej.inicial;
        t.addEventListener("keydown", e => {
          const a = t.selectionStart;
          if (e.key === "Escape") t.dataset.salir = "1";
          else if (e.key === "Tab" && !e.shiftKey && !t.dataset.salir) { e.preventDefault(); t.setRangeText("    ", a, t.selectionEnd, "end"); }
          else if (e.key === "Enter") {
            e.preventDefault();
            const lin = t.value.slice(t.value.lastIndexOf("\n", a - 1) + 1, a), sang = lin.match(/^ */)[0] + (/:\s*(#.*)?$/.test(lin) ? "    " : "");
            t.setRangeText("\n" + sang, a, t.selectionEnd, "end");
          } else delete t.dataset.salir;
          borradores[ej.id] = t.value;
        });
        campos = el("div", {}, ej.ayuda ? el("details", {}, el("summary", {}, "Ver la función disponible"), el("pre", {}, ej.ayuda)) : null, t);
        leerRespuesta = () => t.value; legible = r => r;
      }
      campos.addEventListener("input", () => (borradores[ej.id] = leerRespuesta()));

      const boton = el("button", { type: "button", onclick: revisar }, ej.tipo === "codigo" ? "Ejecutar y revisar" : "Revisar");
      const botones = el("div", { class: "botones" }, boton,
        ej.datos ? el("button", { type: "button", class: "segundo", onclick: () => { versiones[ej.id] = v + 1; delete borradores[ej.id]; delete ultimo[ej.id]; pintar(); } }, "Otros números") : null,
        ej.tipo === "codigo" ? el("button", { type: "button", class: "segundo", onclick: () => { if (borradores[ej.id] !== undefined) { borradores[ej.id] = undefined; delete ultimo[ej.id]; pintar(); } } }, "Volver a la plantilla") : null);
      async function revisar() {
        const resp = leerRespuesta(); borradores[ej.id] = resp;
        let r;
        if (ej.tipo === "codigo") {
          if (pendiente) return;
          boton.disabled = true;
          res.replaceChildren(el("div", { class: "respuesta aviso" }, el("p", {}, pyListo && hilo ? "Ejecutando." : "Cargando Python. La primera vez tarda unos segundos.")));
          const crudo = await correr(ej, resp);
          boton.disabled = false;
          if (!crudo) { res.replaceChildren(el("div", { class: "respuesta aviso" }, el("p", {}, "No se pudo cargar Python en este navegador. El intento no se registró. Revise la conexión y vuelva a intentarlo."))); return; }
          r = Object.assign(M.diagnosticarCodigo(ej, crudo), { impreso: crudo.impreso });
        } else r = M.calificar(ej, resp, datos);
        if (!r.incompleta) {
          M.anotar(reg, semana.id, ej, legible(resp), r, ej.datos ? { version: v, datos } : {});
          guardar(); ultimo[ej.id] = r; pintar(); return;
        }
        mostrar(res, r, ej);
      }
      caja.replaceChildren(el("h2", {}, el("span", { class: "num" }, `${k + 1}. `), ej.titulo, el("span", { class: "estado-ej" + (listo ? " listo" : "") }, te)),
        el("div", { html: enun }), campos, botones, res, historial(ej));
      if (ultimo[ej.id]) { mostrar(res, ultimo[ej.id], ej); if (campos.marcar && ultimo[ej.id].mal) campos.marcar(ultimo[ej.id].mal); }
    }
    pintar();
    return caja;
  }

  // ---------- Pantallas ----------
  function entrada() {
    const inp = el("input", { type: "text", maxlength: 40, autocomplete: "off", id: "codigo" }), av = el("p", { class: "no", "aria-live": "polite" });
    const f = el("form", { onsubmit: e => {
      e.preventDefault(); const c = inp.value.trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,40}$/.test(c)) { av.textContent = "Use entre 3 y 40 letras sin tilde, números, puntos o guiones."; return; }
      reg = M.nuevoRegistro(c); guardar(); ruta();
    } }, el("p", {}, el("label", { for: "codigo" }, "Código de estudiante o el alias que le dio la profesora"), el("br"), inp), av, el("button", {}, "Empezar"));
    const abrir = el("input", { type: "file", accept: ".json", onchange: async e => {
      try { const r = JSON.parse(await e.target.files[0].text()); if (!M.esRegistro(r)) throw 0; reg = r; guardar(); ruta(); }
      catch { av.textContent = "Ese archivo no es un registro de la app."; }
    } });
    $("principal").replaceChildren(el("h1", {}, semana.titulo),
      el("p", {}, "La app guarda cada intento, le explica el error y le dice qué repasar. El registro queda en este navegador y no se envía a ningún lugar. Usted lo descarga y lo entrega."), f,
      el("details", {}, el("summary", {}, "Continuar con un registro que ya descargué"), abrir));
    $("menu").replaceChildren(el("a", { href: "../index.html" }, "Volver al curso")); $("quien").textContent = "";
  }

  function miRegistro() {
    const rs = M.resumen(reg, semana.id, todos), rep = M.repaso(reg, semana.id), hechos = rs.filter(r => r.resuelto).length;
    const titulo = id => todos.find(e => e.id === id).titulo;
    $("principal").replaceChildren(el("h1", {}, "Mi registro"),
      el("p", {}, `Lleva ${hechos} de ${todos.length} ejercicios resueltos en ${reg.intentos.length} intento${reg.intentos.length === 1 ? "" : "s"}.`),
      el("div", { class: "botones" },
        el("button", { type: "button", onclick: () => bajar(`registro_${semana.id}_${reg.estudiante}.json`, JSON.stringify(reg, null, 1), "application/json") }, "Descargar mi registro"),
        el("button", { type: "button", class: "segundo", onclick: () => bajar(`registro_${semana.id}_${reg.estudiante}.csv`, M.csv([reg]), "text/csv") }, "Descargar para Excel")),
      el("h2", {}, "Qué repasar"),
      rep.length ? el("div", { class: "deslizable" }, el("table", { class: "tabla" }, el("thead", {}, el("tr", {}, ["Tema", "Errores", "Ejercicios pendientes"].map(t => el("th", {}, t)))),
        el("tbody", {}, rep.map(t => el("tr", {}, el("td", {}, el("a", { href: semana.temas[t.tema][1] }, semana.temas[t.tema][0])), el("td", {}, String(t.errores)), el("td", {}, t.pendientes.map(titulo).join(", ") || "Ninguno"))))))
        : el("p", {}, "Todavía no hay errores registrados."),
      el("h2", { style: "margin-top:1.6rem" }, "Ejercicios"),
      el("div", { class: "deslizable" }, el("table", { class: "tabla" }, el("thead", {}, el("tr", {}, ["Ejercicio", "Intentos", "Resultado"].map(t => el("th", {}, t)))),
        el("tbody", {}, rs.map(r => el("tr", {}, el("td", {}, r.titulo), el("td", {}, String(r.intentos)), el("td", { class: r.resuelto ? "si" : "suave" }, r.resuelto ? `Resuelto en el intento ${r.alIntento}` : r.intentos ? "Pendiente" : "Sin empezar")))))),
      el("p", { class: "suave", style: "margin-top:1.5rem" }, "Si borra los datos del navegador, pierde el registro. Descárguelo cada semana. En un computador compartido, descárguelo y cierre la sesión."),
      el("details", {}, el("summary", {}, "Cerrar sesión en este navegador"), el("p", {}, "Esto borra de aquí los intentos. Podrá continuar si descargó su registro."),
        el("button", { type: "button", onclick: () => { try { localStorage.removeItem(CLAVE); } catch {} location.reload(); } }, "Borrar y cerrar sesión")));
  }

  function ruta() {
    if (!reg) return entrada();
    const id = location.hash.slice(1), sec = semana.secciones.find(s => s.id === id) || (id === "registro" ? null : semana.secciones[0]);
    $("menu").replaceChildren(...semana.secciones.map(s => el("a", { href: "#" + s.id, "aria-current": s === sec ? "page" : null }, s.titulo)),
      el("a", { href: "#registro", "aria-current": sec ? null : "page" }, "Mi registro"), el("a", { href: "../semanas/" + cual + "/index.html" }, "Volver al curso"));
    $("quien").textContent = reg.estudiante;
    if (!sec) return miRegistro();
    $("principal").replaceChildren(el("h1", {}, sec.titulo), el("p", { class: "suave" }, semana.titulo), el("p", {}, sec.intro), ...sec.ejercicios.map(ejercicio));
    if (sec.id === "implementacion") python();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", ruta);
  reg = leer(); ruta();
})();
