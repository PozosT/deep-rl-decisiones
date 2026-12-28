// Ejercicios de la semana 12. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s12/capitulo.html", LEC = "../semanas/s12/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    modelo: ["Formulación", CAP + "#modelo"],
    sucesos: ["Costo entre dos decisiones", CAP + "#sucesos"],
    reglas: ["Reglas de prioridad", CAP + "#reglas"],
    plan: ["Optimización repetida", CAP + "#plan"],
    grafo: ["Red de grafos", CAP + "#grafo"],
    ppo: ["PPO con descuento por hora", CAP + "#ppo"],
    resultados: ["Resultados", CAP + "#resultados"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Problema de diez trabajos", tipo: "opcion", tema: "lectura",
      enunciado: "¿Qué tardó 26 años en el problema de diez trabajos y diez máquinas?",
      opciones: [
        { texto: "Reunir los datos de la planta.", error: "datos", mensaje: "Los datos caben en media página y se publicaron en 1963." },
        { texto: "Demostrar cuál es el menor tiempo posible.", ok: true },
        { texto: "Encontrar una regla de prioridad que terminara todos los trabajos.", error: "regla", mensaje: "Cualquier regla termina los trabajos. Lo difícil fue demostrar que ninguna solución tarda menos de 930." } ] },
    { id: "L2", titulo: "Tres órdenes", tipo: "opcion", tema: "lectura",
      enunciado: "En la tabla de las tres órdenes, ¿por qué la regla de atender primero la que vence antes no obtiene el menor costo?",
      opciones: [
        { texto: "Porque atiende la C antes que la A, y cada hora de atraso de la A cuesta el doble.", ok: true },
        { texto: "Porque la B debía ir al final.", error: "b_final", mensaje: "En la mejor solución la B también va primero. La diferencia está en las otras dos." },
        { texto: "Porque las órdenes largas siempre van primero.", error: "largas", mensaje: "La más larga es la A, y en la mejor solución va en segundo lugar. La razón está en los pesos." } ] },
    { id: "L3", titulo: "Orden urgente", tipo: "opcion", tema: "lectura",
      enunciado: "Con las órdenes D y E, los dos planes tenían costo cero a las ocho. ¿En qué se diferenciaban?",
      opciones: [
        { texto: "Uno de los dos dejaba órdenes atrasadas.", error: "atrasadas", mensaje: "Ninguno dejaba atrasos con las dos órdenes que había. La diferencia aparece cuando llega la F." },
        { texto: "Si se comienza con la E, la máquina queda libre pronto y puede atender a tiempo una orden urgente que llegue.", ok: true },
        { texto: "En nada, y por eso da lo mismo cuál se escoja.", error: "igual", mensaje: "Cuando llega la F, un plan cuesta 12 y el otro cuesta cero." } ] },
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

  // Una secuencia de órdenes [horas, plazo, peso] en una máquina
  const costoDe = (O, s, f = (a, p) => p * Math.max(a, 0)) => { let t = 0, c = 0; for (const j of s) { t += O[j][0]; c += f(t - O[j][1], O[j][2]); } return c; };
  const por = (O, f) => O.map((_, i) => i).sort((a, b) => f(O[a]) - f(O[b]) || a - b), SEIS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const letras = s => s.map(i => "ABC"[i]).join(", "), filasO = O => O.map((o, i) => ["ABC"[i], ...o]), azarO = g => Array.from({ length: 3 }, () => { const h = g.entero(2, 7); return [h, h + g.entero(0, 7), g.uno([1, 2, 4])]; });
  const urg = (w, h, hol, k, m) => w / h * Math.exp(-Math.max(hol, 0) / (k * m));

  const modelamiento = [
    { id: "M1", titulo: "Elementos de un laboratorio clínico", tipo: "clasificar", tema: "modelo", categorias: partes, pistas: pistasP,
      enunciado: "Un laboratorio analiza muestras de sangre. Cada muestra pasa por la centrífuga y después por uno o dos equipos. Las muestras llegan durante todo el día y cada una tiene una hora prometida. Cuando un equipo queda libre, se escoge la muestra que sigue. Clasifique cada elemento.",
      elementos: [
        { texto: "Las muestras que esperan en cada equipo y su hora prometida", es: "estado" },
        { texto: "Los minutos que le faltan al equipo que está ocupado", es: "estado" },
        { texto: "La muestra que pasa ahora por el equipo libre", es: "decision" },
        { texto: "La hora en que llega la próxima muestra", es: "azar" },
        { texto: "Las horas de retraso de cada resultado, multiplicadas por su prioridad", es: "costo" },
        { texto: "El orden de los equipos por los que pasa cada tipo de examen", es: "dato" } ] },
    { id: "M2", titulo: "Costo de una secuencia", tipo: "numero", tema: "lectura", tolerancia: 0.01,
      datos: g => ({ O: azarO(g), s: g.uno(SEIS.slice(1)) }),
      enunciado: d => `Una máquina tiene tres órdenes. El plazo se cuenta en horas desde ahora, y cada hora de atraso cuesta el peso de la orden.${tabla(["Orden", "Horas", "Plazo", "Peso"], filasO(d.O))}Se atienden en el orden ${letras(d.s)}. ¿En qué hora termina la segunda orden que se atiende y cuál es el costo total?`,
      casillas: ["Hora en que termina la segunda", "Costo total"],
      solucion: d => [d.O[d.s[0]][0] + d.O[d.s[1]][0], costoDe(d.O, d.s)],
      errores: [
        { id: "tabla", valor: d => [d.O[0][0] + d.O[1][0], costoDe(d.O, [0, 1, 2])], mensaje: "Atendió las órdenes como aparecen en la tabla. Use el orden que dice el enunciado." },
        { id: "sin_peso", valor: d => [d.O[d.s[0]][0] + d.O[d.s[1]][0], costoDe(d.O, d.s, a => Math.max(a, 0))], mensaje: "Sumó las horas de atraso sin multiplicarlas por el peso de cada orden." },
        { id: "adelanto", valor: d => [d.O[d.s[0]][0] + d.O[d.s[1]][0], costoDe(d.O, d.s, (a, p) => p * a)], mensaje: "Restó las horas de adelanto. Una orden que termina antes del plazo cuesta cero." },
        { id: "horas_solas", valor: d => [d.O[d.s[1]][0], suma(d.O.map(o => o[2] * Math.max(o[0] - o[1], 0)))], mensaje: "Contó cada orden como si comenzara en la hora cero. La segunda comienza cuando termina la primera." } ],
      general: "Se suman las horas en el orden en que se atienden para saber cuándo termina cada una. El atraso es esa hora menos el plazo, si es positivo, y se multiplica por el peso." },
    { id: "M3", titulo: "Regla del plazo y mejor secuencia", tipo: "numero", tema: "reglas", tolerancia: 0.01,
      datos: g => { for (;;) { const O = azarO(g); if (new Set(O.map(o => o[1])).size === 3 && costoDe(O, por(O, o => o[1])) > Math.min(...SEIS.map(s => costoDe(O, s)))) return { O }; } },
      enunciado: d => `Una máquina tiene tres órdenes que ya están disponibles.${tabla(["Orden", "Horas", "Plazo", "Peso"], filasO(d.O))}Cada hora de atraso cuesta el peso de la orden. Calcule el costo de atender primero la que vence antes y el menor costo posible.`,
      casillas: ["Costo con la regla del plazo", "Menor costo posible"],
      solucion: d => [costoDe(d.O, por(d.O, o => o[1])), Math.min(...SEIS.map(s => costoDe(d.O, s)))],
      errores: [
        { id: "igual", valor: d => { const c = costoDe(d.O, por(d.O, o => o[1])); return [c, c]; }, mensaje: "Supuso que la regla del plazo da el menor costo. Pruebe las otras secuencias. Son seis en total." },
        { id: "sin_peso", valor: d => [costoDe(d.O, por(d.O, o => o[1]), a => Math.max(a, 0)), Math.min(...SEIS.map(s => costoDe(d.O, s, a => Math.max(a, 0))))], mensaje: "Contó las horas de atraso sin el peso de cada orden." },
        { id: "corta", valor: d => [costoDe(d.O, por(d.O, o => o[0])), Math.min(...SEIS.map(s => costoDe(d.O, s)))], mensaje: "En la primera respuesta atendió primero la más corta. La regla pide la que vence antes." } ],
      general: "Con tres órdenes hay seis secuencias. Se calcula el costo de cada una y se escoge el menor. La regla del plazo es una de las seis." },
    { id: "M4", titulo: "Costo entre dos decisiones", tipo: "numero", tema: "sucesos", tolerancia: 0.011,
      datos: g => { const t = g.entero(20, 40), h = g.entero(2, 5); return { t, h, v: [t - g.entero(1, 8), t + g.entero(1, h - 1), t + h + g.entero(1, 6)], w: [g.uno([1, 2, 4]), g.uno([1, 2, 4]), g.uno([1, 2, 4])] }; },
      enunciado: d => `La decisión actual se toma en la hora ${d.t} y la siguiente será ${d.h} horas después. En la planta hay tres órdenes y ninguna termina en ese intervalo.${tabla(["Orden", "A", "B", "C"], [["Plazo, en horas", ...d.v], ["Peso", ...d.w]])}Se paga el peso de una orden por cada hora en que está atrasada. ¿Cuántas horas de este intervalo está atrasada la B y cuál es el costo del intervalo?`,
      casillas: ["Horas de atraso de la B en el intervalo", "Costo del intervalo"],
      solucion: d => [d.t + d.h - d.v[1], d.w[0] * d.h + d.w[1] * (d.t + d.h - d.v[1])],
      errores: [
        { id: "acumulado", valor: d => [d.t + d.h - d.v[1], d.w[0] * (d.t + d.h - d.v[0]) + d.w[1] * (d.t + d.h - d.v[1])], mensaje: "Para la A contó todo el atraso desde su plazo. Las horas anteriores a esta decisión ya se cobraron en los intervalos anteriores." },
        { id: "b_completa", valor: d => [d.h, (d.w[0] + d.w[1]) * d.h], mensaje: "La B se atrasa a mitad del intervalo. Solo se cuentan las horas después de su plazo." },
        { id: "solo_a", valor: d => [0, d.w[0] * d.h], mensaje: "La B estaba a tiempo al comenzar el intervalo, y su plazo se cumple antes de que termine." },
        { id: "todas", valor: d => [d.t + d.h - d.v[1], d.w[0] * d.h + d.w[1] * (d.t + d.h - d.v[1]) + d.w[2] * d.h], mensaje: "La C no está atrasada en este intervalo, porque su plazo es posterior." } ],
      general: "Para cada orden se cuentan las horas del intervalo que están después de su plazo, y se multiplican por el peso." },
    { id: "M5", titulo: "Objetivo con descuento por hora", tipo: "numero", tema: "ppo", tolerancia: 0.011,
      datos: g => ({ c: g.entero(0, 8), h: g.entero(2, 9), V: g.entero(20, 60), b: g.uno([.02, .05, .1]) }),
      enunciado: d => `Entre dos decisiones pasan ${d.h} horas y se acumula un costo de ${d.c}. La red estima que desde la siguiente decisión el costo futuro es ${d.V}. El descuento es e elevado a −${con(d.b)} por el número de horas. Calcule el factor de descuento de este intervalo y el objetivo para el valor del estado actual.`,
      casillas: ["Factor de descuento", "Objetivo"],
      solucion: d => { const f = Math.exp(-d.b * d.h); return [redondo(f), redondo(d.c + f * d.V)]; },
      errores: [
        { id: "una_hora", valor: d => { const f = Math.exp(-d.b); return [redondo(f), redondo(d.c + f * d.V)]; }, mensaje: "Descontó una sola hora. El intervalo dura más, y el exponente se multiplica por las horas." },
        { id: "todo", valor: d => { const f = Math.exp(-d.b * d.h); return [redondo(f), redondo(f * (d.c + d.V))]; }, mensaje: "El factor es correcto. Se aplica al costo futuro y no al costo que se acumuló en el intervalo." },
        { id: "lineal", valor: d => [redondo(1 - d.b * d.h), redondo(d.c + (1 - d.b * d.h) * d.V)], mensaje: "Restó el descuento de forma lineal. El factor es una exponencial." },
        { id: "signo", valor: d => { const f = Math.exp(d.b * d.h); return [redondo(f), redondo(d.c + f * d.V)]; }, mensaje: "El factor quedó mayor que 1. El exponente es negativo." } ],
      general: "El factor es e elevado a menos la tasa por las horas. El objetivo es el costo del intervalo más el factor por el valor de la siguiente decisión." },
    { id: "M6", titulo: "Índice de urgencia", tipo: "numero", tema: "reglas", tolerancia: 0.006,
      datos: g => { const t = g.entero(10, 30), f = () => { const h = g.entero(1, 4), r = h + g.entero(1, 5); return { h, r, v: t + r + g.entero(1, 9), w: g.uno([1, 2, 4]) }; }; return { t, a: f(), b: f(), k: g.uno([1.5, 2, 3]) }; },
      enunciado: d => `Son las ${d.t} horas y dos órdenes esperan la misma máquina.${tabla(["Orden", "Horas en esta máquina", "Horas que faltan en total", "Plazo", "Peso"], [["A", d.a.h, d.a.r, d.a.v, d.a.w], ["B", d.b.h, d.b.r, d.b.v, d.b.w]])}El índice de urgencia es (peso / horas en esta máquina) · e^(−holgura / ${con(redondo(d.k * 2.4, 1))}). La holgura es el plazo menos la hora actual y menos las horas que faltan en total. Calcule la holgura de la A y los dos índices.`,
      casillas: ["Holgura de la A", "Índice de la A", "Índice de la B"],
      solucion: d => { const f = o => redondo(urg(o.w, o.h, o.v - d.t - o.r, d.k, 2.4)); return [d.a.v - d.t - d.a.r, f(d.a), f(d.b)]; },
      errores: [
        { id: "sin_faltan", valor: d => { const f = o => redondo(urg(o.w, o.h, o.v - d.t, d.k, 2.4)); return [d.a.v - d.t, f(d.a), f(d.b)]; }, mensaje: "A la holgura le falta restar el trabajo que queda. Una orden con mucho trabajo pendiente tiene menos margen." },
        { id: "solo_esta", valor: d => { const f = o => redondo(urg(o.w, o.h, o.v - d.t - o.h, d.k, 2.4)); return [d.a.v - d.t - d.a.h, f(d.a), f(d.b)]; }, mensaje: "Restó solo las horas de esta máquina. Se restan todas las que faltan hasta terminar la orden." },
        { id: "sin_actual", valor: d => { const f = o => redondo(urg(o.w, o.h, o.v - o.r, d.k, 2.4)); return [d.a.v - d.a.r, f(d.a), f(d.b)]; }, mensaje: "El plazo se mide desde la hora actual. Falta restarla." },
        { id: "sin_peso", valor: d => { const f = o => redondo(urg(1, o.h, o.v - d.t - o.r, d.k, 2.4)); return [d.a.v - d.t - d.a.r, f(d.a), f(d.b)]; }, mensaje: "La holgura es correcta. En el índice falta el peso de cada orden." } ],
      general: "Primero se calcula la holgura de cada orden. Después se divide el peso por las horas en esta máquina y se multiplica por la exponencial." },
    { id: "M7", titulo: "Mensajes entre órdenes y máquinas", tipo: "numero", tema: "grafo", tolerancia: 0.011,
      datos: g => ({ h: [g.entero(1, 5), g.entero(1, 5), g.entero(1, 5), g.entero(1, 5)], n: g.uno([[1, 2, 2, 1], [2, 1, 2, 2], [2, 2, 1, 2]]), a: g.uno([.1, .2, .5]) }),
      enunciado: d => `Cuatro órdenes esperan en la planta. Cada una está unida con su máquina actual y con la siguiente.${tabla(["Orden", "A", "B", "C", "D"], [["Horas en la máquina actual", ...d.h], ["Máquina actual", "Impresión", "Impresión", "Barnizado", "Laminado"], ["Máquina siguiente", d.n[0] === 1 ? "Barnizado" : "Laminado", d.n[1] === 1 ? "Barnizado" : "Laminado", "Troquelado", "Troquelado"]])}En la primera parte, cada máquina recibe la suma de las horas de las órdenes que están <b>ahora</b> en ella. En la segunda, cada orden recibe el número de su máquina <b>siguiente</b>. El puntaje de una orden es 10 menos sus horas y menos ${con(d.a)} por lo que recibió. Calcule lo que recibe el Barnizado y los puntajes de la A y de la B.`,
      casillas: ["Número que recibe el Barnizado", "Puntaje de la A", "Puntaje de la B"],
      solucion: d => { const m = { 1: d.h[2], 2: d.h[3] }; return [d.h[2], redondo(10 - d.h[0] - d.a * m[d.n[0]]), redondo(10 - d.h[1] - d.a * m[d.n[1]])]; },
      errores: [
        { id: "actual", valor: d => { const i = d.h[0] + d.h[1]; return [d.h[2], redondo(10 - d.h[0] - d.a * i), redondo(10 - d.h[1] - d.a * i)]; }, mensaje: "Cada orden recibió el número de su máquina actual. En la segunda parte se usa la máquina siguiente." },
        { id: "sin_mensaje", valor: d => [d.h[2], 10 - d.h[0], 10 - d.h[1]], mensaje: "El puntaje solo usa los datos de la propia orden. Falta lo que recibió de la máquina siguiente." },
        { id: "vienen", valor: d => { const b = d.h[2] + (d.n[0] === 1 ? d.h[0] : 0) + (d.n[1] === 1 ? d.h[1] : 0), l = d.h[3] + (d.n[0] === 2 ? d.h[0] : 0) + (d.n[1] === 2 ? d.h[1] : 0), m = { 1: b, 2: l }; return [b, redondo(10 - d.h[0] - d.a * m[d.n[0]]), redondo(10 - d.h[1] - d.a * m[d.n[1]])]; }, mensaje: "Sumó también las órdenes que irán después a esa máquina. En la primera parte solo cuentan las que están ahora en ella." },
        { id: "sin_factor", valor: d => { const m = { 1: d.h[2], 2: d.h[3] }; return [d.h[2], 10 - d.h[0] - m[d.n[0]], 10 - d.h[1] - m[d.n[1]]]; }, mensaje: "Restó lo que recibió la orden sin multiplicarlo por su coeficiente." } ],
      general: "Cada máquina suma las horas de las órdenes que están en ella. Cada orden toma el número de su máquina siguiente, y con él se calcula el puntaje." },
    { id: "M8", titulo: "Dos planes y una orden que puede llegar", tipo: "numero", tema: "plan", tolerancia: 0.011,
      datos: g => { const e = g.entero(1, 3), D = g.entero(6, 9), t = g.entero(e, 3), h = g.entero(2, 4); return { e, D, t, h, v: t + h + g.entero(0, 2), w: g.uno([2, 4]), p: g.uno([.1, .2, .25, .4]), m: g.uno([.5, 1, 1.5]) }; },
      enunciado: d => `Una máquina tiene dos órdenes con plazo amplio. La D dura ${d.D} horas y la E, ${d.e}. En la hora ${d.t} puede llegar, con probabilidad ${con(d.p)}, una orden urgente que dura ${d.h} horas, vence en la hora ${d.v} y pesa ${d.w}. Una orden que ya comenzó no se interrumpe. La urgente pasa primero apenas la máquina queda libre. Si se comienza con la E, la máquina está libre cuando llega la urgente. Calcule cuánto cuesta el atraso de la urgente si se comenzó con la D y ella llega, y el costo esperado de comenzar con la D. Comenzar con la E tiene un costo adicional seguro de ${con(d.m)} por otros motivos. ¿Desde qué probabilidad conviene comenzar con la E?`,
      casillas: ["Costo si llega y se comenzó con la D", "Costo esperado de comenzar con la D", "Probabilidad desde la que conviene la E"],
      solucion: d => { const c = d.w * (d.D + d.h - d.v); return [c, redondo(d.p * c), redondo(d.m / c)]; },
      errores: [
        { id: "llega_libre", valor: d => { const c = d.w * Math.max(d.t + d.D + d.h - d.v, 0); return [c, redondo(d.p * c), redondo(d.m / c)]; }, mensaje: "Contó las horas de la D desde que llega la urgente. La D comenzó en la hora cero." },
        { id: "seguro", valor: d => { const c = d.w * (d.D + d.h - d.v); return [c, c, redondo(d.m / c)]; }, mensaje: "La orden urgente no llega siempre. El costo se multiplica por la probabilidad." },
        { id: "sin_horas", valor: d => { const c = d.w * Math.max(d.D - d.v, 0); return [c, redondo(d.p * c), c ? redondo(d.m / c) : 0]; }, mensaje: "La urgente termina después de sus propias horas. Súmelas a la hora en que comienza." } ],
      general: "La urgente comienza cuando termina la D y dura sus horas. El atraso se multiplica por el peso y después por la probabilidad. En el límite, la probabilidad por ese costo es igual al costo adicional de comenzar con la E." },
    { id: "M9", titulo: "Recomendación al jefe de planta", tipo: "opcion", tema: "resultados",
      enunciado: `Se compararon tres maneras de escoger la siguiente orden, con las mismas órdenes simuladas.${tabla(["Regla", "Costo por orden", "Intervalo de la diferencia con la regla de hoy"], [["Regla de hoy", "5,8", "—"], ["Índice de urgencia", "3,1", "de −3,4 a −2,1"], ["Red de grafos", "2,6", "de −3,9 a −2,5"]])}El jefe pregunta qué conviene instalar primero. ¿Qué se le responde?`,
      opciones: [
        { texto: "La red, porque tiene el menor costo.", error: "minimo", mensaje: "La red es un poco mejor, y la pregunta es qué instalar primero. El índice obtiene casi el 90 % de la mejora con una fórmula que se puede revisar, y la red exige conectar los datos de todas las máquinas." },
        { texto: "El índice de urgencia. Obtiene casi toda la mejora, se calcula en una hoja de cálculo y sirve de referencia para evaluar después la red.", ok: true },
        { texto: "La regla de hoy, hasta que la red sea mucho mejor que el índice.", error: "esperar", mensaje: "El índice ya mejora la regla de hoy con un intervalo que no incluye el cero. No hace falta esperar." },
        { texto: "No se puede responder, porque los costos son simulados.", error: "simulados", mensaje: "La simulación permite recomendar una prueba en la planta. Se dice que los costos son simulados y se vigila el resultado." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Costo de una secuencia con llegadas", tipo: "codigo", funcion: "costo", tema: "lectura",
      enunciado: "Cada orden de <code>ordenes</code> es una tupla (llega, horas, plazo, peso). <code>secuencia</code> tiene los números de las órdenes como se atienden en una sola máquina. Una orden no puede comenzar antes de llegar. Devuelva la suma del peso por las horas de atraso.",
      inicial: "def costo(ordenes, secuencia):\n    t = 0\n    total = 0\n    for j in secuencia:\n        llega, horas, plazo, peso = ordenes[j]\n        ...\n    return total\n",
      prueba: `
def _c(O, s, inicio=max, f=lambda a, w: w * max(a, 0)):
    t = c = 0
    for j in s:
        r, h, d, w = O[j]; t = inicio(t, r) + h; c += f(t - d, w)
    return c
def correcta(O, s): return _c(O, s)
errores = [
  ("sin_llegada", lambda O, s: _c(O, s, lambda t, r: t)),
  ("sin_peso", lambda O, s: _c(O, s, f=lambda a, w: max(a, 0))),
  ("adelanto", lambda O, s: _c(O, s, f=lambda a, w: w * a)),
  ("tabla", lambda O, s: _c(O, sorted(s))),
  ("cuenta", lambda O, s: _c(O, s, f=lambda a, w: w * (a > 0))),
]
casos = [([(0, 5, 6, 4), (7, 4, 8, 2), (2, 3, 20, 1)], [1, 0, 2]), ([(0, 5, 9, 4), (0, 4, 5, 4), (0, 3, 8, 2)], [1, 0, 2]), ([(3, 2, 6, 1), (0, 1, 1, 2)], [1, 0]), ([(4, 2, 5, 3)], [0])]
def describir(O, s): return f"ordenes={O} y secuencia={s}"
`,
      errores: [
        { id: "sin_llegada", mensaje: "Comienza una orden antes de que llegue. La máquina espera hasta la hora de llegada si todavía no está." },
        { id: "sin_peso", mensaje: "Suma las horas de atraso sin multiplicarlas por el peso." },
        { id: "adelanto", mensaje: "Resta el adelanto de las órdenes que terminan antes del plazo. En ese caso el costo es cero." },
        { id: "tabla", mensaje: "Recorre las órdenes por su número. Se atienden como dice la secuencia." },
        { id: "cuenta", mensaje: "Suma el peso una sola vez por orden atrasada. Se multiplica por las horas de atraso." } ] },
    { id: "P2", titulo: "Próximo suceso", tipo: "codigo", funcion: "proximo", tema: "sucesos",
      enunciado: "<code>libres</code> tiene la hora en que cada máquina termina lo que está haciendo y <code>listas</code>, la hora en que cada orden queda disponible. Devuelva la hora del próximo suceso, que es la menor de todas las que están <b>después</b> de <code>t</code>. Si no hay ninguna, devuelva <code>None</code>.",
      inicial: "def proximo(t, libres, listas):\n    return ...\n",
      prueba: `
def _p(x): return min(x) if x else None
def correcta(t, L, R): return _p([x for x in [*L, *R] if x > t])
errores = [
  ("pasado", lambda t, L, R: _p([*L, *R])),
  ("igual", lambda t, L, R: _p([x for x in [*L, *R] if x >= t])),
  ("solo_maquinas", lambda t, L, R: _p([x for x in L if x > t])),
  ("solo_ordenes", lambda t, L, R: _p([x for x in R if x > t])),
  ("ultimo", lambda t, L, R: max([x for x in [*L, *R] if x > t], default=None)),
  ("falta", lambda t, L, R: (correcta(t, L, R) or t) - t),
]
casos = [(5, [5, 8, 3], [4, 7, 11]), (5, [5, 6, 3], [4, 7, 11]), (2, [0, 0], [2, 9, 4]), (10, [4, 10], [3, 8]), (6, [6, 12], [6, 15])]
def describir(t, L, R): return f"t={t}, libres={L} y listas={R}"
`,
      errores: [
        { id: "pasado", mensaje: "Devuelve una hora que ya pasó. Solo se cuentan las posteriores a t." },
        { id: "igual", mensaje: "Incluye los sucesos de la hora actual. El reloj no avanzaría." },
        { id: "solo_maquinas", mensaje: "Solo mira cuándo se libera una máquina. También ocurre algo cuando llega una orden." },
        { id: "solo_ordenes", mensaje: "Solo mira las órdenes. También ocurre algo cuando se libera una máquina." },
        { id: "ultimo", mensaje: "Devuelve el último suceso. Se pide el más cercano." },
        { id: "falta", mensaje: "Devuelve las horas que faltan. Se pide la hora del suceso, y None si no hay." } ] },
    { id: "P3", titulo: "Orden con mayor urgencia", tipo: "codigo", funcion: "elegir", tema: "reglas",
      enunciado: "Cada orden que espera es una tupla (horas, faltan, plazo, peso). <code>horas</code> es lo que dura en esta máquina y <code>faltan</code>, todo el trabajo que le queda. La holgura es plazo − t − faltan, y vale 0 si es negativa. El índice es (peso / horas) · exp(−holgura / k). Devuelva la posición de la orden con mayor índice.",
      inicial: "from math import exp\n\ndef elegir(espera, t, k):\n    return ...\n",
      prueba: `
from math import exp
def _e(E, f, m=max): return m(range(len(E)), key=lambda i: f(*E[i]))
def correcta(E, t, k): return _e(E, lambda h, r, d, w: w / h * exp(-max(d - t - r, 0) / k))
errores = [
  ("menor", lambda E, t, k: _e(E, lambda h, r, d, w: w / h * exp(-max(d - t - r, 0) / k), min)),
  ("sin_faltan", lambda E, t, k: _e(E, lambda h, r, d, w: w / h * exp(-max(d - t, 0) / k))),
  ("negativa", lambda E, t, k: _e(E, lambda h, r, d, w: w / h * exp(-(d - t - r) / k))),
  ("sin_horas", lambda E, t, k: _e(E, lambda h, r, d, w: w * exp(-max(d - t - r, 0) / k))),
  ("sin_peso", lambda E, t, k: _e(E, lambda h, r, d, w: 1 / h * exp(-max(d - t - r, 0) / k))),
  ("solo_plazo", lambda E, t, k: _e(E, lambda h, r, d, w: -d)),
]
casos = [([(5, 11, 19, 2), (1, 2, 21, 2), (5, 12, 17, 2), (4, 9, 12, 1), (3, 6, 22, 4)], 10, 5), ([(5, 8, 7, 2), (4, 10, 21, 4), (3, 9, 15, 2), (5, 9, 28, 2), (5, 9, 7, 4)], 10, 5), ([(2, 12, 26, 2), (2, 3, 20, 2), (5, 5, 14, 4)], 10, 5), ([(4, 4, 8, 1), (1, 2, 13, 2), (2, 2, 30, 4)], 10, 5), ([(6, 6, 12, 4), (2, 5, 15, 2), (1, 9, 40, 1)], 10, 5), ([(2, 4, 15, 1), (3, 5, 16, 4), (1, 6, 30, 1)], 10, 5)]
def describir(E, t, k): return f"espera={E}, t={t} y k={k}"
`,
      errores: [
        { id: "menor", mensaje: "Devuelve la orden con menor índice. La más urgente tiene el mayor." },
        { id: "sin_faltan", mensaje: "La holgura no descuenta el trabajo que falta. Una orden larga tiene menos margen." },
        { id: "negativa", mensaje: "Deja la holgura negativa, y el índice de una orden muy atrasada crece sin límite. Use cero en ese caso." },
        { id: "sin_horas", mensaje: "El índice no divide por las horas en esta máquina." },
        { id: "sin_peso", mensaje: "El índice no usa el peso de la orden." },
        { id: "solo_plazo", mensaje: "Escoge la que vence primero. El índice también usa las horas y el peso." } ] },
    { id: "P4", titulo: "Mensajes hacia las máquinas", tipo: "codigo", funcion: "mensajes", tema: "grafo",
      enunciado: "<code>h[j]</code> es la lista de números que representa la orden j, y <code>maquina[j]</code>, el número de la máquina con la que está unida. Devuelva una lista con <code>M</code> elementos. El elemento m es la suma, posición por posición, de las listas de las órdenes unidas con la máquina m. Si no hay ninguna, son ceros.",
      inicial: "def mensajes(h, maquina, M):\n    n = len(h[0])\n    suma = [[0] * n for m in range(M)]\n    ...\n    return suma\n",
      prueba: `
def correcta(h, q, M):
    return [[sum(x[i] for x, k in zip(h, q) if k == m) for i in range(len(h[0]))] for m in range(M)]
def _prom(h, q, M):
    return [[v / max(q.count(m), 1) for v in f] for m, f in enumerate(correcta(h, q, M))]
def _ultimo(h, q, M):
    s = [[0] * len(h[0]) for _ in range(M)]
    for x, k in zip(h, q): s[k] = list(x)
    return s
def _todo(h, q, M): return [[sum(x[i] for x in h) for i in range(len(h[0]))] for _ in range(M)]
def _total(h, q, M): return [sum(f) for f in correcta(h, q, M)]
def _sin(h, q, M): return [f for m, f in enumerate(correcta(h, q, M)) if m in q]
errores = [("promedio", _prom), ("reemplaza", _ultimo), ("todas", _todo), ("un_numero", _total), ("vacias", _sin)]
casos = [([[1, 2], [3, 0], [5, 1]], [0, 2, 0], 3), ([[1, 0, 2], [2, 2, 2], [0, 1, 1], [4, 0, 0]], [1, 1, 1, 0], 2), ([[7, 3]], [1], 3)]
def describir(h, q, M): return f"h={h}, maquina={q} y M={M}"
`,
      errores: [
        { id: "promedio", mensaje: "Divide por el número de órdenes. Con la suma la red distingue una cola corta de una larga." },
        { id: "reemplaza", mensaje: "Cada orden reemplaza a la anterior en lugar de sumarse. Queda solo la última." },
        { id: "todas", mensaje: "Todas las máquinas reciben lo mismo. Cada una suma solo las órdenes unidas con ella." },
        { id: "un_numero", mensaje: "Suma también las posiciones entre sí. Cada máquina recibe una lista de la misma longitud que la de una orden." },
        { id: "vacias", tema: "python", mensaje: "Faltan las máquinas sin órdenes. La lista debe tener M elementos, con ceros en esos casos." } ] },
    { id: "P5", titulo: "Costo futuro con descuento por hora", tipo: "codigo", funcion: "futuros", tema: "ppo",
      enunciado: "<code>costos[i]</code> es el costo entre la decisión i y la siguiente, y <code>horas[i]</code>, lo que dura ese intervalo. Después de la última decisión no hay más costos. El costo futuro de la decisión i es su costo más exp(−beta · horas[i]) por el costo futuro de la decisión i + 1. Devuelva la lista de costos futuros.",
      inicial: "from math import exp\n\ndef futuros(costos, horas, beta):\n    G = 0\n    lista = []\n    for c, h in zip(reversed(costos), reversed(horas)):\n        ...\n    return ...\n",
      prueba: `
from math import exp
def _f(C, H, d):
    G, r = 0, []
    for c, h in zip(C[::-1], H[::-1]): G = d(c, h, G); r.append(G)
    return r[::-1]
def correcta(C, H, b): return _f(C, H, lambda c, h, G: c + exp(-b * h) * G)
errores = [
  ("por_decision", lambda C, H, b: _f(C, H, lambda c, h, G: c + exp(-b) * G)),
  ("sin_descuento", lambda C, H, b: _f(C, H, lambda c, h, G: c + G)),
  ("descuenta_costo", lambda C, H, b: _f(C, H, lambda c, h, G: exp(-b * h) * (c + G))),
  ("al_reves", lambda C, H, b: correcta(C, H, b)[::-1]),
  ("pasado", lambda C, H, b: _f(C[::-1], H[::-1], lambda c, h, G: c + exp(-b * h) * G)[::-1]),
]
casos = [([2, 0, 5], [1, 4, 2], .1), ([1, 1, 1, 1], [0, 3, 0, 6], .05), ([4, 9], [2, 8], .02)]
def describir(C, H, b): return f"costos={C}, horas={H} y beta={b}"
`,
      errores: [
        { id: "por_decision", mensaje: "Descuenta lo mismo en cada decisión. El factor depende de las horas que pasan." },
        { id: "sin_descuento", mensaje: "Suma los costos futuros sin descuento." },
        { id: "descuenta_costo", mensaje: "Descuenta también el costo del propio intervalo. El factor solo multiplica al costo futuro de la decisión siguiente." },
        { id: "al_reves", tema: "python", mensaje: "La lista está al revés. El primer elemento corresponde a la primera decisión." },
        { id: "pasado", mensaje: "Acumula desde la primera decisión hacia adelante. El costo futuro se calcula desde la última hacia atrás." } ] },
    { id: "P6", titulo: "Urgencia con la cola de la máquina siguiente", tipo: "codigo", funcion: "ajustar", tema: "resultados",
      enunciado: "<code>indices[j]</code> es el índice de urgencia de la orden j y <code>siguiente[j]</code>, el número de su próxima máquina, o <code>None</code> si termina aquí. <code>cola[m]</code> son las horas de trabajo que esperan en la máquina m. Multiplique el índice por exp(−c · cola / 10), con la cola de su próxima máquina. Si la orden termina aquí, el índice no cambia. Devuelva la posición de la orden con mayor índice ajustado.",
      inicial: "from math import exp\n\ndef ajustar(indices, siguiente, cola, c):\n    return ...\n",
      prueba: `
from math import exp
def _a(I, S, f): return max(range(len(I)), key=lambda j: f(I[j], S[j]))
def correcta(I, S, Q, c): return _a(I, S, lambda x, m: x if m is None else x * exp(-c * Q[m] / 10))
errores = [
  ("sin_cola", lambda I, S, Q, c: _a(I, S, lambda x, m: x)),
  ("aumenta", lambda I, S, Q, c: _a(I, S, lambda x, m: x if m is None else x * exp(c * Q[m] / 10))),
  ("total", lambda I, S, Q, c: _a(I, S, lambda x, m: x if m is None else x * exp(-c * sum(Q) / 10))),
  ("termina", lambda I, S, Q, c: _a(I, S, lambda x, m: 0 if m is None else x * exp(-c * Q[m] / 10))),
  ("resta", lambda I, S, Q, c: _a(I, S, lambda x, m: x if m is None else x - c * Q[m] / 10)),
]
casos = [([1.4, 0.4, 0.6, 1.4, 1.2], [0, None, 2, 1, 0], [14, 19, 5], 1), ([1.9, 1.8, 0.7, 1.4, 0.8], [2, 0, 0, 1, None], [5, 25, 18], 1), ([1.0, 0.3, 1.0, 0.4, 1.7], [0, 0, 2, 1, 2], [22, 3, 16], 1)]
def describir(I, S, Q, c): return f"indices={I}, siguiente={S}, cola={Q} y c={c}"
`,
      errores: [
        { id: "sin_cola", mensaje: "No usa la cola de la próxima máquina." },
        { id: "aumenta", mensaje: "Le da más prioridad a la orden que va a una máquina llena. El exponente es negativo." },
        { id: "total", mensaje: "Usa la suma de todas las colas. Cada orden usa la de su próxima máquina." },
        { id: "termina", mensaje: "Una orden que termina aquí perdió prioridad. Su índice no cambia, porque no depende de ninguna cola." },
        { id: "resta", mensaje: "Resta la cola en lugar de multiplicar por la exponencial." } ] },
  ];

  const api = { id: "s12", titulo: "Semana 12 · Programación de la producción con llegada de trabajos", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se calcula el costo de varias secuencias, el índice de urgencia, los mensajes de una red de grafos y el costo de no prever una orden urgente. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "La simulación por sucesos, las reglas de prioridad, los mensajes de la red y el descuento por hora se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s12 = api;
})(typeof window !== "undefined" ? window : globalThis);
