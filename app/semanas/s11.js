// Ejercicios de la semana 11. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s11/capitulo.html", LEC = "../semanas/s11/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    modeloc: ["Formulación del despacho", CAP + "#modelo-ciudad"],
    optimoc: ["Política óptima del despacho", CAP + "#optimo-ciudad"],
    recargo: ["Regla con recargo", CAP + "#recargo"],
    ppo: ["Entrenamiento de PPO", CAP + "#entrenar-ciudad"],
    medida: ["Medida del servicio", CAP + "#medida"],
    modelof: ["Formulación del fondo", CAP + "#modelo-fondo"],
    bandas: ["Reglas de banda", CAP + "#bandas"],
    cuantiles: ["Regresión de cuantiles", CAP + "#cuantiles"],
    riesgo: ["Decisión por riesgo", CAP + "#riesgo"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Resultado del estudio", tipo: "opcion", tema: "lectura",
      enunciado: "En el estudio de Jagtenberg y sus colegas, ¿qué ocurrió al cambiar la regla de la ambulancia más cercana?",
      opciones: [
        { texto: "Bajaron las llegadas tarde y también el tiempo promedio.", error: "las_dos", mensaje: "Las llegadas tarde bajaron 18 %. El tiempo promedio subió 37 %." },
        { texto: "Bajaron las llegadas tarde y subió el tiempo promedio.", ok: true },
        { texto: "Subieron las llegadas tarde, así que la más cercana es la mejor regla.", error: "peor", mensaje: "Las llegadas tarde bajaron 18 %. Lo que empeoró fue el tiempo promedio." } ] },
    { id: "L2", titulo: "Traslado que no es urgente", tipo: "opcion", tema: "lectura",
      enunciado: "En la ciudad de dos ambulancias, ¿por qué conviene enviar la del norte al traslado que se pide en el centro?",
      opciones: [
        { texto: "Porque llega antes que la del centro.", error: "antes", mensaje: "La del norte tarda 12 minutos y la del centro, 3. La razón está en la llamada siguiente." },
        { texto: "Porque los traslados no importan.", error: "no_importa", mensaje: "Los 12 minutos del traslado se cuentan. Son menos que los 63 de la otra opción." },
        { texto: "Porque la del centro queda libre y llega a tiempo a una urgencia en cualquiera de las dos zonas.", ok: true } ] },
    { id: "L3", titulo: "Dos reglas para el fondo", tipo: "opcion", tema: "lectura",
      enunciado: "La regla A del fondo cuesta 18 en promedio y la B, 20. ¿Por qué un comité puede preferir la B?",
      opciones: [
        { texto: "Porque con la A hay años mucho más costosos que el promedio, y con la B no.", ok: true },
        { texto: "Porque el promedio de A está mal calculado.", error: "promedio", mensaje: "El promedio es correcto. No muestra que un año costó 108." },
        { texto: "Porque la B es más barata en la mayoría de los años.", error: "mayoria", mensaje: "En nueve de los diez años la A cuesta 8 y la B cuesta 20." } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d === undefined ? 4 : d)) / 10 ** (d === undefined ? 4 : d), con = x => String(x).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const suma = x => x.reduce((a, b) => a + b, 0), media = x => suma(x) / x.length, orden = x => x.slice().sort((a, b) => a - b);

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
  const mejor = x => x.indexOf(Math.min(...x));

  const modelamiento = [
    { id: "M1", titulo: "Elementos de un servicio de grúas", tipo: "clasificar", tema: "modeloc", categorias: partes, pistas: pistasP,
      enunciado: "Una empresa tiene ocho grúas en puntos fijos de una autopista. Cuando un vehículo se detiene, la central decide cuál enviar. Un vehículo en un túnel es una emergencia. Clasifique cada elemento.",
      elementos: [
        { texto: "Las grúas que están ocupadas en este momento", es: "estado" },
        { texto: "El kilómetro y el tipo de la llamada que se atiende ahora", es: "estado" },
        { texto: "La grúa que se envía", es: "decision" },
        { texto: "El kilómetro de la próxima llamada", es: "azar" },
        { texto: "Los minutos que tarda la grúa y lo que se suma si llega tarde a un túnel", es: "costo" },
        { texto: "La tabla de minutos entre cada punto fijo y cada tramo", es: "dato" } ] },
    { id: "M2", titulo: "Costo de dejar una zona sin cobertura", tipo: "numero", tema: "lectura", tolerancia: 0.011,
      datos: g => { const c = g.entero(3, 6); return { c, l: c + g.entero(5, 9), p: g.entero(2, 6) / 20, t: g.uno([50, 100, 200, 300]) }; },
      enunciado: d => `Llama una persona del centro que no tiene una urgencia. La ambulancia del centro tarda ${d.c} minutos y la del norte, ${d.l}. Si sale la del centro, una urgencia en el centro se atendería tarde, y llegar tarde equivale a ${d.t} minutos. La probabilidad de esa urgencia mientras la ambulancia está ocupada es ${con(d.p)}. Si sale la del norte, la del centro atiende a tiempo cualquier urgencia. Solo cuente los minutos de esta llamada y el costo esperado de llegar tarde a la siguiente. Calcule el costo de enviar la del centro, el de enviar la del norte y la probabilidad desde la que conviene la del norte.`,
      casillas: ["Enviar la del centro", "Enviar la del norte", "Probabilidad desde la que conviene la del norte"],
      solucion: d => [redondo(d.c + d.p * d.t), d.l, redondo((d.l - d.c) / d.t)],
      errores: [
        { id: "sin_futuro", valor: d => [d.c, d.l, redondo((d.l - d.c) / d.t)], mensaje: "Al costo de enviar la del centro le falta lo que puede pasar con la próxima urgencia." },
        { id: "seguro", valor: d => [d.c + d.t, d.l, redondo((d.l - d.c) / d.t)], mensaje: "Sumó el costo de llegar tarde como si la urgencia fuera segura. Se multiplica por su probabilidad." },
        { id: "umbral_minutos", valor: d => [redondo(d.c + d.p * d.t), d.l, redondo(d.l / d.t)], mensaje: "Los dos costos son correctos. En el límite, los minutos adicionales son iguales a la probabilidad por el costo de llegar tarde. Los adicionales son la diferencia entre las dos ambulancias." } ],
      general: "El costo de cada opción es la suma de los minutos de hoy y la probabilidad de una urgencia tarde por su costo. La probabilidad límite iguala los dos costos." },
    { id: "M3", titulo: "Número de estados del despacho", tipo: "numero", tema: "modeloc", tolerancia: 0.5,
      datos: g => ({ n: g.entero(4, 9), z: g.entero(5, 12) }),
      enunciado: d => `Una ciudad tiene ${d.n} ambulancias en bases distintas y ${d.z} zonas. Cada llamada es urgente o no. El estado dice cuáles ambulancias están ocupadas y qué llamada espera, o que no espera ninguna. ¿Cuántos estados hay? ¿Y con una ambulancia más?`,
      casillas: ["Estados", "Estados con una ambulancia más"],
      solucion: d => [2 ** d.n * (2 * d.z + 1), 2 ** (d.n + 1) * (2 * d.z + 1)],
      errores: [
        { id: "cuantas", valor: d => [(d.n + 1) * (2 * d.z + 1), (d.n + 2) * (2 * d.z + 1)], mensaje: "Contó cuántas ambulancias están ocupadas. Las bases son distintas, así que importa cuáles. Cada una puede estar libre u ocupada." },
        { id: "sin_llamada", valor: d => [2 ** d.n * 2 * d.z, 2 ** (d.n + 1) * 2 * d.z], mensaje: "Falta el caso en que ninguna llamada espera." },
        { id: "un_tipo", valor: d => [2 ** d.n * (d.z + 1), 2 ** (d.n + 1) * (d.z + 1)], mensaje: "Falta el tipo de llamada. En cada zona puede ser urgente o no." } ],
      general: "Cada ambulancia tiene dos posibilidades y se multiplican entre sí. La llamada puede ser de cualquier zona y de cualquiera de los dos tipos, o no haber llamada." },
    { id: "M4", titulo: "Probabilidad del próximo suceso", tipo: "numero", tema: "modeloc", tolerancia: 0.0006,
      datos: g => ({ n: g.entero(4, 8), l: g.uno([1.5, 2, 2.5, 3, 4]), h: g.uno([30, 40, 60]), z: g.uno([.1, .15, .2, .25, .3]), u: g.uno([.2, .3, .4, .5]) }),
      enunciado: d => `Entran ${con(d.l)} llamadas por hora. Hay ${d.n} ambulancias y cada servicio dura ${d.h} minutos en promedio. El tiempo avanza de suceso en suceso, y se cuenta el fin de servicio de todas las ambulancias, aunque estén libres. Una zona produce el ${redondo(100 * d.z, 0)} % de las llamadas, y el ${redondo(100 * d.u, 0)} % de las llamadas es urgente. Calcule la probabilidad de que el próximo suceso sea una urgencia de esa zona, y la de que sea el fin de servicio de una ambulancia determinada. Use cuatro decimales.`,
      casillas: ["Urgencia de esa zona", "Fin de servicio de una ambulancia"],
      solucion: d => { const t = d.l + d.n * 60 / d.h; return [redondo(d.l * d.z * d.u / t), redondo(60 / d.h / t)]; },
      errores: [
        { id: "solo_llamadas", valor: d => { const t = d.l + d.n * 60 / d.h; return [redondo(d.z * d.u), redondo(60 / d.h / t)]; }, mensaje: "Calculó la probabilidad entre las llamadas. El próximo suceso también puede ser el fin de un servicio. Se divide por el total de sucesos por hora." },
        { id: "todas", valor: d => { const t = d.l + d.n * 60 / d.h; return [redondo(d.l * d.z * d.u / t), redondo(d.n * 60 / d.h / t)]; }, mensaje: "La segunda respuesta es la probabilidad de que termine cualquiera. Se pide la de una sola ambulancia." },
        { id: "una", valor: d => { const t = d.l + 60 / d.h; return [redondo(d.l * d.z * d.u / t), redondo(60 / d.h / t)]; }, mensaje: "En el total contó una sola ambulancia. Se suman los fines de servicio de todas." },
        { id: "hora", valor: d => { const t = d.l + d.n * d.h / 60; return [redondo(d.l * d.z * d.u / t), redondo(d.h / 60 / t)]; }, mensaje: "Usó la duración del servicio como si fuera la tasa. Una ambulancia que tarda 30 minutos termina 2 servicios por hora." } ],
      general: "Se suman las llamadas por hora y los servicios que terminan por hora con todas las ambulancias. Cada probabilidad es la tasa del suceso dividida por esa suma." },
    { id: "M5", titulo: "Minutos y costo de ocupar", tipo: "numero", tema: "recargo", tolerancia: 0.011,
      datos: g => { const m = [g.entero(3, 6), g.entero(7, 10), g.entero(11, 15)]; return { m, o: [g.entero(15, 24), g.entero(9, 14), g.entero(5, 10)] }; },
      enunciado: d => `Llama una persona que no tiene una urgencia. Todas las ambulancias están libres. La tabla tiene los minutos de cada una y el costo de ocuparla, que es lo que aumenta el costo futuro cuando deja de estar disponible.${tabla(["Ambulancia", "A", "B", "C"], [["Minutos", ...d.m], ["Costo de ocuparla", ...d.o]])}Calcule el costo total de la mejor opción, los minutos que espera el paciente con esa opción y cuánto cuesta de más enviar la más cercana.`,
      casillas: ["Costo de la mejor opción", "Minutos que espera el paciente", "Costo adicional de la más cercana"],
      solucion: d => { const t = d.m.map((x, i) => x + d.o[i]), k = mejor(t); return [t[k], d.m[k], t[0] - t[k]]; },
      errores: [
        { id: "cercana", tema: "lectura", valor: d => [d.m[0] + d.o[0], d.m[0], 0], mensaje: "Envió la más cercana sin comparar. Sume los minutos y el costo de ocupar cada ambulancia, y escoja la suma menor." },
        { id: "solo_ocupar", valor: d => { const k = mejor(d.o), t = d.m.map((x, i) => x + d.o[i]); return [t[k], d.m[k], t[0] - t[k]]; }, mensaje: "Escogió la que menos cuesta ocupar. También se cuentan los minutos de esta llamada." },
        { id: "sin_ocupar", valor: d => { const t = d.m.map((x, i) => x + d.o[i]), k = mejor(t); return [d.m[k], d.m[k], t[0] - t[k]]; }, mensaje: "La ambulancia es la correcta. El costo de la opción incluye lo que cuesta ocuparla." } ],
      general: "Se suman las dos filas y se escoge la suma menor. El costo adicional es la diferencia entre la suma de la más cercana y la menor." },
    { id: "M6", titulo: "Un mes del fondo", tipo: "numero", tema: "modelof", tolerancia: 0.011,
      datos: g => { const s = g.uno([-1, 1]), d = s * g.entero(4, 7), a = g.entero(0, 2); return { d, a, k: g.uno([s * g.entero(1, 4), -s * g.entero(1, 3), s * g.entero(7, 9)]), F: g.entero(2, 5), M: g.uno([100, 150, 200]) }; },
      enunciado: d => `Un fondo está a ${con(d.d)} puntos de la meta. La regla dice que se opera hasta dejar la desviación en ${d.a}, con el mismo signo. Cada operación cuesta ${d.F} más 1 por cada punto que se negocia. Después el mercado mueve la cartera ${con(d.k)} puntos. Al final del mes se paga 0,05 por el cuadrado de la desviación, y ${d.M} de multa si la desviación pasa de 8 puntos hacia cualquier lado. Calcule el costo de operar, la desviación al final del mes y el costo total del mes.`,
      casillas: ["Costo de operar", "Desviación al final del mes", "Costo total"],
      solucion: d => { const q = Math.sign(d.d) * d.a, o = d.F + Math.abs(d.d - q), n = q + d.k; return [o, n, redondo(o + .05 * n * n + (Math.abs(n) > 8 ? d.M : 0))]; },
      errores: [
        { id: "signo", valor: d => { const q = -Math.sign(d.d) * d.a, o = d.F + Math.abs(d.d - q), n = q + d.k; return [o, n, redondo(o + .05 * n * n + (Math.abs(n) > 8 ? d.M : 0))]; }, mensaje: "Dejó la desviación al otro lado de la meta. Se deja con el mismo signo que tenía." },
        { id: "antes", valor: d => { const q = Math.sign(d.d) * d.a, o = d.F + Math.abs(d.d - q), n = q + d.k; return [o, n, redondo(o + .05 * q * q)]; }, mensaje: "Calculó el costo con la desviación que dejó la operación. Se paga por la del final del mes, después del movimiento del mercado." },
        { id: "sin_fijo", valor: d => { const q = Math.sign(d.d) * d.a, o = Math.abs(d.d - q), n = q + d.k; return [o, n, redondo(o + .05 * n * n + (Math.abs(n) > 8 ? d.M : 0))]; }, mensaje: "Falta el costo fijo de la operación." },
        { id: "sin_operar", valor: d => { const n = d.d + d.k; return [0, n, redondo(.05 * n * n + (Math.abs(n) > 8 ? d.M : 0))]; }, mensaje: "Calculó el mes sin operar. La regla dice que se opera." } ],
      general: "Primero se opera, y se negocia la diferencia entre la desviación actual y la que se deja. Después se suma el movimiento del mercado. El seguimiento y la multa usan la desviación final." },
    { id: "M7", titulo: "Promedio y CVaR de diez años", tipo: "numero", tema: "riesgo", tolerancia: 0.011,
      datos: g => { const x = Array.from({ length: 10 }, () => g.entero(4, 18)); x[g.entero(0, 9)] = g.entero(90, 130); return { x }; },
      enunciado: d => `Estos son los costos de un fondo en diez años.${tabla(["Año", ...d.x.map((_, i) => i + 1)], [["Costo", ...d.x]])}Calcule el promedio y el CVaR al 80 %, que es el promedio del 20 % de los años más costosos.`,
      casillas: ["Promedio", "CVaR al 80 %"],
      solucion: d => { const o = orden(d.x); return [redondo(media(o)), (o[8] + o[9]) / 2]; },
      errores: [
        { id: "maximo", valor: d => [redondo(media(d.x)), Math.max(...d.x)], mensaje: "Dio el año más costoso. El 20 % de diez años son dos." },
        { id: "cuantil", valor: d => [redondo(media(d.x)), orden(d.x)[8]], mensaje: "Dio el costo desde el que comienza el 20 % más costoso. El CVaR es el promedio de los dos años de esa parte." },
        { id: "mejores", valor: d => { const o = orden(d.x); return [redondo(media(o)), (o[0] + o[1]) / 2]; }, mensaje: "Promedió los dos años de menor costo. Con costos, los peores casos son los mayores." },
        { id: "suma", valor: d => { const o = orden(d.x); return [redondo(media(o)), o[8] + o[9]]; }, mensaje: "Sumó los dos años más costosos. Falta dividir por dos." } ],
      general: "Se ordenan los costos. El CVaR al 80 % es el promedio de los dos mayores." },
    { id: "M8", titulo: "Pérdida de un cuantil", tipo: "numero", tema: "cuantiles", tolerancia: 0.006,
      datos: g => { const q = g.entero(10, 20); return { q, t: g.uno([.1, .25, .75, .9]), a: q + g.entero(3, 12), b: q - g.entero(2, 8) }; },
      enunciado: d => `La red predice que el cuantil ${con(d.t)} del costo es ${d.q}. Se observan dos costos, ${d.a} y ${d.b}. Un costo mayor que la predicción pesa ${con(d.t)} por cada unidad de diferencia, y uno menor pesa ${con(redondo(1 - d.t, 2))}. Calcule la pérdida con cada costo.`,
      casillas: ["Pérdida con el primer costo", "Pérdida con el segundo costo"],
      solucion: d => [redondo(d.t * (d.a - d.q)), redondo((1 - d.t) * (d.q - d.b))],
      errores: [
        { id: "cambiados", valor: d => [redondo((1 - d.t) * (d.a - d.q)), redondo(d.t * (d.q - d.b))], mensaje: "Los pesos están cambiados. El nivel del cuantil se usa cuando el costo es mayor que la predicción." },
        { id: "sin_peso", valor: d => [d.a - d.q, d.q - d.b], mensaje: "Falta multiplicar cada diferencia por su peso." },
        { id: "negativa", valor: d => [redondo(d.t * (d.a - d.q)), redondo((1 - d.t) * (d.b - d.q))], mensaje: "La pérdida no puede ser negativa. En el segundo costo se usa la diferencia sin signo." },
        { id: "cuadrado", valor: d => [redondo(d.t * (d.a - d.q) ** 2), redondo((1 - d.t) * (d.q - d.b) ** 2)], mensaje: "Elevó la diferencia al cuadrado. Con el cuadrado se aprende otra cantidad, cercana al promedio. Para un cuantil se usa la diferencia sin elevar." } ],
      general: "Se calcula la diferencia entre el costo y la predicción, sin signo. Se multiplica por el nivel si el costo es mayor, y por uno menos el nivel si es menor." },
    { id: "M9", titulo: "Recomendación a la secretaría de salud", tipo: "opcion", tema: "medida",
      enunciado: `Se compararon dos reglas de despacho con las mismas llamadas simuladas.${tabla(["Medida", "Más cercana", "Con recargo"], [["Urgencias atendidas tarde", "17,3 %", "11,1 %"], ["Minutos promedio de todas las llamadas", "6,1", "7,0"]])}La secretaría pregunta cuál es mejor. ¿Qué se le responde?`,
      opciones: [
        { texto: "La más cercana, porque el paciente espera menos en promedio.", error: "promedio", mensaje: "Esa respuesta escoge la medida sin preguntar. Con esa regla llegan tarde seis urgencias más de cada cien." },
        { texto: "La que tiene recargo, porque todas las medidas mejoran.", error: "todas", mensaje: "El promedio de minutos empeora. Hay que decirlo." },
        { texto: "Con recargo llegan tarde menos urgencias, y las llamadas no urgentes esperan más. Se le muestra desde qué importancia de una urgencia tarde conviene el cambio.", ok: true },
        { texto: "Son equivalentes, porque una medida mejora y la otra empeora.", error: "equivalentes", mensaje: "Las dos medidas no pesan lo mismo. La decisión depende de cuánto importa una urgencia tarde, y eso se puede preguntar y calcular." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Despacho con recargo", tipo: "codigo", funcion: "enviar", tema: "recargo",
      enunciado: "<code>libres</code> es la lista de las ambulancias disponibles, por número. <code>minutos[i]</code> es lo que tarda la ambulancia i y <code>recargo[i]</code>, el recargo de su base. Devuelva la de menor suma de minutos y recargo. Si la llamada es urgente, escoja primero entre las que llegan en <code>limite</code> minutos o menos, y si ninguna llega a tiempo, entre todas las libres. Si no hay libres, devuelva <code>None</code>.",
      inicial: "def enviar(libres, minutos, recargo, urgente, limite):\n    return ...\n",
      prueba: `
def _e(L, m, r, u, k, clave, filtra=True):
    if not L: return None
    A = [i for i in L if m[i] <= k] if u and filtra else L
    return min(A or L, key=clave)
def correcta(L, m, r, u, k): return _e(L, m, r, u, k, lambda i: m[i] + r[i])
def _todas(L, m, r, u, k):
    n = list(range(len(m))); return _e(n, m, r, u, k, lambda i: m[i] + r[i])
def _siempre(L, m, r, u, k): return _e(L, m, r, True, k, lambda i: m[i] + r[i])
def _nadie(L, m, r, u, k):
    A = [i for i in L if m[i] <= k] if u else L; return min(A, key=lambda i: m[i] + r[i]) if A else None
errores = [
  ("ocupadas", _todas),
  ("sin_recargo", lambda L, m, r, u, k: _e(L, m, r, u, k, lambda i: m[i])),
  ("sin_urgencia", lambda L, m, r, u, k: _e(L, m, r, u, k, lambda i: m[i] + r[i], False)),
  ("siempre_limite", _siempre),
  ("ninguna", _nadie),
]
casos = [([0, 1, 2], [3, 7, 12], [11, 4, 0], False, 8), ([1, 2], [3, 7, 9], [0, 4, 0], False, 8), ([0, 1, 2], [7, 10, 9], [11, 4, 2], True, 8), ([1, 2], [3, 14, 10], [0, 0, 2], True, 8), ([0, 2], [6, 5, 9], [11, 0, 1], False, 8), ([], [3, 4, 5], [0, 0, 0], True, 8)]
def describir(L, m, r, u, k): return f"libres={L}, minutos={m}, recargo={r}, urgente={u} y limite={k}"
`,
      errores: [
        { id: "ocupadas", mensaje: "Escoge entre todas las ambulancias. Solo se puede enviar una libre." },
        { id: "sin_recargo", mensaje: "Envía la más cercana. Se suman los minutos y el recargo." },
        { id: "sin_urgencia", mensaje: "En una urgencia puede enviar una ambulancia que llega tarde aunque haya otra que llega a tiempo." },
        { id: "siempre_limite", mensaje: "Aplica el límite de minutos también a las llamadas que no son urgentes." },
        { id: "ninguna", mensaje: "Cuando ninguna llega a tiempo a la urgencia, no envía nada. En ese caso se escoge entre todas las libres." } ] },
    { id: "P2", titulo: "Probabilidades sin las ambulancias ocupadas", tipo: "codigo", funcion: "probabilidades", tema: "ppo",
      enunciado: "La red de PPO da un puntaje a cada ambulancia. <code>libre[i]</code> dice si la ambulancia i está disponible. Devuelva la lista de probabilidades, proporcionales a e elevado al puntaje entre las disponibles, y 0 para las ocupadas.",
      inicial: "from math import exp\n\ndef probabilidades(puntajes, libre):\n    return ...\n",
      prueba: `
from math import exp
def correcta(z, l):
    e = [exp(x) if b else 0.0 for x, b in zip(z, l)]; return [x / sum(e) for x in e]
def _sin(z, l): return correcta(z, [True] * len(z))
def _despues(z, l): return [x if b else 0.0 for x, b in zip(_sin(z, l), l)]
def _cero(z, l): return correcta([x if b else 0.0 for x, b in zip(z, l)], [True] * len(z))
def _lineal(z, l):
    e = [x if b else 0.0 for x, b in zip(z, l)]; return [x / sum(e) for x in e]
def _corta(z, l): return [x for x, b in zip(correcta(z, l), l) if b]
errores = [("sin_ocupadas", _sin), ("sin_repartir", _despues), ("puntaje_cero", _cero), ("lineal", _lineal), ("corta", _corta)]
casos = [([2.0, 1.0, 0.5], [True, False, True]), ([0.2, 1.5, 3.0, 1.0], [True, True, False, True]), ([1.0, 2.0], [True, True])]
def describir(z, l): return f"puntajes={z} y libre={l}"
`,
      errores: [
        { id: "sin_ocupadas", mensaje: "Da probabilidad a las ambulancias ocupadas. La red podría enviar una que no está." },
        { id: "sin_repartir", mensaje: "Las probabilidades no suman 1. Se quitan las ocupadas antes de dividir por la suma." },
        { id: "puntaje_cero", mensaje: "Puso en cero el puntaje de las ocupadas. Como e elevado a 0 es 1, todavía tienen probabilidad." },
        { id: "lineal", mensaje: "Divide los puntajes por su suma. Primero se calcula e elevado a cada puntaje. Un puntaje puede ser negativo." },
        { id: "corta", tema: "python", mensaje: "La lista no incluye las ocupadas. Debe tener la misma longitud que los puntajes, con un 0 en esos lugares." } ] },
    { id: "P3", titulo: "Medidas de un registro de llamadas", tipo: "codigo", funcion: "medidas", tema: "medida",
      enunciado: "Cada elemento de <code>registro</code> es un par (urgente, minutos). Devuelva el par con la fracción de las <b>urgencias</b> que esperaron más de <code>limite</code> minutos y el promedio de minutos de <b>todas</b> las llamadas.",
      inicial: "def medidas(registro, limite):\n    return ...\n",
      prueba: `
def _m(x): return sum(x) / len(x)
def correcta(R, k): return _m([m > k for u, m in R if u]), _m([m for _, m in R])
errores = [
  ("sobre_todas", lambda R, k: (_m([u and m > k for u, m in R]), _m([m for _, m in R]))),
  ("todas_tarde", lambda R, k: (_m([m > k for u, m in R]), _m([m for _, m in R]))),
  ("media_urgentes", lambda R, k: (correcta(R, k)[0], _m([m for u, m in R if u]))),
  ("igual", lambda R, k: (_m([m >= k for u, m in R if u]), _m([m for _, m in R]))),
  ("a_tiempo", lambda R, k: (1 - correcta(R, k)[0], correcta(R, k)[1])),
]
casos = [([(True, 4), (False, 12), (True, 10), (True, 7), (False, 6)], 8), ([(True, 8), (True, 9), (False, 3), (True, 5), (True, 2)], 8), ([(False, 20), (True, 11), (True, 6)], 10)]
def describir(R, k): return f"registro={R} y limite={k}"
`,
      errores: [
        { id: "sobre_todas", mensaje: "Divide las urgencias tarde por todas las llamadas. Se divide por el número de urgencias." },
        { id: "todas_tarde", mensaje: "Cuenta también las llamadas no urgentes que pasaron del límite. El límite solo aplica a las urgencias." },
        { id: "media_urgentes", mensaje: "El promedio de minutos usa solo las urgencias. Se pide el de todas las llamadas." },
        { id: "igual", mensaje: "Cuenta como tarde una llegada en el minuto exacto del límite. Tarde es más del límite." },
        { id: "a_tiempo", mensaje: "Devuelve la fracción que llegó a tiempo. Se pide la que llegó tarde." } ] },
    { id: "P4", titulo: "Banda distinta en cada mercado", tipo: "codigo", funcion: "operar", tema: "bandas",
      enunciado: "<code>bandas</code> es un diccionario con el par (desde, deja) de cada mercado. Si la desviación, sin signo, es <code>desde</code> o más, se opera y se deja en <code>deja</code> puntos con el mismo signo. Devuelva el par (desviación después de operar, costo). Operar cuesta <code>fijo</code> más 1 por cada punto negociado, y no operar cuesta 0.",
      inicial: "def operar(desviacion, mercado, bandas, fijo):\n    desde, deja = bandas[mercado]\n    return ...\n",
      prueba: `
def correcta(d, v, B, F):
    b, a = B[v]
    if abs(d) < b: return d, 0
    q = a if d > 0 else -a; return q, F + abs(d - q)
def _pos(d, v, B, F):
    b, a = B[v]; return (d, 0) if d < b else (a, F + d - a)
def _signo(d, v, B, F):
    b, a = B[v]; return (d, 0) if abs(d) < b else (a, F + abs(d - a))
def _estricta(d, v, B, F): return (d, 0) if abs(d) <= B[v][0] else correcta(d, v, B, F)
def _fijo(d, v, B, F):
    q, c = correcta(d, v, B, F); return q, c if q != d else F
def _meta(d, v, B, F): return (d, 0) if abs(d) < B[v][0] else (0, F + abs(d))
errores = [("solo_positiva", _pos), ("sin_signo", _signo), ("estricta", _estricta), ("fijo_siempre", _fijo), ("a_la_meta", _meta)]
_B = {"calmado": (5, 1), "volatil": (3, 1)}
casos = [(6, "calmado", _B, 3), (-6, "calmado", _B, 3), (4, "calmado", _B, 3), (4, "volatil", _B, 3), (3, "volatil", _B, 3), (-2, "volatil", _B, 3), (5, "calmado", {"calmado": (5, 0)}, 2)]
def describir(d, v, B, F): return f"desviacion={d}, mercado={v!r}, bandas={B} y fijo={F}"
`,
      errores: [
        { id: "solo_positiva", mensaje: "No opera cuando la desviación es negativa. La banda se compara con la desviación sin signo." },
        { id: "sin_signo", mensaje: "Con una desviación negativa la deja al otro lado de la meta. Se conserva el signo." },
        { id: "estricta", mensaje: "Cuando la desviación es igual al límite de la banda ya se opera." },
        { id: "fijo_siempre", mensaje: "Cobra el costo fijo aunque no se opere." },
        { id: "a_la_meta", mensaje: "Lleva la desviación a cero. La regla la deja en el segundo valor del par." } ] },
    { id: "P5", titulo: "Pérdida de cuantiles", tipo: "codigo", funcion: "perdida", tema: "cuantiles",
      enunciado: "<code>pred</code> tiene los N cuantiles que predice la red, y el nivel del cuantil i es (i + 0,5)/N. <code>metas</code> es una lista de costos. Para cada par de cuantil y costo, la pérdida es la diferencia sin signo por el nivel si el costo es mayor que la predicción, y por uno menos el nivel si no. Devuelva la suma sobre los cuantiles del promedio sobre los costos.",
      inicial: "def perdida(pred, metas):\n    N = len(pred)\n    total = 0\n    ...\n    return total\n",
      prueba: `
def _p(P, Y, nivel, peso): return sum(sum(peso(nivel(i, len(P)), y - q) for y in Y) / len(Y) for i, q in enumerate(P))
_n = lambda i, N: (i + .5) / N
_w = lambda t, d: t * d if d > 0 else (t - 1) * d
def correcta(P, Y): return _p(P, Y, _n, _w)
errores = [
  ("cambiados", lambda P, Y: _p(P, Y, _n, lambda t, d: (1 - t) * d if d > 0 else -t * d)),
  ("nivel", lambda P, Y: _p(P, Y, lambda i, N: i / N, _w)),
  ("absoluta", lambda P, Y: _p(P, Y, _n, lambda t, d: abs(d))),
  ("un_costo", lambda P, Y: sum(_w(_n(i, len(P)), Y[i % len(Y)] - q) for i, q in enumerate(P))),
  ("sin_promedio", lambda P, Y: correcta(P, Y) * len(Y)),
]
casos = [([2, 10], [0, 2, 6, 10, 32]), ([6, 6], [0, 2, 6, 10, 32]), ([1.0, 4.0, 9.0, 20.0], [3, 8, 15]), ([5], [2, 9, 9])]
def describir(P, Y): return f"pred={P} y metas={Y}"
`,
      errores: [
        { id: "cambiados", mensaje: "Los pesos están cambiados. El nivel se usa cuando el costo es mayor que la predicción." },
        { id: "nivel", mensaje: "Los niveles no son los pedidos. El primero es 0,5/N y no 0." },
        { id: "absoluta", mensaje: "Falta el peso. Sin él, todos los cuantiles aprenden la mediana." },
        { id: "un_costo", mensaje: "Compara cada cuantil con un solo costo. Se compara con todos." },
        { id: "sin_promedio", mensaje: "Sumó sobre los costos. Se promedia sobre los costos y se suma sobre los cuantiles." } ] },
    { id: "P6", titulo: "Decisión por el CVaR", tipo: "codigo", funcion: "decidir", tema: "riesgo",
      enunciado: "<code>cuantiles</code> es un diccionario con la lista de cuantiles de cada decisión, sin ordenar. Devuelva la decisión con el menor promedio de los <code>k</code> cuantiles más altos. Si hay empate, la primera.",
      inicial: "def decidir(cuantiles, k):\n    return ...\n",
      prueba: `
def _d(Q, f, mejor=min): return mejor(Q, key=lambda a: f(Q[a]))
def correcta(Q, k): return _d(Q, lambda q: sum(sorted(q)[-k:]))
errores = [
  ("promedio", lambda Q, k: _d(Q, sum)),
  ("bajos", lambda Q, k: _d(Q, lambda q: sum(sorted(q)[:k]))),
  ("sin_ordenar", lambda Q, k: _d(Q, lambda q: sum(q[-k:]))),
  ("maximo", lambda Q, k: _d(Q, max)),
  ("mayor", lambda Q, k: _d(Q, lambda q: sum(sorted(q)[-k:]), max)),
]
casos = [({"a": [8, 9, 9, 8], "b": [2, 9, 9, 12], "c": [1, 1, 25, 20], "d": [20, 20, 0, 5], "e": [25, 7, 25, 7]}, 2), ({"nada": [1, 2, 2, 3], "operar": [8, 7, 9, 6]}, 2), ({"a": [20, 5, 5, 6], "b": [12, 13, 11, 14], "c": [30, 1, 1, 1]}, 2), ({"a": [16, 3, 2, 4], "b": [12, 12, 15, 15]}, 3)]
def describir(Q, k): return f"cuantiles={Q} y k={k}"
`,
      errores: [
        { id: "promedio", mensaje: "Compara el promedio de todos los cuantiles. Se pide el de los k más altos." },
        { id: "bajos", mensaje: "Usa los cuantiles más bajos. Con costos, los peores casos son los más altos." },
        { id: "sin_ordenar", tema: "python", mensaje: "Toma los últimos de la lista sin ordenarla. Los cuantiles que produce la red pueden venir desordenados." },
        { id: "maximo", mensaje: "Compara solo el cuantil más alto. Se promedian los k más altos." },
        { id: "mayor", mensaje: "Devuelve la decisión de mayor riesgo." } ] },
  ];

  const api = { id: "s11", titulo: "Semana 11 · Despacho de ambulancias y rebalanceo de un portafolio", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se formulan el despacho de ambulancias y el rebalanceo de un fondo, y se calculan el costo de ocupar una ambulancia, el CVaR y la pérdida de un cuantil. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las reglas de los dos problemas, las probabilidades de PPO y la pérdida de cuantiles se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s11 = api;
})(typeof window !== "undefined" ? window : globalThis);
