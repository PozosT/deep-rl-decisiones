// Ejercicios de la semana 1. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s01/capitulo.html", LEC = "../semanas/s01/lectura.html";
  const mas = x => Math.max(x, 0);

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    elementos: ["Modelamiento de una decisión secuencial", CAP + "#elementos"],
    markov: ["Variable de estado y propiedad de Markov", CAP + "#estado"],
    transicion: ["Transición", CAP + "#transicion"],
    costo: ["Costo de un día", CAP + "#costo"],
    descuento: ["Políticas y valor de una política", CAP + "#politicas"],
    evaluar: ["Ecuación de Bellman de una política", CAP + "#bellman-politica"],
    optimalidad: ["Política óptima y ecuación de optimalidad", CAP + "#optimalidad"],
    iteracion: ["Iteración de valor", CAP + "#iteracion-valor"],
    python: ["Funciones en Python", "https://docs.python.org/es/3/tutorial/controlflow.html#defining-functions"],
  };

  const categorias = { estado: "Estado", decision: "Decisión", exogena: "Información exógena", parametro: "Parámetro", costo: "Costo" };
  const pistas = {
    estado: "piense si hay que conocerlo cada mañana, antes de decidir, y si cambia de un día a otro.",
    decision: "piense quién fija ese número. Lo que se controla es una decisión.",
    exogena: "piense cuándo se conoce. Ocurre después de decidir y nadie lo controla.",
    parametro: "piense si cambia de un día a otro. Lo que permanece fijo durante todo el problema es un parámetro.",
    costo: "piense si es algo que se cuenta en el objetivo. Resulta de las demás cantidades y no hace falta recordarlo para mañana.",
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Costo de la espera en la cuenta de un día", tipo: "opcion", tema: "lectura",
      enunciado: "En la lectura, la regla que cada mañana escoge la decisión de menor costo para ese día cuesta a largo plazo más que admitir a todos los que quepan. ¿Por qué?",
      opciones: [
        { texto: "Porque usó mal la probabilidad de que lleguen tres urgencias.", error: "probabilidad", mensaje: "Las probabilidades de la cuenta son correctas. El problema está en qué costos incluyó y cuáles dejó por fuera." },
        { texto: "Porque el paciente que no se admite hoy vuelve a costar mañana, y la cuenta cobró esa espera una sola vez.", ok: true },
        { texto: "Porque remitir una urgencia no es tan grave como dice el costo de 15.", error: "costo_juicio", mensaje: "Las tres reglas de la lectura se comparan con el mismo costo de 15, así que ese número no explica la diferencia." },
        { texto: "Porque dejó muy pocas camas libres.", error: "sentido", mensaje: "Ocurrió lo contrario. La regla dejaba unas tres camas libres, y por eso la lista crecía." } ] },
    { id: "L2", titulo: "Decisión con dos camas libres", tipo: "opcion", tema: "lectura",
      enunciado: "Hay dos camas libres y la probabilidad de que lleguen dos urgencias o más es 0,264. Si solo se tiene en cuenta el costo de hoy, ¿conviene admitir a un paciente?",
      opciones: [
        { texto: "No, porque el costo esperado de remisión aumenta en 3,96 y la espera baja en 1.", ok: true },
        { texto: "Sí, porque queda otra cama libre para las urgencias.", error: "compara_mal", mensaje: "La cama que queda libre atiende una sola urgencia. Calcule 15 × 0,264 y compárelo con el ahorro de 1." },
        { texto: "No se puede saber sin conocer las urgencias de hoy.", error: "incertidumbre", mensaje: "Las urgencias de hoy no se conocen, pero sí su distribución. La decisión se toma con el costo esperado." } ] },
    { id: "L3", titulo: "Contenido de la tabla de valores", tipo: "opcion", tema: "lectura",
      enunciado: "La lectura describe una tabla con un número para cada estado de la unidad. ¿Qué representa ese número?",
      opciones: [
        { texto: "Cuántos pacientes conviene admitir.", error: "politica", mensaje: "Esa sería la política. La tabla guarda costos, y la decisión se obtiene al comparar sumas hechas con ellos." },
        { texto: "El costo esperado de hoy.", error: "solo_hoy", mensaje: "El costo de hoy se calcula aparte. La tabla contiene el costo de ese estado en adelante." },
        { texto: "El costo que se espera desde ese estado en adelante, si se decide de la mejor manera.", ok: true },
        { texto: "La probabilidad de llegar a ese estado.", error: "probabilidad", mensaje: "Las probabilidades se usan para promediar los números de la tabla, pero no son lo que ella guarda." } ] },
  ];

  // ---------- Modelamiento ----------
  // Siempre se remite alguna urgencia, y los errores frecuentes dan números distintos de la respuesta.
  const dia = g => {
    const o = g.entero(5, 7), w = g.entero(5, 8), a = g.entero(2, 10 - o), rem = g.entero(1, Math.min(2, a - 1));
    return { o, w, a, rem, u: 10 - o - a + rem, d: g.entero(2, 4), n: g.entero(1, 3) };
  };
  const diaCosto = g => {
    const o = g.entero(6, 8), rem = g.entero(2, 3);
    return { o, w: g.entero(4, 8), a: 1, rem, u: 9 - o + rem };
  };
  const tabla = filas => `<table class="datos">${filas.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</table>`;
  const f2 = (x, d) => x.toFixed(d === undefined ? 2 : d).replace(".", ",");

  const modelamiento = [
    { id: "M1", titulo: "Elementos del modelo en la unidad hospitalaria", tipo: "clasificar", tema: "elementos", categorias, pistas,
      enunciado: "Clasifique cada cantidad de la unidad de 10 camas según el papel que cumple en el modelo.",
      elementos: [
        { texto: "Camas ocupadas a las siete de la mañana", es: "estado" },
        { texto: "Urgencias que llegan durante el día", es: "exogena", pista: { estado: "se conoce después de decidir. A las siete de la mañana nadie sabe cuántas llegarán.", decision: "nadie en la unidad escoge cuántas urgencias llegan." } },
        { texto: "Pacientes programados que se admiten hoy", es: "decision", pista: { exogena: "ese número lo fija la dirección de la unidad." } },
        { texto: "Número total de camas de la unidad", es: "parametro", pista: { estado: "es 10 todos los días. Lo que cambia es cuántas están ocupadas." } },
        { texto: "Pacientes en la lista antes de decidir", es: "estado" },
        { texto: "Altas que se dan durante el día", es: "exogena", pista: { decision: "en este modelo las altas ocurren con cierta probabilidad. La dirección no las escoge." } },
        { texto: "Quince días de espera por cada urgencia remitida", es: "costo", pista: { parametro: "es un número fijo, sí, pero su papel es valorar lo que ocurre. Entra en el objetivo." } } ] },
    { id: "M2", titulo: "Elementos del modelo en una emergencia", tipo: "clasificar", tema: "elementos", categorias, pistas,
      enunciado: "Después de una inundación, un centro de acopio reparte agua entre dos albergues con un camión que carga hasta 40 cajas. Cada mañana se cuentan las cajas del centro y de los albergues, y se decide cuántas llevar a cada uno. Durante el día cada albergue consume una cantidad que depende de cuántas personas lleguen, y al final del día puede llegar una donación. Cada persona sin agua cuenta en el objetivo. Clasifique cada cantidad.",
      elementos: [
        { texto: "Cajas disponibles en el centro de acopio esta mañana", es: "estado" },
        { texto: "Cajas que se envían al albergue norte", es: "decision" },
        { texto: "Capacidad del camión", es: "parametro", pista: { decision: "la decisión es cuánto cargar. El máximo de 40 no cambia.", estado: "no cambia de un día a otro." } },
        { texto: "Personas que llegan hoy al albergue sur", es: "exogena", pista: { estado: "a la hora de decidir todavía no se conoce." } },
        { texto: "Cajas que quedan esta mañana en el albergue sur", es: "estado", pista: { exogena: "se cuentan antes de decidir, así que ya se conocen." } },
        { texto: "Donación que llega al final del día", es: "exogena", pista: { decision: "el centro no decide cuánto le donan." } },
        { texto: "Personas que se quedaron hoy sin agua", es: "costo", pista: { estado: "en este enunciado solo cuenta en el objetivo. Si el efecto de la sed se acumulara de un día a otro, habría que llevarlo en el estado." } } ] },
    { id: "M3", titulo: "Estado con altas que dependen de los días de hospitalización", tipo: "opcion", tema: "markov",
      enunciado: "Los médicos informan que casi nadie recibe el alta en los dos primeros días, y que desde el tercero cada paciente sale con probabilidad 0,6. ¿Qué debe contener el estado para que siga cumpliendo la propiedad de Markov?",
      opciones: [
        { texto: "Camas ocupadas y pacientes en espera, como antes.", error: "insuficiente", mensaje: "Dos unidades con siete camas ocupadas pueden tener un número de altas muy distinto. Si los siete pacientes ingresaron ayer, mañana casi no habrá altas." },
        { texto: "Cuántos pacientes llevan un día, cuántos llevan dos, cuántos llevan tres o más, y cuántos esperan.", ok: true },
        { texto: "La historia completa de ocupación de los últimos 30 días.", error: "excesivo", mensaje: "Con esa historia se podría decidir, pero sobra casi toda. El estado guarda solo lo necesario, y aquí basta saber cuánto lleva cada paciente, agrupado." },
        { texto: "Camas ocupadas, pacientes en espera y altas que habrá hoy.", error: "anticipa", tema: "elementos", mensaje: "Las altas de hoy no se conocen al decidir. El estado solo puede contener información disponible en ese momento." } ] },
    { id: "M4", titulo: "Información disponible al decidir", tipo: "opcion", tema: "elementos",
      enunciado: "Un analista propone: «admitir a todos los programados que quepan después de atender las urgencias del día». En su simulación la regla funciona muy bien. ¿Cuál es el problema?",
      opciones: [
        { texto: "Ninguno. Si la simulación mejora, la regla sirve.", error: "fuga", mensaje: "La simulación le permitió ver las urgencias antes de decidir. En la unidad real esa información llega después." },
        { texto: "Usa información que no existe a la hora de decidir.", ok: true },
        { texto: "Es una regla sencilla y no puede ser óptima.", error: "sencilla", mensaje: "Una regla sencilla puede ser muy buena. El defecto de esta es otro, y tiene que ver con el orden en que ocurren las cosas." },
        { texto: "No tiene en cuenta la lista de espera.", error: "lista", mensaje: "Sí la tiene en cuenta, porque admite de la lista a todos los que quepan. Revise en qué momento del día se conoce cada dato." } ] },
    { id: "M5", titulo: "Cálculo del estado de mañana", tipo: "numero", tema: "transicion", datos: dia,
      enunciado: d => `La unidad de 10 camas tuvo este día.${tabla([["Ocupadas en la mañana", d.o], ["En espera en la mañana", d.w], ["Programados admitidos", d.a], ["Urgencias que llegaron", d.u], ["Altas al final del día", d.d], ["Programados nuevos", d.n]])}Las altas se dan después de recibir las urgencias. La lista admite hasta 10. ¿Cuál es el estado de mañana?`,
      casillas: ["Camas ocupadas", "Pacientes en espera"],
      solucion: d => [10 - d.d, Math.min(d.w - d.a + d.n, 10)],
      errores: [
        { id: "sin_tope", valor: d => [d.o + d.a + d.u - d.d, Math.min(d.w - d.a + d.n, 10)], mensaje: "Contó como hospitalizadas a urgencias que no encontraron cama, porque no aplicó el tope de 10 o porque dio las altas antes de recibirlas. Las altas llegan después, cuando esas urgencias ya se remitieron." },
        { id: "lista_sin_restar", valor: d => [10 - d.d, Math.min(d.w + d.n, 10)], mensaje: "La ocupación está bien. En la lista falta restar los pacientes que se admitieron hoy." },
        { id: "sin_altas", valor: d => [10, Math.min(d.w - d.a + d.n, 10)], mensaje: "Falta restar las altas del final del día." },
        { id: "sin_admitir", valor: d => [Math.min(d.o + d.u, 10) - d.d, Math.min(d.w - d.a + d.n, 10)], mensaje: "Falta sumar a las camas ocupadas los pacientes admitidos hoy." } ],
      general: "Siga el orden del día. Primero admita, luego reciba las urgencias con tope de 10 y al final reste las altas. Aparte, actualice la lista con los admitidos y los nuevos." },
    { id: "M6", titulo: "Cálculo del costo de un día", tipo: "numero", tema: "costo", datos: diaCosto,
      enunciado: d => `Con las mismas reglas, un día empezó con ${d.o} camas ocupadas de 10 y ${d.w} pacientes en espera. Se admitió a ${d.a} y llegaron ${d.u} urgencias. Cada paciente que sigue en espera después de admitir cuesta 1 y cada urgencia remitida cuesta 15. Ningún paciente nuevo se quedó sin puesto en la lista. ¿Cuánto costó el día?`,
      casillas: ["Costo del día"],
      solucion: d => [d.w - d.a + 15 * d.rem],
      errores: [
        { id: "espera_antes", valor: d => [d.w + 15 * d.rem], mensaje: "Contó la espera de todos los que estaban en la lista en la mañana. Los admitidos ya no esperan." },
        { id: "todas_urgencias", valor: d => [d.w - d.a + 15 * d.u], mensaje: "Cobró todas las urgencias. Solo cuestan las que no encontraron cama." },
        { id: "sin_admitidos", valor: d => [d.w - d.a + 15 * mas(d.o + d.u - 10)], mensaje: "Al contar las camas libres para las urgencias olvidó que los admitidos ya ocupan cama." },
        { id: "solo_remision", valor: d => [15 * d.rem], mensaje: "Falta el costo de los pacientes que siguen en espera." },
        { id: "sin_remision", valor: d => [d.w - d.a], mensaje: "Falta el costo de las urgencias remitidas. Compare las urgencias con las camas que quedaban libres." } ],
      general: "Sume dos partes. Los pacientes que siguen en la lista, a 1 cada uno, y las urgencias que no cupieron, a 15 cada una." },
    { id: "M7", titulo: "Una actualización de Bellman", tipo: "numero", tema: "optimalidad", tolerancia: 0.006,
      datos: g => {
        for (;;) {
          const x = { c0: g.entero(1, 3), c1: g.entero(4, 6), p0: g.uno([0.2, 0.3]), p1: g.uno([0.7, 0.8]), b: 10 * g.entero(1, 3), m: 10 * g.entero(5, 7), g: 0.9 };
          x.q0 = x.c0 + x.g * (x.p0 * x.b + (1 - x.p0) * x.m); x.q1 = x.c1 + x.g * (x.p1 * x.b + (1 - x.p1) * x.m);
          if (x.q0 - x.q1 > 2) return x;
        }
      },
      enunciado: d => `Un sistema puede amanecer en una situación <em>buena</em>, con valor ${d.b}, o <em>mala</em>, con valor ${d.m}. Los valores son costos futuros. Hoy hay dos decisiones.${`<table class="datos"><tr><th>Decisión</th><th>Costo de hoy</th><th>Prob. de amanecer en la buena</th></tr><tr><td>Esperar</td><td>${d.c0}</td><td>${f2(d.p0, 1)}</td></tr><tr><td>Actuar</td><td>${d.c1}</td><td>${f2(d.p1, 1)}</td></tr></table>`}Con descuento 0,9 y buscando el menor costo, ¿cuál es el nuevo valor del estado de hoy? Use dos decimales.`,
      casillas: ["Valor del estado"],
      solucion: d => [Math.min(d.q0, d.q1)],
      errores: [
        { id: "maximo", valor: d => [Math.max(d.q0, d.q1)], mensaje: "Tomó la decisión de mayor costo. Aquí se minimiza." },
        { id: "sin_descuento", tema: "descuento", valor: d => [d.c1 + (d.p1 * d.b + (1 - d.p1) * d.m)], mensaje: "Falta multiplicar el valor de mañana por el descuento de 0,9." },
        { id: "descuenta_todo", tema: "descuento", valor: d => [d.g * (d.c1 + d.p1 * d.b + (1 - d.p1) * d.m)], mensaje: "Descontó también el costo de hoy. El descuento se aplica solo a lo que ocurre desde mañana." },
        { id: "prob_invertidas", valor: d => [Math.min(d.c0 + d.g * ((1 - d.p0) * d.b + d.p0 * d.m), d.c1 + d.g * ((1 - d.p1) * d.b + d.p1 * d.m))], mensaje: "Invirtió las probabilidades. La de la tabla corresponde a la situación buena." },
        { id: "solo_hoy", valor: d => [Math.min(d.c0, d.c1)], mensaje: "Ese es el menor costo de hoy. Falta sumar el valor promedio de mañana, y al hacerlo cambia la decisión." },
        { id: "sin_costo", valor: d => [d.g * (d.p1 * d.b + (1 - d.p1) * d.m)], mensaje: "Falta sumar el costo de hoy." } ],
      general: "Para cada decisión calcule el costo de hoy más 0,9 por el valor promedio de mañana. El valor del estado es la menor de las dos sumas." },
    { id: "M8", titulo: "Cota del error en la iteración de valor", tipo: "numero", tema: "iteracion", tolerancia: 0.0006,
      datos: g => ({ d: g.uno([0.01, 0.02, 0.03, 0.05]), g: g.uno([0.9, 0.95]) }),
      enunciado: d => `En una iteración de valor con descuento ${f2(d.g)}, el último barrido cambió los valores en ${f2(d.d)} como máximo. ¿Cuál es el mayor error que pueden tener todavía esos valores frente a los exactos? Use la cota del capítulo y tres decimales.`,
      casillas: ["Cota del error"],
      solucion: d => [d.g / (1 - d.g) * d.d],
      errores: [
        { id: "igual_cambio", valor: d => [d.d], mensaje: "Ese es el cambio entre dos barridos. El error puede ser mucho mayor, porque todavía faltan muchos cambios pequeños por sumar." },
        { id: "sin_gamma", valor: d => [d.d / (1 - d.g)], mensaje: "Está cerca. La cota para los valores del último barrido lleva el descuento también en el numerador." },
        { id: "solo_gamma", valor: d => [d.g * d.d], mensaje: "Multiplicó por el descuento una sola vez. Esa sería la reducción en el siguiente barrido, no el error que falta." } ],
      general: "La cota es el cambio del último barrido multiplicado por el descuento y dividido entre uno menos el descuento." },
  ];

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Transición de un día", tipo: "codigo", funcion: "transicion", tema: "transicion",
      enunciado: "Escriba la función que calcula el estado de mañana en la unidad de 10 camas y lista de 10. Recibe las camas ocupadas <code>o</code>, los pacientes en espera <code>w</code>, los admitidos <code>a</code>, las urgencias <code>u</code>, las altas <code>d</code> y los programados nuevos <code>n</code>. Devuelve la pareja <code>(o_manana, w_manana)</code>. Las altas ocurren después de las urgencias.",
      inicial: "def transicion(o, w, a, u, d, n):\n    # 1. Admita a los programados\n\n    # 2. Reciba las urgencias, sin pasar de 10 camas\n\n    # 3. Dé las altas y actualice la lista\n    o_manana = o\n    w_manana = w\n\n    return o_manana, w_manana\n",
      prueba: `
def correcta(o, w, a, u, d, n): return min(o + a + u, 10) - d, min(w - a + n, 10)
errores = [
  ("sin_tope", lambda o, w, a, u, d, n: (o + a + u - d, min(w - a + n, 10))),
  ("sin_tope_lista", lambda o, w, a, u, d, n: (min(o + a + u, 10) - d, w - a + n)),
  ("sin_topes", lambda o, w, a, u, d, n: (o + a + u - d, w - a + n)),
  ("altas_antes", lambda o, w, a, u, d, n: (min(o + a - d + u, 10), min(w - a + n, 10))),
  ("lista_sin_restar", lambda o, w, a, u, d, n: (min(o + a + u, 10) - d, min(w + n, 10))),
  ("orden_salida", lambda o, w, a, u, d, n: (min(w - a + n, 10), min(o + a + u, 10) - d)),
]
casos = [(7, 5, 2, 0, 3, 2), (7, 5, 2, 3, 4, 1), (4, 10, 1, 1, 2, 3), (9, 9, 0, 3, 5, 4), (9, 3, 1, 4, 1, 0), (0, 0, 0, 0, 0, 0)]
def describir(o, w, a, u, d, n): return f"o={o}, w={w}, a={a}, u={u}, d={d}, n={n}"
`,
      errores: [
        { id: "sin_tope", mensaje: "La ocupación puede pasar de 10. Falta el tope antes de restar las altas." },
        { id: "sin_tope_lista", mensaje: "La lista puede pasar de 10. Falta el tope de la lista." },
        { id: "sin_topes", mensaje: "Faltan los dos topes, el de las camas y el de la lista." },
        { id: "altas_antes", mensaje: "Las altas se restan antes de recibir las urgencias. En el modelo las altas se dan después, así que esas camas todavía no estaban libres." },
        { id: "lista_sin_restar", mensaje: "Los admitidos siguen contados en la lista." },
        { id: "orden_salida", mensaje: "Los dos valores están bien, pero en el orden contrario. Primero va la ocupación." } ] },
    { id: "P2", titulo: "Costo esperado de remisión", tipo: "codigo", funcion: "remision_esperada", tema: "costo",
      enunciado: "Escriba la función que calcula el costo esperado de remisión cuando quedan <code>libres</code> camas libres después de admitir. <code>prob[k]</code> es la probabilidad de que lleguen <code>k</code> urgencias, y cada urgencia que no encuentra cama cuesta <code>costo</code>.",
      inicial: "def remision_esperada(libres, prob, costo):\n    total = 0\n    for k in range(len(prob)):\n        # Cuántas de las k urgencias se remiten\n        pass\n    return total\n",
      prueba: `
def correcta(l, p, c): return sum(q * c * max(k - l, 0) for k, q in enumerate(p))
errores = [
  ("sin_positiva", lambda l, p, c: sum(q * c * (k - l) for k, q in enumerate(p))),
  ("solo_probabilidad", lambda l, p, c: c * sum(q for k, q in enumerate(p) if k > l)),
  ("promedio_primero", lambda l, p, c: c * max(sum(k * q for k, q in enumerate(p)) - l, 0)),
  ("todas", lambda l, p, c: c * sum(k * q for k, q in enumerate(p))),
  ("sin_costo", lambda l, p, c: sum(q * max(k - l, 0) for k, q in enumerate(p))),
  ("sin_hacer", lambda l, p, c: 0),
]
P = [0.4, 0.3, 0.2, 0.1]
casos = [(1, P, 15), (0, P, 15), (2, P, 10), (5, P, 15), (1, [0.1, 0.2, 0.3, 0.2, 0.2], 15)]
def describir(l, p, c): return f"libres={l}, prob={p}, costo={c}"
`,
      errores: [
        { id: "sin_positiva", mensaje: "Cuando llegan menos urgencias que camas libres, la resta da negativa y descuenta costo. En ese caso se remiten cero." },
        { id: "solo_probabilidad", mensaje: "Calculó la probabilidad de remitir alguna y la multiplicó por el costo. Si se remiten dos, el costo se cobra dos veces." },
        { id: "promedio_primero", mensaje: "Promedió las urgencias y luego restó las camas. El promedio puede caber en las camas libres y aun así haber días con remisión. Primero se calcula la remisión de cada caso y después se promedia." },
        { id: "todas", mensaje: "Cobra todas las urgencias que llegan, incluso las que sí encuentran cama." },
        { id: "sin_costo", mensaje: "Ese es el número esperado de urgencias remitidas. Falta multiplicar por el costo." },
        { id: "sin_hacer", mensaje: "La función devuelve siempre cero. Complete el cuerpo del ciclo." } ] },
    { id: "P3", titulo: "Cálculo de q(s, a)", tipo: "codigo", funcion: "valor_q", tema: "optimalidad",
      enunciado: "Escriba la función que calcula <em>q</em>(<em>s</em>, <em>a</em>). Recibe el costo de hoy, un diccionario <code>prob</code> con la probabilidad de cada estado de mañana, un diccionario <code>v</code> con el valor de cada estado y el descuento <code>gamma</code>.",
      inicial: "def valor_q(costo, prob, v, gamma):\n    # costo de hoy + gamma * promedio del valor de mañana\n    return ...\n",
      prueba: `
def prom(p, v): return sum(p[s] * v[s] for s in p)
def correcta(c, p, v, g): return c + g * prom(p, v)
errores = [
  ("sin_descuento", lambda c, p, v, g: c + prom(p, v)),
  ("descuenta_todo", lambda c, p, v, g: g * (c + prom(p, v))),
  ("promedio_simple", lambda c, p, v, g: c + g * sum(v[s] for s in p) / len(p)),
  ("sin_probabilidad", lambda c, p, v, g: c + g * sum(v[s] for s in p)),
  ("sin_costo", lambda c, p, v, g: g * prom(p, v)),
]
V = {"buena": 20, "media": 40, "mala": 70}
casos = [(5, {"buena": 0.7, "mala": 0.3}, V, 0.9), (0, {"media": 1.0}, V, 0.95), (3, {"buena": 0.2, "media": 0.5, "mala": 0.3}, V, 0.8)]
def describir(c, p, v, g): return f"costo={c}, prob={p}, v={v}, gamma={g}"
`,
      errores: [
        { id: "sin_descuento", tema: "descuento", mensaje: "Falta multiplicar el valor de mañana por gamma." },
        { id: "descuenta_todo", tema: "descuento", mensaje: "El descuento también multiplica el costo de hoy, que se paga completo." },
        { id: "promedio_simple", mensaje: "Promedió los valores como si todos los estados fueran igual de probables." },
        { id: "sin_probabilidad", mensaje: "Sumó los valores sin multiplicarlos por su probabilidad." },
        { id: "sin_costo", mensaje: "Falta sumar el costo de hoy." } ] },
    { id: "P4", titulo: "Un barrido de iteración de valor", tipo: "codigo", funcion: "barrido", tema: "iteracion",
      enunciado: "Escriba un barrido completo. <code>modelo[s][a]</code> es la pareja <code>(costo, prob)</code> de tomar la decisión <code>a</code> en el estado <code>s</code>, donde <code>prob</code> es un diccionario de estados de mañana. Devuelva <code>(v_nuevo, politica)</code>, dos diccionarios por estado. Todos los valores nuevos se calculan con los valores viejos <code>v</code>.",
      inicial: "def barrido(modelo, v, gamma):\n    v_nuevo, politica = {}, {}\n    for s in modelo:\n        mejor = float('inf')\n        for a, (costo, prob) in modelo[s].items():\n            # Calcule q y guarde la decisión de menor costo\n            pass\n    return v_nuevo, politica\n",
      prueba: `
def _b(m, v, g, elegir=min, enlugar=False, desc=True, miope=False):
    v = dict(v); n, p = {}, {}
    for s in m:
        q = {a: c + (0 if miope else (g if desc else 1) * sum(pr[x] * v[x] for x in pr)) for a, (c, pr) in m[s].items()}
        p[s] = elegir(q, key=q.get); n[s] = q[p[s]]
        if enlugar: v[s] = n[s]
    return n, p
def correcta(m, v, g): return _b(m, v, g)
errores = [
  ("maximo", lambda m, v, g: _b(m, v, g, max)),
  ("en_lugar", lambda m, v, g: _b(m, v, g, enlugar=True)),
  ("sin_descuento", lambda m, v, g: _b(m, v, g, desc=False)),
  ("miope", lambda m, v, g: _b(m, v, g, miope=True)),
  ("sin_hacer", lambda m, v, g: ({}, {})),
  ("orden_salida", lambda m, v, g: _b(m, v, g)[::-1]),
]
M = {"alta": {"operar": (0, {"alta": 0.5, "baja": 0.5})},
     "baja": {"operar": (4, {"baja": 1.0}), "cargar": (6, {"alta": 1.0})}}
M3 = {"A": {"x": (1, {"B": 0.9, "C": 0.1}), "y": (3, {"A": 1.0})}, "B": {"x": (2, {"C": 1.0}), "y": (5, {"A": 0.6, "B": 0.4})}, "C": {"x": (9, {"A": 1.0}), "y": (8, {"C": 1.0})}}
casos = [(M, {"alta": 10, "baja": 30}, 0.9), (M, {"alta": 0, "baja": 0}, 0.9), (M3, {"A": 12, "B": 20, "C": 31}, 0.8)]
def describir(m, v, g): return f"v={v} y gamma={g} en un modelo de {len(m)} estados"
`,
      errores: [
        { id: "maximo", mensaje: "Guarda la decisión de mayor costo. Revise la comparación con el mejor valor encontrado." },
        { id: "en_lugar", mensaje: "Usa valores nuevos dentro del mismo barrido, porque modifica v mientras recorre los estados. Ese método también converge, pero no es el que se pide. Escriba los resultados en v_nuevo y deje v intacto." },
        { id: "sin_descuento", tema: "descuento", mensaje: "Falta multiplicar el valor de mañana por gamma." },
        { id: "miope", tema: "optimalidad", mensaje: "Compara solo el costo de hoy. Falta sumar el valor promedio de mañana." },
        { id: "sin_hacer", mensaje: "Los dos diccionarios salen vacíos. Falta guardar el valor y la decisión de cada estado." },
        { id: "orden_salida", mensaje: "Los dos diccionarios están bien, pero en el orden contrario. Primero van los valores." } ] },
    { id: "P5", titulo: "Iteración de valor con regla de parada", tipo: "codigo", funcion: "iterar", tema: "iteracion",
      enunciado: "Complete la iteración de valor. Empiece con todos los valores en cero, repita barridos y deténgase cuando la cota <em>γ</em>/(1 − <em>γ</em>) por el mayor cambio del último barrido sea menor o igual que <code>error</code>. Devuelva <code>(v, politica, barridos)</code>. La función <code>barrido</code> ya está disponible con el formato del ejercicio anterior.",
      ayuda: `def barrido(modelo, v, gamma):
    n, p = {}, {}
    for s in modelo:
        q = {a: c + gamma * sum(pr[x] * v[x] for x in pr) for a, (c, pr) in modelo[s].items()}
        p[s] = min(q, key=q.get)
        n[s] = q[p[s]]
    return n, p
`,
      inicial: "def iterar(modelo, gamma, error):\n    v = {s: 0.0 for s in modelo}\n    barridos = 0\n    while True:\n        v_nuevo, politica = barrido(modelo, v, gamma)\n        barridos += 1\n        # Calcule el mayor cambio y decida si se detiene\n        break\n    return v, politica, barridos\n",
      prueba: `
def barrido(modelo, v, gamma):
    n, p = {}, {}
    for s in modelo:
        q = {a: c + gamma * sum(pr[x] * v[x] for x in pr) for a, (c, pr) in modelo[s].items()}
        p[s] = min(q, key=q.get); n[s] = q[p[s]]
    return n, p
def _it(m, g, e, cota=lambda d, g: g / (1 - g) * d, medir=lambda n, v: max(abs(n[s] - v[s]) for s in n), viejo=False):
    v, k = {s: 0.0 for s in m}, 0
    while True:
        n, p = barrido(m, v, g); k += 1; d = medir(n, v)
        if cota(d, g) <= e or k > 3000: return (v if viejo else n), p, k
        v = n
correcta = _it
errores = [
  ("sin_cota", lambda m, g, e: _it(m, g, e, cota=lambda d, g: d)),
  ("sin_gamma", lambda m, g, e: _it(m, g, e, cota=lambda d, g: d / (1 - g))),
  ("un_estado", lambda m, g, e: _it(m, g, e, medir=lambda n, v: abs(list(n.values())[0] - list(v.values())[0]))),
  ("minimo", lambda m, g, e: _it(m, g, e, medir=lambda n, v: min(abs(n[s] - v[s]) for s in n))),
  ("valores_viejos", lambda m, g, e: _it(m, g, e, viejo=True)),
  ("un_barrido", lambda m, g, e: (dict.fromkeys(m, 0.0), barrido(m, dict.fromkeys(m, 0.0), g)[1], 1)),
  ("un_barrido", lambda m, g, e: barrido(m, dict.fromkeys(m, 0.0), g) + (1,)),
]
M = {"alta": {"operar": (0, {"alta": 0.5, "baja": 0.5})},
     "baja": {"operar": (4, {"baja": 1.0}), "cargar": (6, {"alta": 1.0})}}
M3 = {"A": {"x": (1, {"B": 0.9, "C": 0.1}), "y": (3, {"A": 1.0})}, "B": {"x": (2, {"C": 1.0}), "y": (5, {"A": 0.6, "B": 0.4})}, "C": {"x": (9, {"A": 1.0}), "y": (8, {"C": 1.0})}}
MR = {s: M[s] for s in ("baja", "alta")}
casos = [(M, 0.9, 0.1), (M, 0.9, 0.001), (MR, 0.9, 0.01), (M3, 0.8, 0.01)]
def describir(m, g, e): return f"gamma={g} y error={e} en un modelo de {len(m)} estados"
`,
      errores: [
        { id: "sin_cota", mensaje: "Se detiene cuando el cambio es pequeño, pero el error puede ser mucho mayor que el cambio. Falta el factor γ/(1 − γ)." },
        { id: "sin_gamma", mensaje: "La cota que se pide multiplica el cambio por γ/(1 − γ), y usó 1/(1 − γ). Funciona, pero hace barridos de más." },
        { id: "un_estado", mensaje: "Mide el cambio en un solo estado. Los demás pueden seguir cambiando, así que se toma el mayor cambio de todos." },
        { id: "minimo", mensaje: "Mide el menor cambio entre los estados. La garantía necesita el mayor." },
        { id: "valores_viejos", mensaje: "Devuelve los valores del barrido anterior. La cota se refiere a los últimos calculados." },
        { id: "un_barrido", mensaje: "Se detiene después del primer barrido. Falta la condición de parada y actualizar v antes de repetir." } ] },
  ];

  const api = { id: "s01", titulo: "Semana 1 · Decisión secuencial y programación dinámica", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se formula el modelo a partir de un enunciado. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Python se ejecuta en su navegador, sin instalar nada. La primera vez tarda unos segundos en cargar.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s01 = api;
})(typeof window !== "undefined" ? window : globalThis);
