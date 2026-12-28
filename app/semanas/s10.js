// Ejercicios de la semana 10. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s10/capitulo.html", LEC = "../semanas/s10/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    aplicacion: ["Procedimiento de una aplicación", CAP + "#aplicacion"],
    modelob: ["Formulación de la bodega", CAP + "#modelo-bodega"],
    optimob: ["Política óptima de la bodega", CAP + "#optimo-bodega"],
    reglasb: ["Regla de nivel y regla con tope", CAP + "#reglas-bodega"],
    entrenarb: ["Entrenamiento en la bodega", CAP + "#entrenar-bodega"],
    demora: ["Valor de un proveedor más rápido", CAP + "#demora"],
    modelol: ["Formulación de la línea", CAP + "#modelo-linea"],
    reglal: ["Regla de la suma", CAP + "#regla-linea"],
    raros: ["Decisiones en estados que no aparecen", CAP + "#estados-raros"],
    sensor: ["Valor de medir el desgaste", CAP + "#sensor"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Cerveza pedida y no recibida", tipo: "opcion", tema: "lectura",
      enunciado: "En los juegos que analizó Sterman, ¿cómo trataban los jugadores los pedidos que ya habían hecho y no habían llegado?",
      opciones: [
        { texto: "Los contaban completos, como si ya estuvieran guardados.", error: "completos", mensaje: "Eso era lo correcto. En promedio les daban un peso cercano a la tercera parte." },
        { texto: "Los contaban solo en parte, y volvían a pedir lo que ya venía en camino.", ok: true },
        { texto: "Dejaban de pedir hasta que llegaran.", error: "esperar", mensaje: "Hacían lo contrario. Como seguía faltando cerveza, volvían a pedir." } ] },
    { id: "L2", titulo: "Oscilación con la demanda quieta", tipo: "opcion", tema: "lectura",
      enunciado: "En la tabla de los transformadores, la demanda aumenta una sola semana. ¿Por qué la regla A sigue oscilando siete semanas después?",
      opciones: [
        { texto: "Porque las fallas de la red cambian cada semana.", error: "demanda", mensaje: "Desde la segunda semana fallan siempre 5. La oscilación viene de la regla." },
        { texto: "Porque el nivel de 12 es muy bajo.", error: "nivel", mensaje: "Con otro nivel también oscilaría. Falta contar lo que viene en camino." },
        { texto: "Porque pide de nuevo lo que ya viene en camino, y cuando llega todo le sobra.", ok: true } ] },
    { id: "L3", titulo: "Mantenimiento y almacén", tipo: "opcion", tema: "lectura",
      enunciado: "¿Por qué importa cuántos lotes hay en el almacén al programar un mantenimiento?",
      opciones: [
        { texto: "Porque durante el mantenimiento no se produce, y los lotes guardados atienden el despacho.", ok: true },
        { texto: "Porque con más lotes la máquina se desgasta más.", error: "desgaste", mensaje: "El desgaste depende de los turnos de producción. El almacén determina cuánto cuesta perder un turno." },
        { texto: "Porque el mantenimiento es más barato con el almacén vacío.", error: "vacio", mensaje: "Con el almacén vacío es más costoso, porque ese turno deja pedidos sin atender." } ] },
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

  const partes = { estado: "Estado", decision: "Decisión", azar: "Incertidumbre", costo: "Costo", dato: "Dato fijo del modelo" };
  const pistasP = {
    estado: "piense en si se conoce antes de decidir, cambia de una semana a otra y afecta lo que sigue.",
    decision: "piense en si alguien lo escoge en ese momento.",
    azar: "piense en si se conoce solo después de decidir.",
    costo: "piense en si es lo que se paga al final de la semana.",
    dato: "piense en si conserva el mismo valor durante todo el problema.",
  };
  const metodos = { exacto: "Iteración de valor", dqn: "DQN", dcl: "DCL" };
  const pistasM = {
    exacto: "compare el número de estados con lo que cabe en una tabla.",
    dqn: "piense en si se puede simular muchas veces desde el mismo estado.",
    dcl: "piense en si hay un simulador rápido y una regla inicial.",
  };
  const media = (p, f) => p.reduce((s, x, d) => s + x * f(d), 0), falta = (p, i) => media(p, d => Math.max(d - i, 0));

  const modelamiento = [
    { id: "M1", titulo: "Elementos de un banco de sangre", tipo: "clasificar", tema: "modelob", categorias: partes, pistas: pistasP,
      enunciado: "Un hospital pide plaquetas cada día. El pedido llega dos días después. Si faltan, se traen de otro hospital a un costo mayor. Clasifique cada elemento.",
      elementos: [
        { texto: "Las bolsas que hay hoy en el hospital", es: "estado" },
        { texto: "Las bolsas pedidas ayer, que llegan mañana", es: "estado" },
        { texto: "Las bolsas que se piden hoy", es: "decision" },
        { texto: "Las bolsas que se necesitarán durante el día", es: "azar" },
        { texto: "Los dos días que tarda la entrega", es: "dato" },
        { texto: "Lo que se paga por las bolsas traídas de otro hospital", es: "costo" } ] },
    { id: "M2", titulo: "Una semana de la bodega", tipo: "numero", tema: "modelob", tolerancia: 0.01,
      datos: g => ({ x: g.entero(3, 9), y: g.entero(2, 8), S: g.entero(16, 21), d: g.entero(2, 12), a: g.uno([6, 9, 12]) }),
      enunciado: d => `Hoy hay ${d.x} transformadores en la bodega y ${d.y} llegan el próximo lunes. Lo que se pide hoy llega en dos lunes. La regla completa ${d.S} entre la bodega y el camino. En la semana fallan ${d.d}. Guardar cuesta 1 por unidad que queda, y cada faltante se alquila por ${d.a} y no queda pendiente. Calcule el pedido de hoy, el costo de la semana y los transformadores que habrá el próximo lunes.`,
      casillas: ["Pedido de hoy", "Costo de la semana", "En la bodega el próximo lunes"],
      solucion: d => [Math.max(d.S - d.x - d.y, 0), Math.max(d.x - d.d, 0) + d.a * Math.max(d.d - d.x, 0), Math.max(d.x - d.d, 0) + d.y],
      errores: [
        { id: "sin_camino", tema: "lectura", valor: d => [Math.max(d.S - d.x, 0), Math.max(d.x - d.d, 0) + d.a * Math.max(d.d - d.x, 0), Math.max(d.x - d.d, 0) + d.y], mensaje: "El pedido no descuenta lo que viene en camino. El nivel se completa entre la bodega y el camino." },
        { id: "pendiente", valor: d => [Math.max(d.S - d.x - d.y, 0), Math.max(d.x - d.d, 0) + d.a * Math.max(d.d - d.x, 0), d.x - d.d + d.y], mensaje: "Dejó pendientes los faltantes. Se alquilaron, así que la bodega queda en cero antes de recibir el pedido." },
        { id: "llega_hoy", valor: d => [Math.max(d.S - d.x - d.y, 0), Math.max(d.x - d.d, 0) + d.a * Math.max(d.d - d.x, 0), Math.max(d.x - d.d, 0) + Math.max(d.S - d.x - d.y, 0)], mensaje: "El próximo lunes llegan los que ya venían en camino. El pedido de hoy llega un lunes después." },
        { id: "usa_camino", valor: d => [Math.max(d.S - d.x - d.y, 0), Math.max(d.x + d.y - d.d, 0) + d.a * Math.max(d.d - d.x - d.y, 0), Math.max(d.x + d.y - d.d, 0)], mensaje: "Usó esta semana los transformadores que llegan el próximo lunes. Todavía no están disponibles." } ],
      general: "El pedido es el nivel menos lo que hay y lo que viene. El costo usa solo lo que hay hoy. El próximo lunes hay lo que sobró más lo que venía en camino." },
    { id: "M3", titulo: "Número de estados según la demora", tipo: "numero", tema: "optimob", tolerancia: 0.5,
      datos: g => ({ h: g.entero(10, 25), z: g.entero(5, 12), L: g.uno([2, 3, 4]) }),
      enunciado: d => `En una bodega puede haber de 0 a ${d.h} unidades, y cada pedido es de 0 a ${d.z}. La entrega tarda ${d.L} semanas y se pide todas las semanas. El estado se observa antes de pedir. ¿Cuántos estados tiene el problema? ¿Y cuántos tendría con una semana más de demora?`,
      casillas: ["Estados", "Estados con una semana más"],
      solucion: d => [(d.h + 1) * (d.z + 1) ** (d.L - 1), (d.h + 1) * (d.z + 1) ** d.L],
      errores: [
        { id: "uno_mas", valor: d => [(d.h + 1) * (d.z + 1) ** d.L, (d.h + 1) * (d.z + 1) ** (d.L + 1)], mensaje: "Incluyó el pedido de hoy en el estado. El pedido de hoy es la decisión. Con una entrega de L semanas hay L − 1 pedidos en camino." },
        { id: "sin_cero", valor: d => [d.h * d.z ** (d.L - 1), d.h * d.z ** d.L], mensaje: "Falta contar el cero en cada cantidad." },
        { id: "suma", valor: d => [d.h + 1 + (d.z + 1) * (d.L - 1), d.h + 1 + (d.z + 1) * d.L], mensaje: "Sumó las posibilidades. Los números del estado se combinan todos con todos, y por eso se multiplican." } ],
      general: "El estado tiene lo que hay en la bodega y los L − 1 pedidos en camino. Se multiplican las posibilidades de cada uno, incluido el cero." },
    { id: "M4", titulo: "Costo de un mantenimiento", tipo: "numero", tema: "modelol", tolerancia: 0.011,
      datos: g => ({ p: g.uno([[.2, .35, .3, .15], [.1, .4, .3, .2], [.25, .35, .25, .15], [.15, .3, .35, .2]]), i: g.uno([1, 2]), c: g.uno([10, 20, 30]), m: g.entero(4, 9) }),
      enunciado: d => `El mantenimiento de una línea cuesta ${d.m} y ocupa el turno completo. Los lotes que se despachan en un turno tienen estas probabilidades.${tabla(["Lotes", "0", "1", "2", "3"], [["Probabilidad", ...d.p.map(con)]])}Cada lote que falta cuesta ${d.c}. No tenga en cuenta el costo de guardar. Calcule el costo esperado del turno de mantenimiento si el almacén está vacío y si tiene ${d.i} ${d.i === 1 ? "lote" : "lotes"}.`,
      casillas: ["Con el almacén vacío", "Con lotes en el almacén"],
      solucion: d => [redondo(d.m + d.c * falta(d.p, 0)), redondo(d.m + d.c * falta(d.p, d.i))],
      errores: [
        { id: "sin_faltantes", valor: d => [redondo(d.c * falta(d.p, 0)), redondo(d.c * falta(d.p, d.i))], mensaje: "Calculó bien lo que falta. Al costo del turno le falta sumar el del mantenimiento." },
        { id: "probabilidad", valor: d => [redondo(d.m + d.c * (1 - d.p[0])), redondo(d.m + d.c * d.p.reduce((s, x, k) => s + (k > d.i ? x : 0), 0))], mensaje: "Multiplicó por la probabilidad de que falte algo. Si faltan dos lotes se pagan dos. Se necesita el número esperado de faltantes." },
        { id: "media_menos", valor: d => [redondo(d.m + d.c * falta(d.p, 0)), redondo(d.m + d.c * Math.max(media(d.p, x => x) - d.i, 0))], mensaje: "Con el almacén vacío es correcto. Con lotes restó el almacén a la demanda promedio. Aunque el promedio alcance, en algunos turnos faltan lotes. Calcule lo que falta con cada demanda y después promedie." } ],
      general: "Con i lotes, lo que falta con una demanda d es max(d − i, 0). Se promedia con las probabilidades, se multiplica por el costo de cada faltante y se suma el mantenimiento." },
    { id: "M5", titulo: "Falla sin medir el desgaste", tipo: "numero", tema: "sensor", tolerancia: 0.0006,
      datos: g => { const u = g.uno([.2, .3, .4, .5]), f1 = g.uno([.04, .05, .08, .1]); return { u, f1, f2: redondo(f1 + g.uno([.08, .1, .12, .15]), 2) }; },
      enunciado: d => `Una línea sale del mantenimiento con desgaste 0. Después de cada turno de producción el desgaste sube un nivel con probabilidad ${con(d.u)}. La probabilidad de falla en un turno es 0 con desgaste 0, ${con(d.f1)} con desgaste 1 y ${con(d.f2)} con desgaste 2. No se mide el desgaste. Calcule la probabilidad de falla en el segundo turno, y en el tercero si en el segundo no se tiene en cuenta que la línea no falló. Use cuatro decimales.`,
      casillas: ["En el segundo turno", "En el tercer turno"],
      solucion: d => [redondo(d.u * d.f1), redondo(2 * d.u * (1 - d.u) * d.f1 + d.u ** 2 * d.f2)],
      errores: [
        { id: "seguro", valor: d => [d.f1, d.f2], mensaje: "Supuso que el desgaste sube en todos los turnos. Sube solo con cierta probabilidad, así que se promedia sobre los niveles posibles." },
        { id: "un_camino", valor: d => [redondo(d.u * d.f1), redondo(d.u * (1 - d.u) * d.f1 + d.u ** 2 * d.f2)], mensaje: "El segundo turno es correcto. Para llegar al desgaste 1 en el tercero hay dos caminos, subir en el primer turno o en el segundo." },
        { id: "sin_uno", valor: d => [redondo(d.u * d.f1), redondo(d.u ** 2 * d.f2)], mensaje: "El segundo turno es correcto. En el tercero la línea también puede estar en desgaste 1, y ese caso aporta a la probabilidad de falla." } ],
      general: "Se calcula la probabilidad de cada nivel de desgaste y se multiplica por la probabilidad de falla de ese nivel. En el tercer turno, el desgaste 1 tiene probabilidad 2u(1 − u), y el desgaste 2, u²." },
    { id: "M6", titulo: "Valor de una entrega más rápida", tipo: "numero", tema: "demora", tolerancia: 0.6,
      datos: g => { const a = g.entero(58, 72) / 10, b = redondo(a - g.entero(4, 11) / 10, 1); return { a, b, v: redondo(a + g.entero(3, 20) / 10, 1), h: g.uno([10, 20, 50]), c: g.entero(1, 4) * 100 }; },
      enunciado: d => `Con entrega en dos semanas, la mejor regla cuesta ${con(d.a)} por semana. Con entrega en una semana, la regla actual costaría ${con(d.v)}, y la mejor regla para esa demora, ${con(d.b)}. Cada unidad de costo equivale a ${d.h} mil pesos. El proveedor rápido cobra ${d.c} mil pesos más al año. Con 52 semanas, calcule cuánto vale al año la rapidez y cuánto gana la empresa si cambia de proveedor, en miles de pesos.`,
      casillas: ["Valor anual de la rapidez", "Ganancia neta"],
      solucion: d => [redondo((d.a - d.b) * 52 * d.h), redondo((d.a - d.b) * 52 * d.h - d.c)],
      errores: [
        { id: "misma_regla", valor: d => [redondo((d.a - d.v) * 52 * d.h), redondo((d.a - d.v) * 52 * d.h - d.c)], mensaje: "Usó la regla actual con la entrega rápida. Cada proveedor se evalúa con la mejor regla para su demora." },
        { id: "una_semana", valor: d => [redondo((d.a - d.b) * d.h), redondo((d.a - d.b) * d.h - d.c)], mensaje: "El ahorro es por semana y el cobro es por año. Multiplique por 52." },
        { id: "sin_cobro", valor: d => [redondo((d.a - d.b) * 52 * d.h), redondo((d.a - d.b) * 52 * d.h)], mensaje: "El valor de la rapidez es correcto. A la ganancia le falta restar lo que cobra el proveedor." } ],
      general: "La rapidez vale la diferencia entre las dos mejores reglas, por 52 y por el valor de cada unidad. A la ganancia se le resta lo que cobra de más el proveedor." },
    { id: "M7", titulo: "Pedidos grandes después de una escasez", tipo: "opcion", tema: "reglasb",
      enunciado: "La bodega quedó vacía y tampoco viene nada en camino. La entrega tarda dos semanas y los faltantes se alquilan. La regla de nivel pide 12, que es el máximo que acepta el proveedor, y la política óptima, 7. ¿Cuál es la razón?",
      opciones: [
        { texto: "La política óptima ahorra en el costo de cada pedido.", error: "pedido", mensaje: "En este problema pedir no tiene costo. La razón está en lo que ocurre mientras llega el pedido." },
        { texto: "Las fallas de las próximas dos semanas se atienden con alquileres y no hay que reponerlas. Un pedido de 12 llegaría cuando ya no hace falta.", ok: true },
        { texto: "Con 7 se evita la escasez de esta semana.", error: "esta_semana", mensaje: "Ningún pedido evita la escasez de esta semana, porque llega en dos." },
        { texto: "La política óptima está mal calculada, porque con 7 seguirá faltando.", error: "error", mensaje: "Con 7 por semana, la bodega recibe más de lo que falla en promedio y se recupera poco a poco. Pedir 12 de una vez cuesta más en almacenamiento." } ] },
    { id: "M8", titulo: "Método para cada caso", tipo: "clasificar", tema: "aplicacion", categorias: metodos, pistas: pistasM,
      enunciado: "Escoja el método que probaría primero en cada caso.",
      elementos: [
        { texto: "Una línea con 54 estados y probabilidades conocidas", es: "exacto" },
        { texto: "Una bodega con entrega en ocho semanas, un simulador que hace millones de semanas por segundo y una regla de nivel en uso", es: "dcl" },
        { texto: "Un horno del que solo se tiene un equipo de pruebas, que no se puede volver a poner en un estado anterior", es: "dqn" },
        { texto: "Una bodega con 299 estados y fallas de Poisson con media conocida", es: "exacto" },
        { texto: "Un problema con opciones muy parecidas, costos muy variables y un simulador rápido que puede comenzar en cualquier estado", es: "dcl" } ] },
    { id: "M9", titulo: "Revisión de una red de mantenimiento", tipo: "opcion", tema: "raros",
      enunciado: `Una red para la línea de envasado cuesta 4,25 por turno en una simulación de 100.000 turnos. La regla actual cuesta 4,85. Al revisar la tabla de decisiones aparece lo siguiente.${tabla(["Estado", "Propuesta", "Veces en la simulación"], [["Desgaste 1, 2 lotes", "Producir", "6.800"], ["Desgaste 3, 0 lotes", "Mantener", "240"], ["Desgaste 4, 0 lotes", "Dejar parada", "0"]])}¿Qué se hace antes de instalarla?`,
      opciones: [
        { texto: "Nada. El último estado no ocurre y el costo ya demostró que la red es buena.", error: "nada", mensaje: "No ocurrió en la simulación. Puede ocurrir si se aplaza un mantenimiento o si la red se instala cuando la línea ya está desgastada. En ese caso la línea no volvería a arrancar." },
        { texto: "Obligar a mantener con desgaste alto, evaluar de nuevo e incluir la condición en el plan de uso.", ok: true },
        { texto: "Descartar la red y conservar la regla actual.", error: "descartar", mensaje: "La red mejora el costo, y el defecto se corrige con una condición sencilla." },
        { texto: "Repetir la simulación con más turnos para medir mejor el costo.", error: "simular", mensaje: "Con más turnos el costo seguiría en 4,25, porque la red nunca llega a ese estado desde el inicio de la simulación." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Pedido con nivel y tope", tipo: "codigo", funcion: "pedido", tema: "reglasb",
      enunciado: "<code>hay</code> es el número de unidades en la bodega y <code>camino</code>, una lista con los pedidos que no han llegado. Devuelva lo que falta para completar <code>nivel</code> entre la bodega y el camino, sin pasar de <code>tope</code>.",
      inicial: "def pedido(hay, camino, nivel, tope):\n    return ...\n",
      prueba: `
def correcta(x, y, S, k): return max(0, min(k, S - x - sum(y)))
errores = [
  ("sin_camino", lambda x, y, S, k: max(0, min(k, S - x))),
  ("solo_proximo", lambda x, y, S, k: max(0, min(k, S - x - (y[0] if y else 0)))),
  ("sin_tope", lambda x, y, S, k: max(0, S - x - sum(y))),
  ("sin_cero", lambda x, y, S, k: min(k, S - x - sum(y))),
  ("tope_total", lambda x, y, S, k: max(0, min(k - sum(y), S - x - sum(y)))),
]
casos = [(7, [5], 19, 6), (12, [5], 19, 6), (4, [6, 3], 24, 8), (15, [6], 19, 6), (0, [], 14, 6), (9, [4, 5, 2], 24, 6)]
def describir(x, y, S, k): return f"hay={x}, camino={y}, nivel={S} y tope={k}"
`,
      errores: [
        { id: "sin_camino", tema: "lectura", mensaje: "No descuenta lo que viene en camino. Así se pide dos veces lo mismo." },
        { id: "solo_proximo", mensaje: "Descuenta solo el primer pedido en camino. Se descuentan todos." },
        { id: "sin_tope", mensaje: "Con la bodega casi vacía el pedido pasa del tope." },
        { id: "sin_cero", mensaje: "Cuando hay más unidades que el nivel, el resultado es negativo. Lo mínimo es cero." },
        { id: "tope_total", mensaje: "El tope limita el pedido de hoy. Los pedidos anteriores no lo reducen." } ] },
    { id: "P2", titulo: "Una semana con entrega demorada", tipo: "codigo", funcion: "paso", tema: "modelob",
      enunciado: "El estado es <code>(hay, camino)</code>. <code>camino</code> es una tupla, y su primer elemento llega el próximo lunes. En la semana fallan <code>fallas</code> y se había pedido <code>pide</code>. Guardar cuesta 1 por unidad que queda, y cada faltante cuesta <code>alquilar</code> y no queda pendiente. Devuelva el par (nuevo estado, costo).",
      inicial: "def paso(estado, pide, fallas, alquilar):\n    hay, camino = estado\n    ...\n",
      prueba: `
def correcta(s, z, d, a):
    x, y = s; r = max(x - d, 0); return (r + y[0], tuple(y[1:]) + (z,)), r + a * max(d - x, 0)
def _pend(s, z, d, a):
    x, y = s; return (x - d + y[0], tuple(y[1:]) + (z,)), correcta(s, z, d, a)[1]
def _hoy(s, z, d, a):
    x, y = s; r = max(x + y[0] - d, 0); return (r, tuple(y[1:]) + (z,)), r + a * max(d - x - y[0], 0)
def _final(s, z, d, a):
    x, y = s; r = max(x - d, 0); return (r + y[-1], (z,) + tuple(y[:-1])), r + a * max(d - x, 0)
def _sin(s, z, d, a):
    x, y = s; r = max(x - d, 0); return (r + y[0], tuple(y) + (z,)), r + a * max(d - x, 0)
def _costo(s, z, d, a):
    (n, c), x = correcta(s, z, d, a), s[0]; return n, n[0] + a * max(d - x, 0)
errores = [("pendiente", _pend), ("llega_antes", _hoy), ("orden", _final), ("sin_quitar", _sin), ("costo_despues", _costo)]
casos = [((7, (5, 6)), 4, 9, 9), ((7, (5, 6)), 4, 4, 9), ((3, (2,)), 6, 8, 9), ((10, (1, 0, 5)), 3, 6, 12), ((5, (5,)), 7, 5, 9)]
def describir(s, z, d, a): return f"estado={s}, pide={z}, fallas={d} y alquilar={a}"
`,
      errores: [
        { id: "pendiente", mensaje: "La bodega puede quedar con un número negativo. Los faltantes se alquilaron y no quedan pendientes." },
        { id: "llega_antes", mensaje: "Usa esta semana los que llegan el próximo lunes. Llegan después de las fallas." },
        { id: "orden", tema: "python", mensaje: "El orden de los pedidos está invertido. Llega el primero de la tupla, y el nuevo se agrega al final." },
        { id: "sin_quitar", tema: "python", mensaje: "El pedido que llegó sigue apareciendo en camino. Se quita el primero de la tupla." },
        { id: "costo_despues", mensaje: "Cobra por guardar también los que llegan el próximo lunes. El costo de la semana usa solo los que quedaron." } ] },
    { id: "P3", titulo: "Regla de la suma", tipo: "codigo", funcion: "turno", tema: "reglal",
      enunciado: "Devuelva <code>\"mantener\"</code> si hay algún desgaste y el desgaste más los lotes suman <code>k</code> o más. Si no, <code>\"producir\"</code> cuando hay <code>m</code> lotes o menos. En los otros casos, <code>\"parar\"</code>.",
      inicial: "def turno(desgaste, lotes, k, m):\n    return ...\n",
      prueba: `
def _t(w, i, k, m, a, b): return "mantener" if a else "producir" if b else "parar"
def correcta(w, i, k, m): return _t(w, i, k, m, w >= 1 and w + i >= k, i <= m)
errores = [
  ("sin_desgaste", lambda w, i, k, m: _t(w, i, k, m, w + i >= k, i <= m)),
  ("estricto", lambda w, i, k, m: _t(w, i, k, m, w >= 1 and w + i > k, i <= m)),
  ("solo_desgaste", lambda w, i, k, m: _t(w, i, k, m, w >= k, i <= m)),
  ("produce_menos", lambda w, i, k, m: _t(w, i, k, m, w >= 1 and w + i >= k, i < m)),
  ("primero_producir", lambda w, i, k, m: "producir" if i <= m else "mantener" if w >= 1 and w + i >= k else "parar"),
]
casos = [(3, 1, 3, 2), (0, 5, 3, 2), (1, 2, 3, 2), (2, 0, 3, 2), (3, 0, 3, 2), (0, 2, 3, 2), (1, 1, 3, 2), (1, 3, 5, 2), (2, 4, 5, 3)]
def describir(w, i, k, m): return f"desgaste={w}, lotes={i}, k={k} y m={m}"
`,
      errores: [
        { id: "sin_desgaste", mensaje: "Hace mantenimiento a una línea sin desgaste cuando el almacén está lleno. Falta la condición de que haya algún desgaste." },
        { id: "estricto", mensaje: "Con una suma igual a k ya se hace mantenimiento." },
        { id: "solo_desgaste", mensaje: "Compara solo el desgaste con k. Se le suman los lotes." },
        { id: "produce_menos", mensaje: "Con exactamente m lotes todavía se produce." },
        { id: "primero_producir", mensaje: "Revisa primero si se debe producir. El mantenimiento tiene prioridad." } ] },
    { id: "P4", titulo: "Probabilidad de falla sin medir", tipo: "codigo", funcion: "falla", tema: "sensor",
      enunciado: "<code>fallas[w]</code> es la probabilidad de falla con desgaste w. La línea sale del mantenimiento con desgaste 0, y después de cada turno el desgaste sube un nivel con probabilidad <code>sube</code>, hasta el último nivel. Devuelva una lista con la probabilidad de falla en cada uno de los primeros <code>n</code> turnos. No tenga en cuenta que la línea no ha fallado.",
      inicial: "def falla(fallas, sube, n):\n    prob = [1.0] + [0.0] * (len(fallas) - 1)\n    lista = []\n    ...\n    return lista\n",
      prueba: `
def _f(f, u, n, tope=True, antes=False, mueve=True):
    b = [1.0] + [0.0] * (len(f) - 1); r = []
    for _ in range(n):
        c = [b[w] * (1 - (u if w < len(b) - 1 or not tope else 0)) + (b[w - 1] * u if w else 0) for w in range(len(b))]
        r.append(sum(p * q for p, q in zip(c if antes else b, f))); b = c
    return r
def correcta(f, u, n): return _f(f, u, n)
errores = [
  ("sin_ultimo", lambda f, u, n: _f(f, u, n, tope=False)),
  ("adelantado", lambda f, u, n: _f(f, u, n, antes=True)),
  ("seguro", lambda f, u, n: [f[min(t, len(f) - 1)] for t in range(n)]),
  ("promedio", lambda f, u, n: [f[min(int(t * u), len(f) - 1)] for t in range(n)]),
  ("solo_final", lambda f, u, n: _f(f, u, n)[-1]),
]
casos = [([0, .05, .12, .25, .45], .3, 7), ([0, .2, .6], .5, 5), ([.01, .1], .4, 4)]
def describir(f, u, n): return f"fallas={f}, sube={u} y n={n}"
`,
      errores: [
        { id: "sin_ultimo", mensaje: "Las probabilidades dejan de sumar 1 con el tiempo. En el último nivel el desgaste ya no sube." },
        { id: "adelantado", mensaje: "La lista está corrida un turno. En el primer turno el desgaste todavía es 0. Primero se calcula la falla y después se actualizan las probabilidades." },
        { id: "seguro", mensaje: "Supone que el desgaste sube en todos los turnos." },
        { id: "promedio", mensaje: "Usa la falla del desgaste promedio. Se promedian las probabilidades de falla de todos los niveles." },
        { id: "solo_final", tema: "python", mensaje: "Devuelve solo el último turno. Se pide la lista completa." } ] },
    { id: "P5", titulo: "Mejor decisión con las mismas fallas", tipo: "codigo", funcion: "mejor", tema: "entrenarb",
      enunciado: "Es el paso central de DCL. <code>simular(estado, decision, escenario)</code> devuelve el costo de tomar esa decisión hoy y seguir con la política actual. Evalúe cada decisión con <b>todos</b> los escenarios de la lista y devuelva la de menor costo promedio. Si hay empate, la primera.",
      inicial: "def mejor(estado, decisiones, escenarios, simular):\n    return ...\n",
      prueba: `
def _m(s, A, E, f): return {a: sum(f(s, a, e) for e in E) / len(E) for a in A}
def correcta(s, A, E, f): c = _m(s, A, E, f); return min(A, key=lambda a: c[a])
def _uno(s, A, E, f): return min(A, key=lambda a: f(s, a, E[A.index(a) % len(E)]))
def _min(s, A, E, f): return min(A, key=lambda a: min(f(s, a, e) for e in E))
def _max(s, A, E, f): c = _m(s, A, E, f); return max(A, key=lambda a: c[a])
def _costo(s, A, E, f): return min(_m(s, A, E, f).values())
def _ind(s, A, E, f): return A.index(correcta(s, A, E, f))
errores = [("un_escenario", _uno), ("mas_favorable", _min), ("mayor", _max), ("costo", _costo), ("posicion", _ind)]
def _sim(s, a, e): return max(s + a - e, 0) + 9 * max(e - s - a, 0)
casos = [(3, [1, 3, 6, 7, 9], [9, 12, 10, 3, 14], _sim), (0, [2, 5, 8, 11], [3, 5, 10, 4, 6, 7], _sim), (5, [1, 3, 6], [6, 6, 9, 14], _sim)]
def describir(s, A, E, f): return f"estado={s}, decisiones={A}, escenarios={E} y promedios {[round(_m(s, A, E, f)[a], 2) for a in A]}"
`,
      errores: [
        { id: "un_escenario", mensaje: "Evalúa cada decisión con un escenario distinto. La diferencia entre decisiones se confunde con la diferencia entre escenarios." },
        { id: "mas_favorable", mensaje: "Toma el escenario más favorable de cada decisión. Se compara el promedio de todos." },
        { id: "mayor", mensaje: "Devuelve la decisión de mayor costo." },
        { id: "costo", mensaje: "Devuelve el costo. Se pide la decisión." },
        { id: "posicion", tema: "python", mensaje: "Devuelve la posición en la lista. Se pide la decisión." } ] },
    { id: "P6", titulo: "Estados en que la línea se queda parada", tipo: "codigo", funcion: "trampas", tema: "raros",
      enunciado: "<code>politica</code> es un diccionario con la decisión de cada estado (desgaste, lotes). Las decisiones son \"producir\", \"mantener\" y \"parar\". Si la línea para, el desgaste no cambia y los lotes bajan hasta cero. Devuelva la lista ordenada de los desgastes con que la línea puede quedar parada para siempre.",
      inicial: "def trampas(politica):\n    return ...\n",
      prueba: `
def correcta(p): return sorted(w for (w, i), a in p.items() if i == 0 and a == "parar")
errores = [
  ("cualquier_lote", lambda p: sorted({w for (w, i), a in p.items() if a == "parar"})),
  ("no_mantiene", lambda p: sorted(w for (w, i), a in p.items() if i == 0 and a != "mantener")),
  ("estados", lambda p: sorted((w, i) for (w, i), a in p.items() if i == 0 and a == "parar")),
  ("todos_parar", lambda p: sorted(w for w in {w for w, _ in p} if all(a == "parar" for (v, i), a in p.items() if v == w))),
]
def _p(filas): return {(w, i): dict(P="producir", M="mantener", N="parar")[c] for w, f in enumerate(filas) for i, c in enumerate(f)}
casos = [(_p(["PPN", "PMM", "MMN", "NMN"]),), (_p(["PNN", "PMN", "MMM"]),), (_p(["PPN", "NMM", "PMM", "NNN"]),)]
def describir(p): return "politica=" + str({k: v for k, v in p.items()})
`,
      errores: [
        { id: "cualquier_lote", mensaje: "Con lotes en el almacén, parar es temporal. Los lotes se despachan y el estado cambia. Solo importa lo que se decide con el almacén vacío." },
        { id: "no_mantiene", mensaje: "Incluye los estados en que se produce. Al producir, el estado cambia." },
        { id: "estados", tema: "python", mensaje: "Devuelve los estados completos. Se piden solo los desgastes." },
        { id: "todos_parar", mensaje: "Exige que se pare con cualquier número de lotes. Basta con que se pare con el almacén vacío, porque los lotes terminan por acabarse." } ] },
  ];

  const api = { id: "s10", titulo: "Semana 10 · Reposición con entrega demorada y mantenimiento de máquinas", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se formulan una bodega con entrega demorada y una línea que se desgasta, y se calcula el costo de cada decisión. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las reglas de los dos problemas, el paso central de DCL y la revisión de una política se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s10 = api;
})(typeof window !== "undefined" ? window : globalThis);
