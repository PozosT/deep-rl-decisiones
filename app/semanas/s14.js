// Ejercicios de la semana 14. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s14/capitulo.html", LEC = "../semanas/s14/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    modelo: ["Formulación", CAP + "#modelo"],
    privacion: ["Costo de privación", CAP + "#privacion"],
    reglas: ["Reglas de reparto", CAP + "#reglas"],
    valor: ["Aproximación del valor", CAP + "#valor"],
    ppo: ["PPO carga por carga", CAP + "#ppo"],
    equidad: ["Costo de cada municipio", CAP + "#equidad"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Costo de privación", tipo: "opcion", tema: "lectura",
      enunciado: "¿Qué quiere decir que el costo de privación crece cada vez más rápido?",
      opciones: [
        { texto: "Que cada día adicional sin ayuda cuesta más que el anterior.", ok: true },
        { texto: "Que todos los días sin ayuda cuestan lo mismo.", error: "constante", mensaje: "En ese caso el costo crecería siempre al mismo ritmo. En la tabla de la lectura el primer día cuesta 10 y el cuarto, 100." },
        { texto: "Que el transporte es más caro cada día.", error: "transporte", mensaje: "El costo de privación mide el sufrimiento de quien no recibe ayuda. El transporte se cuenta aparte." } ] },
    { id: "L2", titulo: "Turnarse", tipo: "opcion", tema: "lectura",
      enunciado: "Con una carga por día y dos municipios iguales, ¿por qué conviene que se turnen?",
      opciones: [
        { texto: "Porque así reciben más cargas entre los dos.", error: "mas", mensaje: "Reciben las mismas cuatro cargas. Cambia cuántos días seguidos espera cada uno." },
        { texto: "Porque nadie completa varios días seguidos sin ayuda, que son los más costosos.", ok: true },
        { texto: "Porque turnarse siempre es la política óptima.", error: "siempre", mensaje: "Es buena cuando las vías están abiertas. Si una vía se puede cerrar, conviene cambiar el turno." } ] },
    { id: "L3", titulo: "Vía de la Sierra", tipo: "opcion", tema: "lectura",
      enunciado: "La Sierra recibió ayer y la Vega lleva un día sin ayuda. ¿Por qué hoy conviene enviar la carga a la Sierra?",
      opciones: [
        { texto: "Porque la Sierra tiene más habitantes.", error: "gente", mensaje: "Los dos municipios tienen 10.000 personas." },
        { texto: "Porque a la Vega no se puede llegar.", error: "vega", mensaje: "La vía de la Vega no se cierra. La que se puede cerrar es la de la Sierra." },
        { texto: "Porque la vía de la Sierra se puede cerrar esta noche, y a la Vega se puede llegar mañana.", ok: true } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d === undefined ? 4 : d)) / 10 ** (d === undefined ? 4 : d), con = x => String(x).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const suma = x => x.reduce((a, b) => a + b, 0);

  // Repite el sorteo hasta que ningún error conocido dé el mismo resultado que la respuesta correcta.
  const sinEmpates = e => e.tipo !== "numero" ? e : { ...e, datos: g => {
    for (;;) {
      const d = e.datos(g), s = e.solucion(d);
      if (e.errores.every(x => x.valor(d).some((y, k) => Math.abs(y - s[k]) > 3 * e.tolerancia))) return d;
    }
  } };

  const partes = { estado: "Estado", decision: "Decisión", azar: "Incertidumbre", costo: "Costo", dato: "Dato fijo del modelo" };
  const pistasP = {
    estado: "piense en si se conoce antes de decidir, cambia con el tiempo y afecta lo que sigue.",
    decision: "piense en si alguien lo escoge en ese momento.",
    azar: "piense en si se conoce solo después de decidir.",
    costo: "piense en si es lo que se quiere reducir.",
    dato: "piense en si conserva el mismo valor durante todo el problema.",
  };

  const cd = k => k * (k + 1) / 2, acum = n => suma(Array.from({ length: n }, (_, i) => cd(i + 1)));

  const modelamiento = [
    { id: "M1", titulo: "Elementos de un reparto de agua", tipo: "clasificar", tema: "modelo", categorias: partes, pistas: pistasP,
      enunciado: "Durante una sequía, una ciudad reparte agua en carrotanques a doce barrios. Cada mañana se sabe cuánta agua hay en la planta y cuánta queda en el tanque de cada barrio. Algunos accesos se cierran por protestas. Clasifique cada elemento.",
      elementos: [
        { texto: "El agua que queda en el tanque de cada barrio y los días que lleva sin servicio", es: "estado" },
        { texto: "Los accesos que están abiertos esta mañana", es: "estado" },
        { texto: "Los carrotanques que se envían a cada barrio", es: "decision" },
        { texto: "Los accesos que se cerrarán durante la noche", es: "azar" },
        { texto: "El perjuicio de las familias, que aumenta con cada día sin agua", es: "costo" },
        { texto: "El número de familias de cada barrio y la capacidad de su tanque", es: "dato" } ] },
    { id: "M2", titulo: "Concentrar o turnar", tipo: "numero", tema: "privacion", tolerancia: 0.01,
      datos: g => ({ n: g.uno([4, 6]), p: g.entero(2, 12) }),
      enunciado: d => `Dos municipios tienen ${d.p} mil personas cada uno. Cada día llega una carga, que alcanza para uno de los dos. El día número k sin ayuda cuesta k(k + 1)/2 por cada mil personas. Al comenzar, los dos acaban de recibir. Calcule el costo de ${d.n} días si la carga es siempre para el mismo municipio, y el costo si se turnan.`,
      casillas: ["Siempre el mismo", "Si se turnan"],
      solucion: d => [d.p * acum(d.n), d.p * d.n],
      errores: [
        { id: "ultimo", valor: d => [d.p * cd(d.n), d.p * d.n], mensaje: "Ese es el costo de un solo día, el último. El costo del día k es k(k + 1)/2, y se suman los de todos los días sin ayuda." },
        { id: "sin_gente", valor: d => [acum(d.n), d.n], mensaje: "El costo es por cada mil personas. Falta multiplicar por la población." },
        { id: "un_turno", valor: d => [d.p * acum(d.n), d.p * d.n / 2], mensaje: "Si se turnan, cada día hay un municipio sin ayuda. Son todos los días y no la mitad." } ],
      general: "El municipio que nunca recibe acumula 1, 3, 6, 10 y así sucesivamente por cada mil personas. Si se turnan, cada día hay uno que completa su primer día sin ayuda." },
    { id: "M3", titulo: "Una vía que se puede cerrar", tipo: "numero", tema: "lectura", tolerancia: 0.011,
      datos: g => ({ k: g.uno([0, 1]), a: g.entero(4, 12), b: g.entero(4, 12), p: g.uno([.2, .3, .5, .6, .7]) }),
      enunciado: d => `Hoy hay una carga para dos municipios, y alcanza para uno. El Llano tiene ${d.a} mil personas y ${d.k === 0 ? "recibió ayer" : "lleva un día sin ayuda"}. El Páramo tiene ${d.b} mil y recibió ayer. El día número k sin ayuda cuesta k(k + 1)/2 por cada mil personas. Con probabilidad ${con(d.p)} la vía del Páramo se cierra esta noche, y entonces mañana la carga es para el Llano. Si sigue abierta, mañana hay cargas para los dos. Calcule el costo esperado de hoy y mañana si hoy recibe el Llano, si hoy recibe el Páramo, y diga cuál conviene, con 1 para el Llano y 2 para el Páramo.`,
      casillas: ["Hoy recibe el Llano", "Hoy recibe el Páramo", "¿Cuál conviene? (1 o 2)"],
      solucion: d => { const l = d.b * (1 + d.p * 3), q = d.a * cd(d.k + 1) + d.p * d.b; return [redondo(l), redondo(q), l <= q ? 1 : 2]; },
      errores: [
        { id: "solo_hoy", valor: d => { const l = d.b, q = d.a * cd(d.k + 1); return [l, q, l <= q ? 1 : 2]; }, mensaje: "Contó solo el costo de hoy. Falta lo que ocurre mañana si la vía se cierra." },
        { id: "reinicia", valor: d => { const l = d.b * (1 + d.p), q = d.a * cd(d.k + 1) + d.p * d.b; return [redondo(l), redondo(q), l <= q ? 1 : 2]; }, mensaje: "Si hoy recibe el Llano y la vía se cierra, mañana el Páramo completa su segundo día sin ayuda, que cuesta 3 por cada mil personas." },
        { id: "seguro", valor: d => { const l = d.b * 4, q = d.a * cd(d.k + 1) + d.b; return [l, q, l <= q ? 1 : 2]; }, mensaje: "La vía no se cierra siempre. El costo de mañana se multiplica por la probabilidad." } ],
      general: "Si hoy recibe el Llano, el Páramo completa un día y, con la probabilidad del cierre, dos. Si hoy recibe el Páramo, el Llano completa hoy un día más, y el Páramo completa su primer día solo si la vía se cierra." },
    { id: "M4", titulo: "Un día en un municipio", tipo: "numero", tema: "modelo", tolerancia: 0.011,
      datos: g => { const u = g.uno([.4, .5, .8, 1]); return { u, h: g.uno([0, .1, .2]), x: g.uno([0, 1]), s: g.entero(0, 3), p: u * 10 }; },
      enunciado: d => `Un municipio de ${d.p} mil personas amanece con ${con(d.h)} cargas en su bodega y ${d.s} días sin ayuda. Hoy ${d.x ? "recibe una carga" : "no recibe nada"} y necesita ${con(d.u)} cargas. Si alcanza, los días sin ayuda vuelven a cero. Si no alcanza, los días sin ayuda pasan a ser (días + 1) por la fracción de la necesidad que no se cubrió. El costo del día es la población en miles por k(k + 1)/2, con k los días sin ayuda al final del día. Calcule las cargas que quedan, los días sin ayuda y el costo.`,
      casillas: ["Cargas que quedan", "Días sin ayuda", "Costo del día"],
      solucion: d => { const h = d.h + d.x, f = Math.max(1 - h / d.u, 0), s = (d.s + 1) * f; return [redondo(Math.max(h - d.u, 0)), redondo(s), redondo(d.p * cd(s))]; },
      errores: [
        { id: "todo_o_nada", valor: d => { const h = d.h + d.x, s = h >= d.u ? 0 : d.s + 1; return [redondo(Math.max(h - d.u, 0)), s, redondo(d.p * cd(s)) + (h >= d.u ? 1 : 0)]; }, mensaje: "Una parte de la gente sí recibió. Los días sin ayuda se multiplican por la fracción que no se cubrió." },
        { id: "antes", valor: d => { const h = d.h + d.x, f = Math.max(1 - h / d.u, 0), s = (d.s + 1) * f; return [redondo(Math.max(h - d.u, 0)), redondo(s), redondo(d.p * cd(d.s)) + (d.s ? 0 : 1)]; }, mensaje: "Calculó el costo con los días que había en la mañana. Se usa el valor al final del día." },
        { id: "negativo", valor: d => { const h = d.h + d.x, f = Math.max(1 - h / d.u, 0), s = (d.s + 1) * f; return [redondo(h - d.u) === redondo(Math.max(h - d.u, 0)) ? redondo(h) : redondo(h - d.u), redondo(s), redondo(d.p * cd(s))]; }, mensaje: "Revise las cargas que quedan. Son las que había más las que llegaron, menos la necesidad, y no pueden ser negativas." } ],
      general: "Primero se suman las cargas que había y las que llegaron. Si alcanzan para la necesidad, los días sin ayuda vuelven a cero. Si no, se calcula la fracción que faltó." },
    { id: "M5", titulo: "Reparto según el valor", tipo: "numero", tema: "valor", tolerancia: 0.01,
      datos: g => { const f = () => { const m = [g.entero(20, 40), g.entero(8, 19), g.entero(1, 7)], v = [g.entero(80, 120)]; m.forEach(x => v.push(v[v.length - 1] - x)); return v; }; for (;;) { const a = f(), b = f(); if (new Set([0, 1, 2].flatMap(i => [a[i] - a[i + 1], b[i] - b[i + 1]])).size === 6) return { a, b }; } },
      enunciado: d => `Una red estima el costo futuro de dos municipios según las cargas que reciban hoy.${tabla(["Cargas", 0, 1, 2, 3], [["Municipio A", ...d.a], ["Municipio B", ...d.b]])}Hay tres cargas y tres camiones. Se entrega cada una donde más reduce el costo futuro. ¿Cuántas recibe la A, cuántas la B y cuánto suma el costo futuro después del reparto?`,
      casillas: ["Cargas para la A", "Cargas para la B", "Costo futuro de los dos"],
      solucion: d => { let a = 0, b = 0; for (let k = 0; k < 3; k++) (d.a[a] - d.a[a + 1] > d.b[b] - d.b[b + 1]) ? a++ : b++; return [a, b, d.a[a] + d.b[b]]; },
      errores: [
        { id: "mayor", valor: d => d.a[0] > d.b[0] ? [3, 0, d.a[3] + d.b[0]] : [0, 3, d.a[0] + d.b[3]], mensaje: "Dio todas las cargas al municipio con mayor costo. Después de cada carga se vuelve a comparar cuánto reduce la siguiente." },
        { id: "primera", valor: d => d.a[0] - d.a[1] > d.b[0] - d.b[1] ? [3, 0, d.a[3] + d.b[0]] : [0, 3, d.a[0] + d.b[3]], mensaje: "Usó la reducción de la primera carga para las tres. La segunda carga en el mismo municipio reduce menos." } ],
      general: "En cada paso se resta el costo con una carga más del costo actual en los dos municipios, y se entrega donde la resta es mayor." },
    { id: "M6", titulo: "Objetivo para el costo futuro", tipo: "numero", tema: "valor", tolerancia: 0.011,
      datos: g => ({ c: g.entero(0, 30), v: g.entero(40, 120), n: g.entero(30, 120), a: g.uno([.9, .95]) }),
      enunciado: d => `Después de la entrega de hoy, la red estima que el costo futuro de un municipio es ${d.v}. El día cuesta ${d.c}. Después de la entrega de mañana, la red estima ${d.n}. El descuento es ${con(d.a)} por día. Calcule el objetivo para el valor de hoy y el error, que es el objetivo menos la estimación.`,
      casillas: ["Objetivo", "Error"],
      solucion: d => [redondo(d.c + d.a * d.n), redondo(d.c + d.a * d.n - d.v)],
      errores: [
        { id: "sin_descuento", valor: d => [d.c + d.n, d.c + d.n - d.v], mensaje: "Falta multiplicar el valor de mañana por el descuento." },
        { id: "signo", valor: d => [redondo(d.c + d.a * d.n), redondo(d.v - d.c - d.a * d.n)], mensaje: "El signo del error está invertido. Es el objetivo menos la estimación." },
        { id: "todo", valor: d => [redondo(d.a * (d.c + d.n)), redondo(d.a * (d.c + d.n) - d.v)], mensaje: "El descuento se aplica al valor de mañana y no al costo de hoy." } ],
      general: "El objetivo es el costo del día más el descuento por el valor que la red da después de la entrega de mañana." },
    { id: "M7", titulo: "Días de reserva y cargas", tipo: "numero", tema: "reglas", tolerancia: 0.011,
      datos: g => { const p = g.uno([4, 5, 8]); return { p, h: g.uno([.4, .8, 1.2]), m: g.entero(4, 6), l: g.uno([3, 4]) }; },
      enunciado: d => `Un municipio de ${d.p} mil personas tiene ${con(d.h)} cargas. Una carga alcanza para 10 mil personas durante un día. ¿Para cuántos días alcanza lo que tiene? La vía se cierra con frecuencia, y se quiere una reserva de al menos ${d.m} días. ¿Cuántas cargas enteras hay que enviar hoy? En la bodega del municipio caben ${d.l} cargas en total. ¿Cuántas se envían entonces?`,
      casillas: ["Días de reserva", "Cargas para la reserva que se quiere", "Cargas que se envían"],
      solucion: d => { const n = Math.ceil(d.m * d.p / 10 - d.h - 1e-9); return [redondo(d.h * 10 / d.p), n, Math.min(n, Math.floor(d.l - d.h + 1e-9))]; },
      errores: [
        { id: "inverso", valor: d => { const n = Math.ceil(d.m * d.p / 10 - d.h - 1e-9); return [redondo(d.p / 10 / d.h), n, Math.min(n, Math.floor(d.l - d.h + 1e-9))]; }, mensaje: "Dividió la necesidad por las cargas. Los días de reserva son las cargas divididas por la necesidad diaria." },
        { id: "sin_restar", valor: d => { const n = Math.ceil(d.m * d.p / 10 - 1e-9); return [redondo(d.h * 10 / d.p), n, Math.min(n, Math.floor(d.l - d.h + 1e-9))]; }, mensaje: "No descontó las cargas que el municipio ya tiene." },
        { id: "sin_cupo", valor: d => { const n = Math.ceil(d.m * d.p / 10 - d.h - 1e-9), c = Math.floor(d.l - d.h + 1e-9); return [redondo(d.h * 10 / d.p), n, n <= c ? n + 1 : n]; }, mensaje: "Revise lo que cabe en el municipio. No se puede enviar más que la capacidad menos lo que ya hay." } ],
      general: "La necesidad diaria es la población dividida por 10. Los días de reserva son las cargas divididas por esa necesidad. Las cargas que faltan se redondean hacia arriba y se limitan a las que caben." },
    { id: "M8", titulo: "Quién gana y quién pierde", tipo: "numero", tema: "equidad", tolerancia: 0.011,
      datos: g => { for (;;) { const p = [g.entero(10, 15), g.entero(5, 8), g.entero(2, 4)], a = [g.entero(5, 10), g.entero(15, 30), g.entero(60, 90)], b = [g.entero(11, 20), g.entero(12, 28), g.entero(25, 50)]; const A = suma(p.map((x, i) => x * a[i])), B = suma(p.map((x, i) => x * b[i])); if (B < A && a[1] !== b[1]) return { p, a: p.map((x, i) => x * a[i]), b: p.map((x, i) => x * b[i]) }; } },
      enunciado: d => `Se simularon dos políticas en tres municipios.${tabla(["Municipio", "Norte", "Centro", "Sur"], [["Miles de personas", ...d.p], ["Costo con la política actual", ...d.a], ["Costo con la política nueva", ...d.b]])}Calcule en qué porcentaje baja el costo total, el costo por cada mil personas del municipio peor tratado con la política actual y el del peor tratado con la nueva.`,
      casillas: ["Reducción del costo total, en %", "Peor municipio, política actual", "Peor municipio, política nueva"],
      solucion: d => { const f = x => Math.max(...x.map((v, i) => v / d.p[i])); return [redondo(100 * (1 - suma(d.b) / suma(d.a))), redondo(f(d.a)), redondo(f(d.b))]; },
      errores: [
        { id: "total", valor: d => [redondo(100 * (1 - suma(d.b) / suma(d.a))), Math.max(...d.a), Math.max(...d.b)], mensaje: "Comparó el costo total de cada municipio. Uno grande siempre tendrá un costo mayor. Divida por las personas." },
        { id: "base", valor: d => { const f = x => Math.max(...x.map((v, i) => v / d.p[i])); return [redondo(100 * (suma(d.a) / suma(d.b) - 1)), redondo(f(d.a)), redondo(f(d.b))]; }, mensaje: "El porcentaje se calcula sobre el costo de la política actual." },
        { id: "promedio", valor: d => { const f = x => suma(x) / suma(d.p); return [redondo(100 * (1 - suma(d.b) / suma(d.a))), redondo(f(d.a)), redondo(f(d.b))]; }, mensaje: "Calculó el costo promedio por cada mil personas. Se pide el del municipio que queda peor." } ],
      general: "La reducción es uno menos el cociente de los totales. Para el peor municipio se divide cada costo por su población y se toma el mayor." },
    { id: "M9", titulo: "Respuesta a un alcalde", tipo: "opcion", tema: "equidad",
      enunciado: `La coordinación de la emergencia compara dos políticas con las mismas emergencias simuladas.${tabla(["Medida", "El que lleva más días", "Política nueva"], [["Costo total", "1.410", "1.085"], ["Costo por mil personas en La Ribera", "8", "14"], ["Costo por mil personas en El Alto", "97", "48"]])}El alcalde de La Ribera dice que su municipio queda peor. ¿Qué se le responde?`,
      opciones: [
        { texto: "Que se equivoca, porque el costo total baja.", error: "total", mensaje: "El costo total baja y el alcalde tiene razón. Su municipio pasa de 8 a 14." },
        { texto: "Que tiene razón, y por eso se descarta la política nueva.", error: "descartar", mensaje: "Con la política actual, una persona de El Alto sufre doce veces más que una de La Ribera. Descartar el cambio también es una decisión con consecuencias." },
        { texto: "Que tiene razón. Se le muestran los costos de los ocho municipios, se explica que El Alto se queda sin vía con más frecuencia, y quien coordina decide si acepta ese reparto.", ok: true },
        { texto: "Que la red es objetiva y no se puede cambiar.", error: "objetiva", mensaje: "La red reduce el costo que se le definió. Ese costo lo escogieron personas y se puede cambiar, por ejemplo con un límite de días para cada municipio." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Un día en un municipio", tipo: "codigo", funcion: "dia", tema: "modelo",
      enunciado: "<code>hay</code> son las cargas en el municipio, <code>x</code> las que llegan, <code>necesita</code> las del día, <code>sin</code> los días sin ayuda y <code>gente</code> los miles de personas. La fracción que falta es 1 − (hay + x)/necesita, o 0 si alcanza. Los días sin ayuda pasan a ser (sin + 1) por esa fracción. Devuelva la tupla (cargas que quedan, días sin ayuda, costo), con costo gente · k(k + 1)/2 y k los nuevos días sin ayuda.",
      inicial: "def dia(hay, x, necesita, sin, gente):\n    ...\n    return ...\n",
      prueba: `
def _d(h, x, u, s, g, falta=lambda h, u: max(1 - h / u, 0), nuevo=lambda s, f: (s + 1) * f, costo=lambda g, k, s: g * k * (k + 1) / 2, queda=lambda h, u: max(h - u, 0)):
    h = h + x; k = nuevo(s, falta(h, u)); return queda(h, u), k, costo(g, k, s)
def correcta(*a): return _d(*a)
errores = [
  ("todo_o_nada", lambda *a: _d(*a, falta=lambda h, u: float(h < u))),
  ("negativo", lambda *a: _d(*a, queda=lambda h, u: h - u)),
  ("sin_uno", lambda *a: _d(*a, nuevo=lambda s, f: s * f)),
  ("antes", lambda *a: _d(*a, costo=lambda g, k, s: g * s * (s + 1) / 2)),
  ("lineal", lambda *a: _d(*a, costo=lambda g, k, s: g * k)),
]
casos = [(0.5, 0, 1.0, 2, 10), (0.2, 1, 0.5, 3, 5), (0, 0, 0.4, 1, 4), (0.3, 0, 0.6, 0, 6)]
def describir(h, x, u, s, g): return f"hay={h}, x={x}, necesita={u}, sin={s} y gente={g}"
`,
      errores: [
        { id: "todo_o_nada", mensaje: "Trata una entrega parcial como si no hubiera llegado nada. Se multiplica por la fracción que falta." },
        { id: "negativo", mensaje: "Las cargas que quedan pueden ser negativas. El menor valor es cero." },
        { id: "sin_uno", mensaje: "No suma el día de hoy a los días sin ayuda." },
        { id: "antes", mensaje: "Calcula el costo con los días sin ayuda de la mañana. Se usan los del final del día." },
        { id: "lineal", mensaje: "El costo crece en proporción a los días. Debe usar k(k + 1)/2." } ] },
    { id: "P2", titulo: "Primero el que lleva más días sin ayuda", tipo: "codigo", funcion: "repartir", tema: "reglas",
      enunciado: "Cada municipio i tiene <code>sin[i]</code> días sin ayuda, <code>abierta[i]</code> dice si se puede llegar y <code>faltan[i]</code> son las cargas que necesita hoy. Hay <code>cargas</code> disponibles. Recorra los municipios con la vía abierta, del que lleva más días sin ayuda al que lleva menos, y dé a cada uno lo que necesita mientras alcance. Si hay empate, primero el de menor número. Devuelva la lista de cargas de cada municipio.",
      inicial: "def repartir(sin, abierta, faltan, cargas):\n    x = [0] * len(sin)\n    ...\n    return x\n",
      prueba: `
def _r(s, a, f, c, orden=lambda s, f, i: -s[i], abierta=True, parcial=True):
    x = [0] * len(s)
    for i in sorted(range(len(s)), key=lambda i: orden(s, f, i)):
        if a[i] or not abierta:
            d = min(f[i], c) if parcial else (f[i] if f[i] <= c else 0); x[i] = d; c -= d
    return x
def correcta(*a): return _r(*a)
def _sinlim(s, a, f, c): return [q if b else 0 for q, b in zip(f, a)]
def _uno(s, a, f, c):
    x = [0] * len(s)
    for i in sorted(range(len(s)), key=lambda i: -s[i]):
        if a[i] and c > 0 and f[i] > 0: x[i] = 1; c -= 1
    return x
errores = [
  ("cerradas", lambda *a: _r(*a, abierta=False)),
  ("en_orden", lambda *a: _r(*a, orden=lambda s, f, i: i)),
  ("menos_dias", lambda *a: _r(*a, orden=lambda s, f, i: s[i])),
  ("sin_limite", _sinlim),
  ("completo", lambda *a: _r(*a, parcial=False)),
  ("de_a_una", _uno),
]
casos = [([1, 4, 0, 2], [True, False, True, True], [2, 3, 1, 2], 3), ([0, 3, 2, 1], [True, True, True, False], [2, 2, 3, 1], 4), ([2, 2, 5], [True, True, True], [1, 2, 3], 9)]
def describir(s, a, f, c): return f"sin={s}, abierta={a}, faltan={f} y cargas={c}"
`,
      errores: [
        { id: "cerradas", mensaje: "Envía cargas a un municipio con la vía cerrada." },
        { id: "en_orden", mensaje: "Recorre los municipios por su número. Se ordenan por los días sin ayuda." },
        { id: "menos_dias", mensaje: "Comienza por el que lleva menos días sin ayuda." },
        { id: "sin_limite", mensaje: "Entrega más cargas de las que hay." },
        { id: "completo", mensaje: "Si no alcanza para todo lo que necesita un municipio, no le da nada. Se le entrega lo que quede." },
        { id: "de_a_una", mensaje: "Da una sola carga a cada municipio. Se entrega todo lo que necesita mientras alcance." } ] },
    { id: "P3", titulo: "Reparto según la reducción del costo futuro", tipo: "codigo", funcion: "segun_valor", tema: "valor",
      enunciado: "<code>V[i][x]</code> es el costo futuro del municipio i si hoy recibe x cargas. Entregue las cargas de una en una. Cada carga va al municipio donde más reduce el costo futuro, con lo que ya se le asignó. Pare cuando no queden <code>cargas</code>, cuando no haya más posiciones en las listas o cuando ninguna carga reduzca el costo. Si hay empate, el de menor número. Devuelva la lista de cargas.",
      inicial: "def segun_valor(V, cargas):\n    x = [0] * len(V)\n    ...\n    return x\n",
      prueba: `
def _s(V, c, gana=lambda v, x: v[x] - v[x + 1], para=True):
    x = [0] * len(V)
    for _ in range(c):
        P = [i for i in range(len(V)) if x[i] + 1 < len(V[i])]
        if not P: break
        j = max(P, key=lambda i: gana(V[i], x[i]))
        if para and V[j][x[j]] - V[j][x[j] + 1] <= 0: break
        x[j] += 1
    return x
def correcta(V, c): return _s(V, c)
errores = [
  ("nivel", lambda V, c: _s(V, c, lambda v, x: v[x])),
  ("primera", lambda V, c: _s(V, c, lambda v, x: v[0] - v[1])),
  ("sin_parar", lambda V, c: _s(V, c, para=False)),
  ("menos", lambda V, c: _s(V, c, lambda v, x: v[x + 1] - v[x])),
  ("acumulada", lambda V, c: _s(V, c, lambda v, x: v[0] - v[x + 1])),
]
casos = [([[76, 48, 33, 20], [84, 55, 53, 56], [51, 40, 29, 24]], 5), ([[73, 44, 25, 10], [81, 83, 85, 88], [96, 84, 85, 87]], 5)]
def describir(V, c): return f"V={V} y cargas={c}"
`,
      errores: [
        { id: "nivel", mensaje: "Entrega al municipio con mayor costo futuro. Se compara cuánto baja con una carga más." },
        { id: "primera", mensaje: "Usa siempre la reducción de la primera carga. Después de cada entrega se calcula la de la siguiente." },
        { id: "sin_parar", mensaje: "Sigue entregando cuando la carga ya no reduce el costo. Es mejor guardarla para mañana." },
        { id: "menos", mensaje: "Entrega donde la carga reduce menos el costo." },
        { id: "acumulada", mensaje: "Compara la reducción total desde cero. Se compara solo la de la próxima carga." } ] },
    { id: "P4", titulo: "Objetivos con varios días", tipo: "codigo", funcion: "objetivos", tema: "valor",
      enunciado: "<code>costos[t]</code> es el costo del día t y <code>V[t]</code>, el valor que la red da después de la entrega de ese día. V tiene un elemento más que costos. El objetivo del último día es su costo más gamma por el último V. El del día t es costos[t] + gamma · ((1 − lam) · V[t + 1] + lam · objetivo del día t + 1). Devuelva la lista de objetivos.",
      inicial: "def objetivos(costos, V, gamma, lam):\n    G = V[-1]\n    lista = []\n    for t in reversed(range(len(costos))):\n        ...\n    return ...\n",
      prueba: `
def _o(C, V, g, l, paso=None):
    G, r = V[-1], []; paso = paso or (lambda c, v, G: c + g * ((1 - l) * v + l * G))
    for t in reversed(range(len(C))): G = paso(C[t], V[t + 1], G); r.append(G)
    return r[::-1]
def correcta(C, V, g, l): return _o(C, V, g, l)
errores = [
  ("un_paso", lambda C, V, g, l: _o(C, V, g, 0)),
  ("observado", lambda C, V, g, l: _o(C, V, g, 1)),
  ("cambiados", lambda C, V, g, l: _o(C, V, g, 1 - l)),
  ("mismo_dia", lambda C, V, g, l: [c + g * ((1 - l) * v + l * h) for c, v, h in zip(C, V, correcta(C, V, g, l)[1:] + [V[-1]])]),
  ("al_reves", lambda C, V, g, l: correcta(C, V, g, l)[::-1]),
  ("sin_descuento", lambda C, V, g, l: _o(C, V, 1, l)),
]
casos = [([4, 0, 10], [20, 12, 15, 8], .9, .8), ([1, 2], [5, 9, 3], .5, .3), ([6], [3, 10], .9, .7)]
def describir(C, V, g, l): return f"costos={C}, V={V}, gamma={g} y lam={l}"
`,
      errores: [
        { id: "un_paso", mensaje: "Usa solo el valor del día siguiente. Falta combinarlo con el objetivo del día siguiente." },
        { id: "observado", mensaje: "Usa solo los costos observados y el último valor. Falta combinarlos con V." },
        { id: "cambiados", mensaje: "Los pesos lam y 1 − lam están cambiados." },
        { id: "mismo_dia", mensaje: "Usa el valor del mismo día. Se usa el que la red da después de la entrega del día siguiente." },
        { id: "al_reves", tema: "python", mensaje: "La lista está al revés. El primer objetivo corresponde al primer día." },
        { id: "sin_descuento", mensaje: "Falta el descuento gamma." } ] },
    { id: "P5", titulo: "Pérdida de PPO para un reparto", tipo: "codigo", funcion: "perdida", tema: "ppo",
      enunciado: "El reparto de un día se decide carga por carga. <code>antes</code> y <code>ahora</code> tienen la probabilidad de cada una de esas decisiones con la política que simuló y con la actual, y <code>ventaja</code>, la ventaja de cada una, calculada con costos. Para cada decisión, la razón es ahora/antes y la pérdida es el máximo entre razón · ventaja y la razón limitada al intervalo de 1 − corte a 1 + corte, por la ventaja. Devuelva el promedio.",
      inicial: "def perdida(antes, ahora, ventaja, corte):\n    ...\n",
      prueba: `
def _p(A, B, G, k, une=max, limita=True, razon=lambda a, b: b / a, final=lambda x: sum(x) / len(x)):
    r = []
    for a, b, g in zip(A, B, G):
        q = razon(a, b); c = min(max(q, 1 - k), 1 + k) if limita else q; r.append(une(q * g, c * g))
    return final(r)
def correcta(*a): return _p(*a)
errores = [
  ("minimo", lambda *a: _p(*a, une=min)),
  ("sin_corte", lambda *a: _p(*a, limita=False)),
  ("invertida", lambda *a: _p(*a, razon=lambda a, b: a / b)),
  ("suma", lambda *a: _p(*a, final=sum)),
  ("solo_corte", lambda *a: _p(*a, une=lambda x, y: y)),
]
casos = [([.2, .5, .4], [.4, .3, .4], [-3.0, 2.0, 1.0], .2), ([.5, .25], [.9, .1], [4.0, -2.0], .2), ([.3], [.33], [-1.0], .2)]
def describir(A, B, G, k): return f"antes={A}, ahora={B}, ventaja={G} y corte={k}"
`,
      errores: [
        { id: "minimo", mensaje: "Con costos se toma el máximo. El mínimo se usa cuando se maximizan ganancias." },
        { id: "sin_corte", mensaje: "No limita la razón." },
        { id: "invertida", mensaje: "La razón está invertida. Es la probabilidad actual dividida por la anterior." },
        { id: "suma", mensaje: "Devuelve la suma. Se pide el promedio." },
        { id: "solo_corte", mensaje: "Usa solo la razón limitada. Falta compararla con la razón sin límite." } ] },
    { id: "P6", titulo: "Comparación por municipio", tipo: "codigo", funcion: "comparar", tema: "equidad",
      enunciado: "<code>actual</code> y <code>nueva</code> tienen el costo de cada municipio con dos políticas, y <code>gente</code>, los miles de personas. Devuelva la tupla (cambio del costo total, número del municipio con mayor costo por persona con la política nueva, lista de los municipios que empeoran). El cambio es nueva menos actual, dividido por actual.",
      inicial: "def comparar(actual, nueva, gente):\n    ...\n    return ...\n",
      prueba: `
def _c(A, B, G, cambio=None, peor=None, lista=None):
    n = range(len(A)); return (sum(B) - sum(A)) / sum(A) if cambio is None else cambio(A, B), max(n, key=(lambda i: B[i] / G[i]) if peor is None else (lambda i: peor(A, B, G, i))), [i for i in n if (B[i] > A[i] if lista is None else lista(A, B, i))]
def correcta(A, B, G): return _c(A, B, G)
errores = [
  ("sin_dividir", lambda A, B, G: _c(A, B, G, peor=lambda A, B, G, i: B[i])),
  ("peor_actual", lambda A, B, G: _c(A, B, G, peor=lambda A, B, G, i: A[i] / G[i])),
  ("mejoran", lambda A, B, G: _c(A, B, G, lista=lambda A, B, i: B[i] < A[i])),
  ("signo", lambda A, B, G: _c(A, B, G, cambio=lambda A, B: (sum(A) - sum(B)) / sum(A))),
  ("base", lambda A, B, G: _c(A, B, G, cambio=lambda A, B: (sum(B) - sum(A)) / sum(B))),
  ("promedio", lambda A, B, G: _c(A, B, G, cambio=lambda A, B: sum((b - a) / a for a, b in zip(A, B)) / len(A))),
]
casos = [([100, 60, 90], [140, 50, 40], [14, 4, 5]), ([80, 80, 120], [70, 90, 60], [10, 5, 3]), ([50, 40], [50, 20], [5, 2])]
def describir(A, B, G): return f"actual={A}, nueva={B} y gente={G}"
`,
      errores: [
        { id: "sin_dividir", mensaje: "Busca el mayor costo sin dividir por la población. Un municipio grande casi siempre tendrá el mayor." },
        { id: "peor_actual", mensaje: "Busca el peor municipio con la política actual. Se pide con la nueva." },
        { id: "mejoran", mensaje: "La lista tiene los municipios que mejoran. Se piden los que empeoran." },
        { id: "signo", mensaje: "El signo del cambio está invertido. Una reducción del costo es negativa." },
        { id: "base", mensaje: "Divide por el costo de la política nueva. Se divide por el de la actual." },
        { id: "promedio", mensaje: "Promedia los cambios de cada municipio. Se compara el costo total." } ] },
  ];

  const api = { id: "s14", titulo: "Semana 14 · Distribución de ayuda después de un desastre", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se calcula el costo de privación, el efecto de una vía que se puede cerrar, el reparto según el valor y el costo de cada municipio. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "La simulación de un día, dos repartos, los objetivos del valor, la pérdida de PPO y la comparación por municipio se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s14 = api;
})(typeof window !== "undefined" ? window : globalThis);
