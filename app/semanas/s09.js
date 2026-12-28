// Ejercicios de la semana 9. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s09/capitulo.html", LEC = "../semanas/s09/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    usos: ["Cinco usos de una política", CAP + "#usos"],
    operar: ["Operar", CAP + "#operar"],
    respaldo: ["Decisión de respaldo", CAP + "#respaldo"],
    recomendar: ["Recomendar", CAP + "#recomendar"],
    regla: ["Extraer una regla", CAP + "#regla"],
    dimensionar: ["Dimensionar", CAP + "#dimensionar"],
    supuestos: ["Revisar supuestos", CAP + "#supuestos"],
    personas: ["Personas y modelo", CAP + "#personas"],
    plan: ["Plan de uso", CAP + "#plan"],
    vigilar: ["Vigilancia de las tasas", CAP + "#vigilar"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Personas que vieron el modelo", tipo: "opcion", tema: "lectura",
      enunciado: "En el experimento de los pasajeros de avión, ¿quiénes escogieron menos el modelo?",
      opciones: [
        { texto: "Los que no habían visto sus resultados.", error: "sin_ver", mensaje: "Ocurrió lo contrario. Quienes no habían visto nada lo escogieron más." },
        { texto: "Los que lo habían visto equivocarse, aunque acertara más que ellos.", ok: true },
        { texto: "Los que acertaban más que el modelo.", error: "mejores", mensaje: "El efecto también apareció entre quienes vieron que el modelo acertaba más que ellos." } ] },
    { id: "L2", titulo: "Permiso para corregir", tipo: "opcion", tema: "lectura",
      enunciado: "¿Qué ocurrió cuando se permitió corregir un poco las predicciones del modelo?",
      opciones: [
        { texto: "Muchas más personas aceptaron usarlo.", ok: true },
        { texto: "Las personas exigieron cada vez más libertad.", error: "exigir", mensaje: "Un margen de 2 puntos dio casi el mismo efecto que uno de 10." },
        { texto: "Nada, porque la desconfianza no dependía de eso.", error: "nada", mensaje: "La aceptación subió del 32 al 76 % en un experimento y del 47 al 68 % en otro." } ] },
    { id: "L3", titulo: "Dos decisiones con el mismo costo", tipo: "opcion", tema: "lectura",
      enunciado: "Admitir a 5 y admitir a 6 cuestan casi lo mismo. ¿Cómo se escoge entre las dos?",
      opciones: [
        { texto: "Con la propuesta de la red, que para eso se entrenó.", error: "red", mensaje: "La red minimiza el costo, y en costo son casi iguales. Su propuesta no aporta información para escoger entre ellas." },
        { texto: "Con otro criterio que el costo no incluye, como el riesgo de remitir una urgencia hoy.", ok: true },
        { texto: "Al azar, porque da lo mismo.", error: "azar", mensaje: "Cuestan lo mismo en promedio, y con 6 la probabilidad de remitir hoy es bastante mayor." } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d === undefined ? 4 : d)) / 10 ** (d === undefined ? 4 : d), con = x => String(x).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;

  // Repite el sorteo hasta que ningún error conocido dé el mismo resultado que la respuesta correcta.
  const sinEmpates = e => e.tipo !== "numero" ? e : { ...e, datos: g => {
    for (;;) {
      const d = e.datos(g), s = e.solucion(d);
      if (e.errores.every(x => x.valor(d).some((y, k) => Math.abs(y - s[k]) > 3 * e.tolerancia))) return d;
    }
  } };

  const usos = { operar: "Operar", recomendar: "Recomendar", regla: "Extraer una regla", dimensionar: "Dimensionar", supuestos: "Revisar supuestos" };
  const pistasU = {
    operar: "piense en si se necesita una sola decisión, para el estado de este momento.",
    recomendar: "piense en si se comparan varias opciones para el estado de hoy.",
    regla: "piense en si se busca una instrucción que una persona pueda aplicar sin computador.",
    dimensionar: "piense en si lo que cambia es la capacidad del sistema.",
    supuestos: "piense en si se busca el valor de un dato desde el que cambia la decisión.",
  };
  const acciones = { propuesta: "Aplicar la propuesta", criterio: "Escoge la persona", respaldo: "Usar el respaldo", recalcular: "Recalcular la política" };
  const pistasA = {
    propuesta: "piense en si el dato es correcto, el estado es conocido y la diferencia de costo es grande.",
    criterio: "piense en si las opciones cuestan casi lo mismo.",
    respaldo: "piense en si el dato de entrada o el estado hacen dudar de la propuesta de hoy.",
    recalcular: "piense en si lo que cambió es el sistema, y no solo el día de hoy.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Uso que responde cada pregunta", tipo: "clasificar", tema: "usos", categorias: usos, pistas: pistasU,
      enunciado: "Una empresa de reparto entrenó una política que decide cuántos camiones despachar cada hora. Diga qué uso responde a cada pregunta.",
      elementos: [
        { texto: "¿Vale la pena comprar otros dos camiones?", es: "dimensionar" },
        { texto: "Son las 10 a. m. y hay 35 pedidos. ¿Cuántos camiones salen?", es: "operar" },
        { texto: "¿Cuánto se pierde si ahora mandamos tres en lugar de cinco?", es: "recomendar" },
        { texto: "¿Qué instrucción se le deja al turno de la noche, que trabaja sin sistema?", es: "regla" },
        { texto: "¿Desde qué precio de la gasolina conviene esperar más pedidos antes de despachar?", es: "supuestos" },
        { texto: "¿Cuánto subiría el costo si cerramos una de las dos bodegas?", es: "dimensionar" } ] },
    { id: "M2", titulo: "Decisión en cada situación", tipo: "clasificar", tema: "operar", categorias: acciones, pistas: pistasA,
      enunciado: "La unidad opera con una política aprobada. Diga qué se hace en cada situación.",
      elementos: [
        { texto: "El sistema informa 26 camas ocupadas, y la unidad tiene 20", es: "respaldo" },
        { texto: "Admitir a 3 cuesta 9 más que la propuesta, y el estado es de los más frecuentes", es: "propuesta" },
        { texto: "Las dos mejores opciones se diferencian en 0,1", es: "criterio" },
        { texto: "Las llegadas de los últimos 30 días pasaron el límite, y las de los 30 anteriores también", es: "recalcular" },
        { texto: "Doce redes proponen entre 1 y 6 admisiones para un estado que casi nunca ocurre", es: "respaldo" },
        { texto: "Se cerraron dos camas durante seis meses", es: "recalcular" } ] },
    { id: "M3", titulo: "Costo adicional y riesgo de una opción", tipo: "numero", tema: "recomendar", tolerancia: 0.006,
      datos: g => { const b = g.entero(70, 95), q = [g.entero(8, 14), g.entero(3, 7), 0, g.uno([1, 2])].map(x => b + x + g.entero(0, 9) / 10); return { q, p: g.uno([[.1, .3, .3, .2, .1], [.2, .3, .25, .15, .1], [.05, .2, .3, .25, .2]]), k: g.uno([1, 3]), L: 3 }; },
      enunciado: d => `Hoy quedan ${d.L} camas libres antes de admitir. El costo total de cada opción es${tabla(["Admitir a", "0", "1", "2", "3"], [["Costo", ...d.q.map(x => con(redondo(x, 1)))]])}y las urgencias de hoy tienen estas probabilidades.${tabla(["Urgencias", "0", "1", "2", "3", "4"], [["Probabilidad", ...d.p.map(con)]])}Calcule el costo adicional de admitir a ${d.k} y la probabilidad de remitir al menos una urgencia si se admite a ${d.k}.`,
      casillas: ["Costo adicional", "Probabilidad de remitir"],
      solucion: d => [redondo(d.q[d.k] - Math.min(...d.q)), redondo(d.p.reduce((s, x, u) => s + (u > d.L - d.k ? x : 0), 0))],
      errores: [
        { id: "igual", valor: d => [redondo(d.q[d.k] - Math.min(...d.q)), redondo(d.p.reduce((s, x, u) => s + (u >= d.L - d.k ? x : 0), 0))], mensaje: "El costo adicional es correcto. En la probabilidad contó el caso en que las urgencias llenan justo las camas libres. En ese caso caben todas." },
        { id: "contra_cero", valor: d => [redondo(d.q[d.k] - d.q[0]), redondo(d.p.reduce((s, x, u) => s + (u > d.L - d.k ? x : 0), 0))], mensaje: "La probabilidad es correcta. El costo adicional se mide contra la opción más barata, y no contra admitir a cero." },
        { id: "sin_admitir", valor: d => [redondo(d.q[d.k] - Math.min(...d.q)), redondo(d.p.reduce((s, x, u) => s + (u > d.L ? x : 0), 0))], mensaje: "El costo adicional es correcto. En la probabilidad no descontó las camas que ocupan los pacientes admitidos." } ],
      general: "El costo adicional es el de la opción menos el menor de todos. Se remite cuando las urgencias son más que las camas que quedan después de admitir." },
    { id: "M4", titulo: "Valor de otra máquina", tipo: "numero", tema: "dimensionar", tolerancia: 0.6,
      datos: g => { const a = g.entero(60, 90), b = a - g.entero(12, 25); return { a, b, v: b + g.entero(4, 9), c: g.entero(2, 6) * 1000 }; },
      enunciado: d => `Un taller con 4 máquinas, operado con su mejor política, cuesta ${d.a} mil pesos por día. Con 5 máquinas, si se sigue usando la misma política, costaría ${d.v} mil por día, y con la mejor política para 5, ${d.b} mil. La quinta máquina cuesta ${con(d.c / 1000)} millones de pesos al año. Con 365 días de operación, calcule el ahorro anual y el ahorro neto que se deben presentar a la dirección, en miles de pesos.`,
      casillas: ["Ahorro anual", "Ahorro neto"],
      solucion: d => [(d.a - d.b) * 365, (d.a - d.b) * 365 - d.c],
      errores: [
        { id: "misma_politica", valor: d => [(d.a - d.v) * 365, (d.a - d.v) * 365 - d.c], mensaje: "Usó el costo de cinco máquinas con la política de cuatro. Cada configuración se evalúa con su mejor política. De lo contrario la máquina parece valer menos." },
        { id: "sin_ano", valor: d => [d.a - d.b, d.a - d.b - d.c], mensaje: "El ahorro es por día y el costo de la máquina es anual. Multiplique por 365." },
        { id: "sin_costo", valor: d => [(d.a - d.b) * 365, (d.a - d.b) * 365], mensaje: "El ahorro anual es correcto. Al neto le falta restar el costo de la máquina." } ],
      general: "El ahorro anual es la diferencia entre las dos mejores políticas, por 365. El neto resta el costo anual de la máquina." },
    { id: "M5", titulo: "Punto de cambio de un supuesto", tipo: "numero", tema: "supuestos", tolerancia: 0.011,
      datos: g => { const r = g.uno([.05, .1, .15]), s = r + g.uno([.1, .15, .2, .25]); const e = g.entero(20, 30) / 10; return { r, s: redondo(s, 2), e, h: redondo(e - g.entero(8, 18) / 10, 1), c: g.uno([4, 6, 15]) }; },
      enunciado: d => `La política A tiene en promedio ${con(d.e)} pacientes en espera y remite ${con(d.r)} urgencias por día. La política B tiene ${con(d.h)} en espera y remite ${con(d.s)}. Cada paciente en espera cuesta 1 por día, y remitir una urgencia cuesta c. Calcule el valor de c con que las dos cuestan lo mismo, y el costo de la mejor de las dos cuando c = ${d.c}.`,
      casillas: ["Valor de c en que cambia", "Costo de la mejor"],
      solucion: d => [redondo((d.e - d.h) / (d.s - d.r)), redondo(Math.min(d.e + d.c * d.r, d.h + d.c * d.s))],
      errores: [
        { id: "peor", valor: d => [redondo((d.e - d.h) / (d.s - d.r)), redondo(Math.max(d.e + d.c * d.r, d.h + d.c * d.s))], mensaje: "El punto de cambio es correcto. El segundo valor es el de la política más costosa. Con c mayor que el punto de cambio conviene la que remite menos." },
        { id: "invertido", valor: d => [redondo((d.s - d.r) / (d.e - d.h)), redondo(Math.min(d.e + d.c * d.r, d.h + d.c * d.s))], mensaje: "La razón está invertida. Se igualan los dos costos y se despeja c, que es la diferencia de espera entre la diferencia de remisiones." },
        { id: "suma", valor: d => [redondo((d.e + d.h) / (d.s + d.r)), redondo(Math.min(d.e + d.c * d.r, d.h + d.c * d.s))], mensaje: "Sumó en lugar de restar. De espera A + c·remisiones A = espera B + c·remisiones B salen dos diferencias." } ],
      general: "Se iguala 1·espera + c·remisiones de las dos políticas y se despeja c. Después se calcula cada costo con el c indicado y se toma el menor." },
    { id: "M6", titulo: "Límite para vigilar las llegadas", tipo: "numero", tema: "vigilar", tolerancia: 0.011,
      datos: g => ({ l: g.uno([2, 3, 4, 5, 6, 8, 9]), n: g.uno([15, 20, 25, 30, 60]), z: g.uno([2, 3]) }),
      enunciado: d => `Una política se calculó para ${d.l} llegadas por día, que siguen una distribución de Poisson. Se vigila el promedio de los últimos ${d.n} días, con un límite de ${d.z} desviaciones estándar. Calcule la desviación del promedio y el límite superior.`,
      casillas: ["Desviación del promedio", "Límite superior"],
      solucion: d => [redondo(Math.sqrt(d.l / d.n)), redondo(d.l + d.z * Math.sqrt(d.l / d.n))],
      errores: [
        { id: "un_dia", valor: d => [redondo(Math.sqrt(d.l)), redondo(d.l + d.z * Math.sqrt(d.l))], mensaje: "Esa es la desviación de un solo día. La del promedio se divide entre la raíz del número de días." },
        { id: "sin_raiz", valor: d => [redondo(d.l / d.n), redondo(d.l + d.z * d.l / d.n)], mensaje: "Usó la varianza del promedio. Falta la raíz cuadrada." },
        { id: "varianza_igual", valor: d => [redondo(d.l / Math.sqrt(d.n)), redondo(d.l + d.z * d.l / Math.sqrt(d.n))], mensaje: "En una Poisson la varianza es igual a la media. La desviación de un día es la raíz de la tasa, y no la tasa." } ],
      general: "La varianza de un día es la tasa. La del promedio es la tasa entre n. El límite es la tasa más z veces la raíz de esa cantidad." },
    { id: "M7", titulo: "Regla parecida y regla barata", tipo: "opcion", tema: "regla",
      enunciado: `De una red que decide cuándo revisar una bomba se extrajeron tres reglas. La red cuesta 40 por semana, y la regla actual, 46.${tabla(["Regla", "Días en que decide igual que la red", "Costo por semana", "Costo con 20 % más de uso"], [["Revisar con vibración mayor que 6", "94 %", "40,3", "55"], ["Revisar con vibración mayor que 5", "85 %", "38,9", "49"], ["Árbol con 9 condiciones", "99 %", "40,0", "54"]])}¿Cuál recomendaría?`,
      opciones: [
        { texto: "El árbol, porque reproduce la red casi por completo.", error: "parecido", mensaje: "Reproduce también los errores de la red, cuesta más que la segunda regla y es difícil de aplicar a mano." },
        { texto: "La de vibración mayor que 5. Es la más barata con las dos demandas y se puede aplicar sin computador.", ok: true },
        { texto: "La de vibración mayor que 6, porque es sencilla y se parece más a la red.", error: "seis", mensaje: "Las dos primeras son igual de sencillas. El parecido con la red no es el objetivo, y la segunda cuesta menos." },
        { texto: "Ninguna. Una regla no puede ser mejor que la red de la que salió.", error: "ninguna", mensaje: "Sí puede. La red tiene errores pequeños en muchos estados, y la regla no los copia." } ] },
    { id: "M8", titulo: "Resultado de un piloto", tipo: "opcion", tema: "plan",
      enunciado: `La simulación predice que, en tres meses, la política nueva costará entre 4,1 y 5,6 por día en el 95 % de los casos. El año pasado, con la regla anterior, los mismos meses costaron 6,3. El piloto de tres meses costó 6,9, con las llegadas y las altas dentro de los límites. ¿Qué se concluye?`,
      opciones: [
        { texto: "La política nueva es peor que la regla, porque 6,9 es mayor que 6,3.", error: "comparar", mensaje: "Los dos períodos son de años distintos, y la semana 5 mostró que así no se comparan políticas. Lo que el piloto permite comprobar es otra cosa." },
        { texto: "El simulador no describe algo que ocurre en la operación. Se detiene el avance y se busca qué es.", ok: true },
        { texto: "Fue mala suerte. Se continúa con la operación completa.", error: "suerte", mensaje: "Un resultado fuera del intervalo ocurre por azar en uno de cada veinte casos. Con esa evidencia no se avanza a la siguiente etapa." },
        { texto: "Hay que reentrenar con más días simulados.", error: "reentrenar", mensaje: "Con más días se obtendría una política mejor para el mismo simulador, que es el que está en duda." } ] },
    { id: "M9", titulo: "Cambios que hace la jefatura", tipo: "opcion", tema: "personas",
      enunciado: `En seis meses la jefatura cambió la propuesta en 40 de 180 días.${tabla(["Días", "Número", "Costo observado menos el esperado para su estado"], [["Sin cambio", "140", "0,1 ± 0,5"], ["Con un paciente menos", "36", "−2,4 ± 0,9"], ["Con un paciente más", "4", "1,0 ± 3,1"]])}Las razones escritas de los 36 días mencionan que «el servicio de urgencias avisó temprano». ¿Qué se hace?`,
      opciones: [
        { texto: "Prohibir los cambios, porque la política ya se aprobó.", error: "prohibir", mensaje: "Los días con un paciente menos costaron menos de lo esperado. La jefatura tenía información que la política no usa." },
        { texto: "Agregar al estado el aviso de urgencias y volver a calcular la política.", ok: true },
        { texto: "Restar siempre un paciente a la propuesta.", error: "siempre", mensaje: "La ventaja aparece en los días con aviso. En los demás la propuesta dio el costo esperado, y restar uno la empeoraría." },
        { texto: "Dejar de usar la política, porque la jefatura decide mejor.", error: "retirar", mensaje: "En 140 días la jefatura siguió la propuesta con el resultado esperado. Lo que falta es un dato." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Opciones dentro del margen", tipo: "codigo", funcion: "opciones", tema: "recomendar",
      enunciado: "<code>costos[a]</code> es el costo total de la decisión a. Devuelva una lista de pares (decisión, costo adicional) con las decisiones que cuestan como máximo <code>margen</code> más que la mejor, ordenada de menor a mayor costo adicional.",
      inicial: "def opciones(costos, margen):\n    return ...\n",
      prueba: `
def _o(c, m, f=lambda x, m: x <= m): b = min(c); return sorted([(a, x - b) for a, x in enumerate(c) if f(x - b, m)], key=lambda p: p[1])
def correcta(c, m): return _o(c, m)
errores = [
  ("estricto", lambda c, m: _o(c, m, lambda x, m: x < m)),
  ("costo_total", lambda c, m: [(a, c[a]) for a, _ in _o(c, m)]),
  ("sin_orden", lambda c, m: sorted(_o(c, m))),
  ("todas", lambda c, m: _o(c, 1e18)),
  ("solo_mejor", lambda c, m: _o(c, 0)),
  ("solo_decision", lambda c, m: [a for a, _ in _o(c, m)]),
]
casos = [([12.5, 10.0, 8.0, 8.5, 11.0], 0.5), ([20.0, 21.0, 19.0, 19.0, 23.5], 2.0), ([5.0, 3.0, 4.0], 0.25)]
def describir(c, m): return f"costos={c} y margen={m}"
`,
      errores: [
        { id: "estricto", mensaje: "Una decisión que cuesta exactamente el margen también se incluye." },
        { id: "costo_total", mensaje: "Devuelve el costo total. Se pide el adicional, que es la diferencia con el menor." },
        { id: "sin_orden", tema: "python", mensaje: "La lista está ordenada por decisión. Se ordena por el costo adicional." },
        { id: "todas", mensaje: "Incluye todas las decisiones. Faltan las que están por fuera del margen por quitar." },
        { id: "solo_mejor", mensaje: "Devuelve solo las de menor costo. El margen permite otras." },
        { id: "solo_decision", tema: "python", mensaje: "Falta el costo adicional de cada decisión." } ] },
    { id: "P2", titulo: "Regla de dos niveles", tipo: "codigo", funcion: "admitir", tema: "regla",
      enunciado: "Deje <code>r1</code> camas libres si hay <code>k</code> pacientes o menos en espera, y <code>r2</code> si hay más. Devuelva cuántos pacientes se admiten.",
      inicial: "def admitir(camas, ocupadas, lista, r1, k, r2):\n    return ...\n",
      prueba: `
def correcta(b, o, w, r1, k, r2): return max(0, min(w, b - o - (r1 if w <= k else r2)))
errores = [
  ("limite", lambda b, o, w, r1, k, r2: max(0, min(w, b - o - (r1 if w < k else r2)))),
  ("al_contrario", lambda b, o, w, r1, k, r2: max(0, min(w, b - o - (r2 if w <= k else r1)))),
  ("sin_cero", lambda b, o, w, r1, k, r2: min(w, b - o - (r1 if w <= k else r2))),
  ("sin_lista", lambda b, o, w, r1, k, r2: max(0, b - o - (r1 if w <= k else r2))),
  ("por_ocupadas", lambda b, o, w, r1, k, r2: max(0, min(w, b - o - (r1 if o <= k else r2)))),
]
casos = [(20, 13, 11, 3, 11, 2), (20, 13, 14, 3, 11, 2), (20, 19, 6, 3, 11, 2), (20, 5, 4, 3, 11, 2), (20, 8, 20, 3, 11, 1), (16, 12, 3, 2, 8, 1)]
def describir(b, o, w, r1, k, r2): return f"camas={b}, ocupadas={o}, lista={w}, r1={r1}, k={k} y r2={r2}"
`,
      errores: [
        { id: "limite", mensaje: "Con exactamente k pacientes en espera todavía se dejan r1 camas." },
        { id: "al_contrario", mensaje: "Los niveles están intercambiados. Con la lista corta se dejan r1." },
        { id: "sin_cero", mensaje: "Con la unidad casi llena el resultado es negativo. Lo mínimo es admitir a cero." },
        { id: "sin_lista", mensaje: "Admite a más pacientes de los que hay en lista." },
        { id: "por_ocupadas", mensaje: "El nivel depende de los pacientes en espera, y usó las camas ocupadas." } ] },
    { id: "P3", titulo: "Parecido entre dos políticas", tipo: "codigo", funcion: "parecido", tema: "regla",
      enunciado: "<code>red</code> y <code>regla</code> tienen la decisión en cada estado, y <code>dias</code> el número de días que la unidad pasó en él. Devuelva la fracción de los días en que las dos deciden lo mismo.",
      inicial: "def parecido(red, regla, dias):\n    return ...\n",
      prueba: `
def correcta(a, b, d): return sum(n for x, y, n in zip(a, b, d) if x == y) / sum(d)
errores = [
  ("estados", lambda a, b, d: sum(x == y for x, y in zip(a, b)) / len(a)),
  ("distintos", lambda a, b, d: 1 - correcta(a, b, d)),
  ("sin_dividir", lambda a, b, d: correcta(a, b, d) * sum(d)),
  ("por_estados", lambda a, b, d: correcta(a, b, d) * sum(d) / len(a)),
  ("diferencia", lambda a, b, d: sum(abs(x - y) * n for x, y, n in zip(a, b, d)) / sum(d)),
]
casos = [([3, 2, 5, 0], [3, 1, 5, 2], [100, 40, 50, 10]), ([1, 1, 4, 6, 2], [1, 2, 3, 6, 2], [5, 80, 30, 60, 25])]
def describir(a, b, d): return f"red={a}, regla={b} y dias={d}"
`,
      errores: [
        { id: "estados", mensaje: "Cuenta estados. Un estado que ocurre todos los días debe pesar más que uno que ocurre una vez al año." },
        { id: "distintos", mensaje: "Devuelve la fracción en que deciden distinto." },
        { id: "sin_dividir", mensaje: "Devuelve el número de días. Falta dividir entre el total." },
        { id: "por_estados", mensaje: "Divide entre el número de estados. Se divide entre el total de días." },
        { id: "diferencia", mensaje: "Devuelve la diferencia promedio de admisiones. Se pide la fracción de días iguales." } ] },
    { id: "P4", titulo: "Valores en que cambia la decisión", tipo: "codigo", funcion: "cambios", tema: "supuestos",
      enunciado: "<code>decidir(c)</code> devuelve la mejor decisión si el supuesto vale c. <code>valores</code> está ordenada de menor a mayor. Devuelva una lista de tuplas (valor, decisión anterior, decisión nueva), una por cada valor en que la decisión es distinta de la del valor anterior.",
      inicial: "def cambios(decidir, valores):\n    lista = []\n    ...\n    return lista\n",
      prueba: `
def correcta(f, v): return [(b, f(a), f(b)) for a, b in zip(v, v[1:]) if f(a) != f(b)]
errores = [
  ("valor_anterior", lambda f, v: [(a, f(a), f(b)) for a, b in zip(v, v[1:]) if f(a) != f(b)]),
  ("solo_primero", lambda f, v: correcta(f, v)[:1]),
  ("contra_primera", lambda f, v: [(b, f(v[0]), f(b)) for b in v[1:] if f(b) != f(v[0])]),
  ("al_reves", lambda f, v: [(x, n, a) for x, a, n in correcta(f, v)]),
  ("solo_valores", lambda f, v: [x for x, _, _ in correcta(f, v)]),
]
def _f(c): return 6 if c < 13 else 5 if c < 22 else 4
def _g(c): return min(4, int(c // 10))
casos = [(_f, [10, 12, 14, 18, 20, 25, 30]), (_g, [5, 8, 15, 25, 28, 60])]
def describir(f, v): return f"valores={v}, con decisiones {[f(x) for x in v]}"
`,
      errores: [
        { id: "valor_anterior", mensaje: "Devuelve el último valor con la decisión anterior. Se pide el primero con la nueva." },
        { id: "solo_primero", mensaje: "Se detiene en el primer cambio. Puede haber más." },
        { id: "contra_primera", mensaje: "Compara siempre con la primera decisión. Se compara con la del valor anterior." },
        { id: "al_reves", mensaje: "Las dos decisiones están intercambiadas. Primero va la anterior." },
        { id: "solo_valores", tema: "python", mensaje: "Faltan las dos decisiones en cada tupla." } ] },
    { id: "P5", titulo: "Propuesta con comprobaciones", tipo: "codigo", funcion: "proponer", tema: "operar",
      enunciado: "El estado es <code>(ocupadas, lista)</code> y la unidad tiene <code>camas</code> camas. Si alguno de los dos datos es negativo o las ocupadas pasan de camas, devuelva <code>None</code>. <code>redes</code> es una lista de funciones que reciben el estado y dan una decisión. Si la diferencia entre la mayor y la menor es mayor que <code>maximo</code>, use <code>respaldo(estado)</code>. Si no, use la primera red. En los dos casos, limite el resultado a lo que cabe y a lo que hay en lista.",
      inicial: "def proponer(estado, camas, redes, respaldo, maximo):\n    ocupadas, lista = estado\n    ...\n",
      prueba: `
def _p(s, b, R, r, m, revisa=True, limita=True, igual=False, usa=True, media=False):
    o, w = s
    if revisa and (o < 0 or w < 0 or o > b): return None
    d = [f(s) for f in R]; g = max(d) - min(d)
    a = r(s) if usa and (g >= m if igual else g > m) else (round(sum(d) / len(d)) if media else d[0])
    return max(0, min(a, w, b - o)) if limita else a
def correcta(*x): return _p(*x)
errores = [
  ("sin_revisar", lambda *x: _p(*x, revisa=False)),
  ("sin_limitar", lambda *x: _p(*x, limita=False)),
  ("igual", lambda *x: _p(*x, igual=True)),
  ("sin_respaldo", lambda *x: _p(*x, usa=False)),
  ("promedio", lambda *x: _p(*x, media=True)),
]
_R = [lambda s: 18 - s[0], lambda s: 17 - s[0] + (s[1] > 20) * 3, lambda s: 17 - s[0]]
def _r(s): return 16 - s[0]
casos = [((23, 5), 20, _R, _r, 1), ((10, 5), 20, _R, _r, 1), ((12, 9), 20, _R, _r, 1), ((9, 25), 20, _R, _r, 1), ((8, -2), 20, _R, _r, 1), ((19, 8), 20, _R, _r, 1)]
def describir(s, b, R, r, m): return f"estado={s}, camas={b}, redes que proponen {[f(s) for f in R]}, respaldo {r(s)} y maximo={m}"
`,
      errores: [
        { id: "sin_revisar", mensaje: "Con un dato imposible devuelve una decisión. Primero se comprueba el estado." },
        { id: "sin_limitar", mensaje: "La propuesta puede pasar de las camas libres o de la lista, o ser negativa. Falta limitarla." },
        { id: "igual", tema: "respaldo", mensaje: "Usa el respaldo cuando la diferencia es igual al máximo. Solo se usa cuando lo pasa." },
        { id: "sin_respaldo", tema: "respaldo", mensaje: "Usa siempre la red. Cuando las redes discrepan se usa el respaldo." },
        { id: "promedio", mensaje: "Promedia las redes. Se pide la propuesta de la primera, y las demás solo sirven para medir el desacuerdo." } ] },
    { id: "P6", titulo: "Alarma de llegadas", tipo: "codigo", funcion: "alarmas", tema: "vigilar",
      enunciado: "<code>llegadas</code> tiene un número por día. Devuelva los días, contados desde 0, en que el promedio de los últimos <code>n</code> días, incluido ese, pasa de tasa + z·√(tasa/n). Los primeros n − 1 días no se revisan.",
      inicial: "from math import sqrt\n\ndef alarmas(llegadas, tasa, n, z):\n    return ...\n",
      prueba: `
from math import sqrt
def _a(x, l, n, z, lim=None, ini=None, corre=0):
    L = l + z * sqrt(l / n) if lim is None else lim
    return [t - corre for t in range(n - 1 if ini is None else ini, len(x)) if sum(x[max(0, t - n + 1):t + 1]) / n > L]
def correcta(x, l, n, z): return _a(x, l, n, z)
errores = [
  ("un_dia", lambda x, l, n, z: _a(x, l, n, z, lim=l + z * sqrt(l))),
  ("sin_margen", lambda x, l, n, z: _a(x, l, n, z, lim=l)),
  ("desde_uno", lambda x, l, n, z: _a(x, l, n, z, corre=-1)),
  ("inicio_ventana", lambda x, l, n, z: _a(x, l, n, z, corre=n - 1)),
  ("dia_solo", lambda x, l, n, z: [t for t in range(n - 1, len(x)) if x[t] > l + z * sqrt(l / n)]),
  ("sin_raiz", lambda x, l, n, z: _a(x, l, n, z, lim=l + z * l / n)),
]
casos = [([4, 5, 3, 6, 9, 8, 10, 12, 4, 3, 15, 14, 13, 16], 4, 4, 2), ([2, 1, 3, 2, 7, 6, 1, 0, 8, 9, 9, 2, 9], 2, 3, 3), ([3, 3, 2, 3, 3, 2, 3, 3, 3, 4, 5], 2, 8, 2)]
def describir(x, l, n, z): return f"llegadas={x}, tasa={l}, n={n} y z={z}"
`,
      errores: [
        { id: "un_dia", mensaje: "Usa la desviación de un solo día. El promedio de n días varía menos, y su desviación es √(tasa/n)." },
        { id: "sin_margen", mensaje: "Compara con la tasa, sin las z desviaciones. Así la alarma suena la mitad del tiempo." },
        { id: "desde_uno", tema: "python", mensaje: "Los días están contados desde 1. Se cuentan desde 0." },
        { id: "inicio_ventana", tema: "python", mensaje: "Devuelve el primer día de la ventana. Se pide el último, que es cuando suena la alarma." },
        { id: "dia_solo", mensaje: "Compara las llegadas de cada día. Se compara el promedio de los últimos n." },
        { id: "sin_raiz", mensaje: "Falta la raíz cuadrada en la desviación." } ] },
  ];

  const api = { id: "s09", titulo: "Semana 9 · Uso de una política entrenada en la toma de decisiones", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se escoge el uso que responde cada pregunta, se calculan costos adicionales, ahorros y puntos de cambio, y se decide a partir de los resultados de un piloto. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las funciones que rodean a la red cuando se usa en la operación se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s09 = api;
})(typeof window !== "undefined" ? window : globalThis);
