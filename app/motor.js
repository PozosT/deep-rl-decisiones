// Lógica de la app: respuestas, diagnóstico de errores y registro de intentos.
// No toca la página, para poder probarla en Node.
(function (raiz) {
  "use strict";

  // Números propios de cada estudiante: el mismo código y ejercicio dan siempre los mismos datos.
  function semilla(texto) {
    let h = 2166136261;
    for (const c of texto) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function azar(s) {
    let a = s >>> 0;
    const g = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    g.entero = (min, max) => min + Math.floor(g() * (max - min + 1));
    g.uno = lista => lista[Math.floor(g() * lista.length)];
    return g;
  }

  const datosDe = (ej, codigo, version) => ej.datos ? ej.datos(azar(semilla(`${codigo}|${ej.id}|${version || 0}`))) : {};

  // Acepta coma o punto decimal y el signo menos tipográfico.
  function leerNumero(t) {
    const s = String(t).trim().replace(/\s/g, "").replace("−", "-").replace(",", ".");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  const cerca = (a, b, tol) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= tol + 1e-9);

  // Devuelve { ok, error, mensaje, tema, faltan }. `error` es el identificador que va al registro.
  function calificar(ej, respuesta, datos) {
    if (ej.tipo === "clasificar") {
      if (respuesta.some(r => r === "" || r == null)) return { incompleta: "Clasifique todos los elementos antes de revisar." };
      const malos = ej.elementos.map((e, i) => ({ e, r: respuesta[i] })).filter(x => x.r !== x.e.es);
      if (!malos.length) return { ok: true };
      const x = malos[0];
      return { ok: false, error: `${x.e.es}_como_${x.r}`, tema: x.e.tema || ej.tema, mal: malos.map(m => ej.elementos.indexOf(m.e)),
               mensaje: `${malos.length === 1 ? "Hay un elemento mal clasificado" : `Hay ${malos.length} elementos mal clasificados`}. ` +
                        `En «${x.e.texto}», ${(x.e.pista && x.e.pista[x.r]) || ej.pistas[x.e.es]}` };
    }
    if (ej.tipo === "opcion") {
      if (respuesta == null || respuesta === "") return { incompleta: "Escoja una opción antes de revisar." };
      const o = ej.opciones[respuesta];
      return o.ok ? { ok: true } : { ok: false, error: o.error, mensaje: o.mensaje, tema: o.tema || ej.tema };
    }
    if (ej.tipo === "numero") {
      const v = respuesta.map(leerNumero);
      if (v.some(Number.isNaN)) return { incompleta: "Escriba un número en cada casilla. Puede usar coma decimal." };
      const tol = ej.tolerancia || 0;
      if (cerca(v, ej.solucion(datos), tol)) return { ok: true };
      for (const e of ej.errores) if (cerca(v, e.valor(datos), tol)) return { ok: false, error: e.id, mensaje: e.mensaje, tema: e.tema || ej.tema };
      return { ok: false, error: "otro", tema: ej.tema, mensaje: ej.general };
    }
    throw new Error("Tipo de ejercicio sin calificador: " + ej.tipo);
  }

  // Convierte lo que devuelve Python en un diagnóstico con mensaje y tema.
  function diagnosticarCodigo(ej, r) {
    if (r.ok) return { ok: true };
    const caso = r.caso ? ` Con ${r.caso}, su función devolvió ${r.obtenido} y se esperaba ${r.esperado}.` : "";
    const conocido = ej.errores.find(e => e.id === r.error);
    if (conocido) return { ok: false, error: r.error, tema: conocido.tema || ej.tema, mensaje: conocido.mensaje + caso };
    const comunes = {
      sintaxis: `Python no pudo leer el código. ${r.detalle}`,
      sin_funcion: `No se encontró la función ${ej.funcion}. Revise que conserve ese nombre.`,
      excepcion: `El código se detuvo con un error. ${r.detalle}`,
      sin_return: "La función no devolvió nada. Revise que termine con return.",
      forma: `La función devolvió algo con una forma distinta de la pedida.${caso}`,
      sin_fin: "El código lleva más de 10 segundos y se detuvo. Revise la condición de parada de los ciclos.",
    };
    return { ok: false, error: r.error, tema: comunes[r.error] && r.error !== "sin_fin" ? "python" : ej.tema,
             mensaje: comunes[r.error] || "El resultado no es el esperado." + caso };
  }

  function nuevoRegistro(codigo) { return { version: 1, estudiante: codigo, creado: new Date().toISOString(), intentos: [] }; }

  function anotar(reg, semana, ej, respuesta, r, extra) {
    const previos = reg.intentos.filter(i => i.semana === semana && i.ejercicio === ej.id);
    const it = Object.assign({ semana, ejercicio: ej.id, intento: previos.length + 1, fecha: new Date().toISOString(),
      correcto: !!r.ok, error: r.ok ? null : r.error, tema: r.ok ? null : r.tema, mensaje: r.ok ? null : r.mensaje, respuesta }, extra || {});
    reg.intentos.push(it);
    return it;
  }

  function resumen(reg, semana, ejercicios) {
    return ejercicios.map(ej => {
      const its = reg.intentos.filter(i => i.semana === semana && i.ejercicio === ej.id), k = its.findIndex(i => i.correcto);
      return { id: ej.id, titulo: ej.titulo, intentos: its.length, resuelto: k >= 0, alIntento: k >= 0 ? k + 1 : null };
    });
  }

  // Temas por repasar: primero los de ejercicios sin resolver y luego los de más errores.
  function repaso(reg, semana) {
    const m = {};
    reg.intentos.filter(i => i.semana === semana).forEach(i => {
      if (!i.correcto) {
        const t = (m[i.tema] = m[i.tema] || { tema: i.tema, errores: 0, pendientes: new Set() });
        t.errores++; t.pendientes.add(i.ejercicio);
      }
    });
    const listos = new Set(reg.intentos.filter(i => i.semana === semana && i.correcto).map(i => i.ejercicio));
    return Object.values(m).map(t => ({ tema: t.tema, errores: t.errores, pendientes: [...t.pendientes].filter(e => !listos.has(e)) }))
      .sort((a, b) => b.pendientes.length - a.pendientes.length || b.errores - a.errores);
  }

  function esRegistro(o) {
    return !!o && o.version === 1 && typeof o.estudiante === "string" && Array.isArray(o.intentos) &&
      o.intentos.every(i => typeof i.semana === "string" && typeof i.ejercicio === "string" && typeof i.correcto === "boolean" && typeof i.fecha === "string");
  }

  function csv(registros) {
    const cols = ["estudiante", "semana", "ejercicio", "intento", "fecha", "correcto", "error", "tema", "respuesta"];
    const celda = v => {
      let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;            // Excel no debe ejecutarlo como fórmula
      return `"${s.replace(/"/g, '""')}"`;
    };
    const filas = registros.flatMap(r => r.intentos.map(i => cols.map(c => celda(c === "estudiante" ? r.estudiante : i[c])).join(";")));
    return "\ufeff" + [cols.join(";"), ...filas].join("\r\n");
  }

  const api = { semilla, azar, datosDe, leerNumero, calificar, diagnosticarCodigo, nuevoRegistro, anotar, resumen, repaso, esRegistro, csv };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.Motor = api;
})(typeof window !== "undefined" ? window : globalThis);
