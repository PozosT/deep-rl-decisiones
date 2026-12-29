// Ejercicios de la semana 6. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s06/capitulo.html", LEC = "../semanas/s06/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    unidad: ["Unidad de 20 camas", CAP + "#unidad-20"],
    dqn: ["DQN en la unidad de 20 camas", CAP + "#dqn"],
    sesgo: ["Sesgo del mínimo", CAP + "#sesgo"],
    doble: ["DQN doble", CAP + "#doble"],
    pasos: ["Objetivo de varios pasos", CAP + "#varios-pasos"],
    duelo: ["Red con valor y diferencias", CAP + "#duelo"],
    prioridad: ["Memoria con prioridades", CAP + "#prioridades"],
    ajustes: ["Ajustes que más importan", CAP + "#ajustes"],
    busqueda: ["Búsqueda de hiperparámetros", CAP + "#busqueda"],
    comparacion: ["Comparación de las variantes", CAP + "#comparacion"],
    limites: ["Cuándo usar métodos de valor", CAP + "#limites"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Mínimo de estimaciones sin sesgo", tipo: "opcion", tema: "lectura",
      enunciado: "Dos opciones cuestan 10. Cada estimación se equivoca en 2 hacia arriba o hacia abajo con la misma probabilidad. ¿Por qué la menor de las dos estimaciones vale 9 en promedio?",
      opciones: [
        { texto: "Porque cada estimación, por separado, tiende a ser menor que el costo.", error: "cada_una", mensaje: "Cada estimación vale 10 en promedio. El sesgo aparece al escoger la menor de las dos." },
        { texto: "Porque se escoge la que se equivocó hacia abajo cada vez que hay una, y eso ocurre en tres de cuatro casos.", ok: true },
        { texto: "Porque con solo dos opciones hay muy pocos datos.", error: "pocas", mensaje: "Con más opciones el sesgo es mayor, porque es más probable que alguna se haya equivocado hacia abajo." } ] },
    { id: "L2", titulo: "Apuestas en la ruleta", tipo: "opcion", tema: "lectura",
      enunciado: "Q-learning llegó a valorar cada apuesta de la ruleta en más de 20 dólares, cuando todas pierden en promedio. ¿Cómo un error pequeño por jugada produjo uno tan grande?",
      opciones: [
        { texto: "El valor de cada apuesta usa el mejor valor de la jugada siguiente, que ya está sobrestimado, y el error se acumula de una jugada a otra.", ok: true },
        { texto: "Hubo apuestas que ganaron muchas veces seguidas.", error: "suerte", mensaje: "Con cien mil jugadas la suerte de una apuesta se promedia. El error viene de escoger el mayor de muchos valores estimados y volver a usarlo." },
        { texto: "El programa no jugó suficientes veces.", error: "jugadas", mensaje: "Fueron cien mil jugadas. Con más el error disminuye muy despacio, porque el máximo se sigue calculando con las mismas estimaciones que se usan para escoger." } ] },
    { id: "L3", titulo: "Dos estimaciones independientes", tipo: "opcion", tema: "lectura",
      enunciado: "¿Por qué desaparece el sesgo si una estimación escoge la opción y otra, independiente, le asigna el costo?",
      opciones: [
        { texto: "Porque la segunda estimación es más precisa.", error: "precision", mensaje: "Las dos tienen el mismo error. Lo que cambia es que el error de la segunda no influyó en la elección." },
        { texto: "Porque se promedian las dos y el error se cancela.", error: "promedio", mensaje: "No se promedian. Al promediar y después escoger el menor promedio, el sesgo baja pero no desaparece." },
        { texto: "Porque la opción no se escogió por el error de la segunda, que en promedio es cero.", ok: true } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d || 4)) / 10 ** (d || 4), con = x => String(x).replace("-", "−").replace(".", ","), miles = x => String(x).replace(/\B(?=(\d{3})+$)/g, ".");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const suma = v => v.reduce((a, b) => a + b, 0), menor = v => v.indexOf(Math.min(...v));

  const categorias = { doble: "DQN doble", pasos: "Varios pasos", duelo: "Valor y diferencias", prioridad: "Memoria con prioridades" };
  const pistas = {
    doble: "piense si el problema es que se escoge y se valora con la misma estimación.",
    pasos: "piense si el problema es que los costos observados tardan en llegar a los estados anteriores.",
    duelo: "piense si en ese estado casi no importa qué se decide.",
    prioridad: "piense si el problema es que las transiciones que más enseñan se usan muy poco.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Variante para cada problema", tipo: "clasificar", tema: "comparacion", categorias, pistas,
      enunciado: "Una red DQN decide a qué puerta se asigna cada avión que llega a un aeropuerto. Diga qué variante responde a cada observación.",
      elementos: [
        { texto: "La red predice un costo de 40 por hora, y al simular la política cuesta 65", es: "doble" },
        { texto: "En la madrugada hay puertas libres de sobra y cualquier asignación cuesta casi lo mismo", es: "duelo" },
        { texto: "Una mala asignación se nota tres vuelos después, y la red tarda mucho en relacionarlas", es: "pasos" },
        { texto: "Los cierres de pista son uno de cada mil datos, y la red los usa casi nunca", es: "prioridad" },
        { texto: "Con 30 puertas, siempre hay alguna cuyo costo está subestimado", es: "doble" },
        { texto: "Se corrige la estimación de una puerta, y se quiere que mejore también la de las demás en el mismo estado", es: "duelo" } ] },
    { id: "M2", titulo: "Problema adecuado para DQN", tipo: "opcion", tema: "limites",
      enunciado: "¿En cuál de estos problemas conviene empezar con DQN?",
      opciones: [
        { texto: "Fijar la potencia de una turbina, entre 0 y 80 megavatios, cada diez minutos.", error: "continua", mensaje: "La decisión es continua. DQN necesita comparar las decisiones una por una. Se puede dividir el intervalo en unos pocos niveles, pero hay métodos que manejan la decisión continua directamente, y se ven en la semana 7." },
        { texto: "Repartir 12 técnicos entre 40 solicitudes cada mañana.", error: "combinatoria", mensaje: "El número de asignaciones posibles es enorme, y la red necesitaría una salida por cada una." },
        { texto: "Decidir cada hora si un horno sigue encendido, baja la temperatura o se apaga, con un simulador del horno.", ok: true },
        { texto: "Escoger entre dos proveedores una sola vez, con el costo de cada uno conocido.", error: "una_vez", mensaje: "No hay una sucesión de decisiones ni azar que aprender. Se comparan los dos costos." } ] },
    { id: "M3", titulo: "Menor de varias estimaciones", tipo: "numero", tema: "sesgo", tolerancia: 0.006,
      datos: g => ({ c: g.entero(20, 60), e: g.uno([4, 8, 12, 16]) }),
      enunciado: d => `Varias opciones cuestan lo mismo, ${d.c}. La estimación de cada una es ${d.c - d.e} o ${d.c + d.e}, con probabilidad de 0,5, y las estimaciones son independientes. ¿Cuánto vale en promedio la menor estimación con dos opciones? ¿Y con tres?`,
      casillas: ["Con dos opciones", "Con tres opciones"],
      solucion: d => [d.c - d.e / 2, d.c - 3 * d.e / 4],
      errores: [
        { id: "sin_sesgo", valor: d => [d.c, d.c], mensaje: "Ese es el promedio de cada estimación. La menor de las dos vale menos en promedio, porque se escoge la que se equivocó hacia abajo." },
        { id: "siempre_bajo", valor: d => [d.c - d.e, d.c - d.e], mensaje: "Supone que siempre hay una estimación baja. Con dos opciones, en uno de cada cuatro casos las dos se equivocan hacia arriba." },
        { id: "igual", valor: d => [d.c - d.e / 2, d.c - d.e / 2], mensaje: "La primera es correcta. Con tres opciones la probabilidad de que todas se equivoquen hacia arriba baja a 1/8, y el sesgo aumenta." },
        { id: "mayor", valor: d => [d.c + d.e / 2, d.c + 3 * d.e / 4], mensaje: "Calculó el promedio de la mayor. Al minimizar costos se escoge la menor." } ],
      general: "La menor es el valor alto solo cuando todas se equivocan hacia arriba, con probabilidad 1/4 con dos opciones y 1/8 con tres." },
    { id: "M4", titulo: "Objetivo de DQN doble", tipo: "numero", tema: "doble", tolerancia: 0.006,
      datos: g => { for (;;) { const e = () => Array.from({ length: 4 }, () => g.entero(20, 70)), x = { r: e(), o: e(), c: g.entero(1, 15), n: g.entero(2, 3) }; const F = v => v.slice(0, x.n), y = v => redondo(x.c + .9 * v), T = [y(F(x.o)[menor(F(x.r))]), y(Math.min(...F(x.o))), y(Math.min(...F(x.r))), y(F(x.r)[menor(F(x.o))]), y(x.o[menor(x.r)])]; if (new Set(T).size === 5 && new Set(x.r).size === 4 && new Set(x.o).size === 4) return x; } },
      enunciado: d => `En el estado de mañana solo se pueden tomar las primeras ${d.n} decisiones. El costo de hoy fue ${d.c} y el descuento es 0,9.${tabla(["Decisión", "1", "2", "3", "4"], [["Red que se entrena", ...d.r], ["Red objetivo", ...d.o]])}Calcule el objetivo de DQN y el de DQN doble.`,
      casillas: ["DQN", "DQN doble"],
      solucion: d => { const r = d.r.slice(0, d.n), o = d.o.slice(0, d.n); return [redondo(d.c + .9 * Math.min(...o)), redondo(d.c + .9 * o[menor(r)])]; },
      errores: [
        { id: "al_reves", valor: d => { const r = d.r.slice(0, d.n), o = d.o.slice(0, d.n); return [redondo(d.c + .9 * Math.min(...o)), redondo(d.c + .9 * r[menor(o)])]; }, mensaje: "El primero es correcto. En el segundo intercambió las redes. La que se entrena escoge la decisión y la red objetivo le asigna el valor." },
        { id: "actual", valor: d => { const r = d.r.slice(0, d.n), o = d.o.slice(0, d.n); return [redondo(d.c + .9 * Math.min(...o)), redondo(d.c + .9 * Math.min(...r))]; }, mensaje: "El primero es correcto. En el segundo escogió y valoró con la red que se entrena. El valor lo da la red objetivo." },
        { id: "no_factible", tema: "dqn", valor: d => [redondo(d.c + .9 * Math.min(...d.o)), redondo(d.c + .9 * d.o[menor(d.r)])], mensaje: "Buscó el mínimo entre las cuatro decisiones. Mañana no se pueden tomar todas." },
        { id: "intercambiados", valor: d => { const r = d.r.slice(0, d.n), o = d.o.slice(0, d.n); return [redondo(d.c + .9 * o[menor(r)]), redondo(d.c + .9 * Math.min(...o))]; }, mensaje: "Los dos valores son correctos y están en las casillas contrarias." } ],
      general: "DQN usa la menor salida de la red objetivo. DQN doble busca con la red que se entrena cuál es la mejor decisión y toma de la red objetivo el valor de esa decisión." },
    { id: "M5", titulo: "Objetivo de tres pasos", tipo: "numero", tema: "pasos", tolerancia: 0.006,
      datos: g => { for (;;) { const x = { c: [g.entero(2, 20), g.entero(2, 20), g.entero(2, 20)], q: [g.entero(30, 60), g.entero(30, 60)] }; if (x.q[0] !== x.q[1] && new Set(x.c).size === 3) return x; } },
      enunciado: d => `Con descuento 0,5 se observan los costos ${d.c.join(", ")} en tres días seguidos. En el estado al que se llega, la red objetivo da ${d.q[0]} y ${d.q[1]} para las dos decisiones. Calcule el objetivo de un paso si el valor del estado de mañana fuera ese mismo mínimo, y el objetivo de tres pasos.`,
      casillas: ["Un paso", "Tres pasos"],
      solucion: d => { const m = Math.min(...d.q), [a, b, c] = d.c; return [a + .5 * m, a + .5 * b + .25 * c + .125 * m]; },
      errores: [
        { id: "descuento_final", valor: d => { const m = Math.min(...d.q), [a, b, c] = d.c; return [a + .5 * m, a + .5 * b + .25 * c + .5 * m]; }, mensaje: "El primero es correcto. En el de tres pasos el valor final está a tres días, y se multiplica por 0,5³." },
        { id: "sin_descuento", valor: d => { const m = Math.min(...d.q); return [d.c[0] + .5 * m, suma(d.c) + .125 * m]; }, mensaje: "El primero es correcto. En el de tres pasos los costos del segundo y del tercer día también se descuentan." },
        { id: "desfasado", valor: d => { const m = Math.min(...d.q), [a, b, c] = d.c; return [a + .5 * m, .5 * a + .25 * b + .125 * c + .125 * m]; }, mensaje: "El primero es correcto. El costo de hoy no se descuenta. El segundo se multiplica por 0,5 y el tercero por 0,25." },
        { id: "exponente", valor: d => { const m = Math.min(...d.q), [a, b, c] = d.c; return [a + .5 * m, a + .5 * b + .25 * c + .25 * m]; }, mensaje: "El primero es correcto. El valor final está después del tercer costo, así que lleva un descuento más que él, 0,5³." } ],
      general: "Son c₁ + 0,5c₂ + 0,25c₃ más 0,125 por la menor de las dos salidas." },
    { id: "M6", titulo: "Salidas de una red con valor y diferencias", tipo: "numero", tema: "duelo", tolerancia: 0.006,
      datos: g => { for (;;) { const d = Array.from({ length: 3 }, () => g.entero(-9, 12)), s = suma(d); if (s % 3 === 0 && s !== 0 && new Set(d).size === 3 && Math.abs(Math.min(...d) - s / 3) > 0) return { v: g.entero(40, 80), d }; } },
      enunciado: d => `Una red con valor y diferencias da v = ${d.v} y las diferencias ${d.d.map(con).join(", ")} para tres decisiones. Calcule q para la primera decisión y para la mejor.`,
      casillas: ["Primera", "Mejor"],
      solucion: d => { const m = suma(d.d) / 3; return [d.v + d.d[0] - m, d.v + Math.min(...d.d) - m]; },
      errores: [
        { id: "sin_centrar", valor: d => [d.v + d.d[0], d.v + Math.min(...d.d)], mensaje: "Falta restar el promedio de las diferencias. Sin esa resta la red podría sumar una constante a v y restarla de todas las diferencias, y v no significaría nada." },
        { id: "maximo", valor: d => { const m = suma(d.d) / 3; return [d.v + d.d[0] - m, d.v + Math.max(...d.d) - m]; }, mensaje: "La primera es correcta. Se minimizan costos, así que la mejor decisión tiene la menor diferencia." },
        { id: "signo", valor: d => { const m = suma(d.d) / 3; return [d.v - d.d[0] + m, d.v - Math.min(...d.d) + m]; }, mensaje: "Restó las diferencias. q es v más la diferencia menos el promedio." } ],
      general: "q(a) = v + d(a) − promedio de las diferencias. La mejor es la de menor q." },
    { id: "M7", titulo: "Acumulación del sesgo", tipo: "numero", tema: "sesgo", tolerancia: 0.051,
      datos: g => ({ b: g.uno([.5, 1, 1.5, 2]), g: g.uno([.8, .9, .95]) }),
      enunciado: d => `En cada objetivo, el mínimo de mañana queda ${con(d.b)} por debajo de su valor. El descuento es ${con(d.g)}. Si B es lo que el valor de un estado queda por debajo del correcto, en el largo plazo se cumple B = ${con(d.g)}·(B + ${con(d.b)}). Calcule B, y cuánto equivale por día al multiplicarlo por 1 − ${con(d.g)}.`,
      casillas: ["B", "Por día"],
      solucion: d => [redondo(d.g * d.b / (1 - d.g)), redondo(d.g * d.b)],
      errores: [
        { id: "un_paso", valor: d => [redondo(d.g * d.b), redondo(d.g * d.b * (1 - d.g))], mensaje: "Contó el sesgo de un solo paso. El valor de mañana también está sesgado, y por eso B aparece en los dos lados de la ecuación." },
        { id: "sin_gamma", valor: d => [redondo(d.b / (1 - d.g)), d.b], mensaje: "Falta el descuento en el numerador. El sesgo entra en el valor de mañana, que se multiplica por el descuento." },
        { id: "signo", valor: d => [redondo(d.g * d.b / (1 + d.g)), redondo(d.g * d.b * (1 - d.g) / (1 + d.g))], mensaje: "Al despejar, el término con B pasa al otro lado restando. Queda B(1 − γ)." } ],
      general: "De B(1 − γ) = γb se obtiene B = γb/(1 − γ), y por día γb." },
    { id: "M8", titulo: "Costo que predice la red y costo simulado", tipo: "opcion", tema: "sesgo",
      enunciado: `Una red DQN controla los pedidos de una farmacia con 40 cantidades posibles. Las dos últimas columnas están en costo por día.${tabla(["Días", "Pérdida", "Predicho", "Simulado"], [["10.000", "1,9", "22", "31"], ["20.000", "1,2", "20", "29"], ["40.000", "0,9", "19", "30"]])}La regla actual cuesta 28. ¿Qué se concluye?`,
      opciones: [
        { texto: "La red mejora la regla, porque predice 19.", error: "predicho", mensaje: "Lo que predice la red no es el costo de su política. Al simularla cuesta 30, más que la regla." },
        { texto: "La red subestima los costos, y conviene probar DQN doble y volver a simular.", ok: true },
        { texto: "Falta entrenar más, porque la pérdida sigue bajando.", error: "entrenar", tema: "dqn", mensaje: "La pérdida baja y el costo simulado no mejora. La distancia entre lo predicho y lo simulado tampoco se cierra." },
        { texto: "El simulador está mal, porque no coincide con la red.", error: "simulador", mensaje: "El costo simulado es el promedio de lo que ocurre al usar la política. Con 40 cantidades y estimaciones con error, un mínimo por debajo del costo es lo esperado." } ] },
    { id: "M9", titulo: "Comparación de tres variantes", tipo: "opcion", tema: "comparacion",
      enunciado: `Se entrenaron tres variantes con 12 semillas cada una. Los intervalos son de la media intercuartílica del costo por día.${tabla(["Variante", "Costo", "Intervalo del 95 %"], [["DQN", "5,6", "5,4 a 5,8"], ["DQN doble", "5,3", "5,1 a 5,4"], ["Doble y varios pasos", "5,2", "5,0 a 5,5"]])}La regla actual cuesta 5,0. ¿Qué se puede afirmar?`,
      opciones: [
        { texto: "La variante con varios pasos es la mejor y se debe usar.", error: "mejor", mensaje: "Su intervalo se cruza casi por completo con el de DQN doble. Con estas semillas no se distinguen. Y ninguna mejora la regla." },
        { texto: "DQN doble mejora a DQN, y todavía no hay evidencia para reemplazar la regla.", ok: true },
        { texto: "Las tres son iguales, porque los costos se parecen.", error: "iguales", mensaje: "Los intervalos de DQN y de DQN doble casi no se tocan. Hay evidencia de una diferencia entre esas dos." },
        { texto: "Aprendizaje por refuerzo no sirve para este problema.", error: "descartar", tema: "ajustes", mensaje: "Se probaron tres variantes con unos ajustes. Se puede decir que estas no mejoran la regla. Cambiar las entradas de la red o la forma de la decisión puede importar más que la variante." } ] },
    { id: "M10", titulo: "Presupuesto de una reducción sucesiva", tipo: "numero", tema: "busqueda", tolerancia: 0.05,
      datos: g => ({ n: g.uno([16, 24, 32, 40]), d: g.uno([2000, 3000, 5000]), s: g.uno([2, 3, 4]) }),
      enunciado: d => `Se prueban ${d.n} combinaciones de hiperparámetros con ${d.s} semillas. Todas se entrenan ${miles(d.d)} días. Se conserva la mejor mitad, que sigue hasta completar ${miles(2 * d.d)} días. De esas se conserva la mejor mitad, que sigue hasta completar ${miles(4 * d.d)}. ¿Cuántos miles de días se simulan en total? ¿Cuántos se habrían simulado si todas las combinaciones se entrenaran ${miles(4 * d.d)} días?`,
      casillas: ["Reducción sucesiva, en miles de días", "Todas completas, en miles de días"],
      solucion: d => [2 * d.n * d.d / 1000 * d.s, 4 * d.n * d.d / 1000 * d.s],
      errores: [
        { id: "sin_semillas", valor: d => [2 * d.n * d.d / 1000, 4 * d.n * d.d / 1000], mensaje: "Falta multiplicar por el número de semillas. Cada combinación se entrena con todas." },
        { id: "desde_cero", valor: d => [3 * d.n * d.d / 1000 * d.s, 4 * d.n * d.d / 1000 * d.s], mensaje: "Contó de nuevo los días ya simulados. Las combinaciones que siguen continúan desde donde iban, así que la segunda etapa agrega solo los días que faltan." },
        { id: "sin_descartar", valor: d => [4 * d.n * d.d / 1000 * d.s, 4 * d.n * d.d / 1000 * d.s], mensaje: "La reducción sucesiva descarta la mitad de las combinaciones en cada etapa, y esas no se siguen entrenando." },
        { id: "intercambiados", valor: d => [4 * d.n * d.d / 1000 * d.s, 2 * d.n * d.d / 1000 * d.s], mensaje: "Los dos valores son correctos y están en las casillas contrarias." } ],
      general: "La primera etapa simula n·d días por semilla. La segunda agrega d días a n/2 combinaciones, y la tercera agrega 2d a n/4. La suma es 2·n·d por semilla." },
    { id: "M11", titulo: "Resultado de una búsqueda", tipo: "opcion", tema: "busqueda",
      enunciado: "Una empresa de buses busca los hiperparámetros de una red que decide cuándo sale cada bus. Probó 50 combinaciones con dos semillas cada una. La mejor cuesta 91 por hora, el promedio de todas es 104 y la regla actual cuesta 95. ¿Qué se debe hacer antes de recomendarla?",
      opciones: [
        { texto: "Informar que la red mejora la regla en 4, porque la búsqueda ya comparó 50 combinaciones.", error: "informar", mensaje: "El 91 es el menor de 50 resultados con azar. Al escoger el menor también se escoge al que tuvo suerte con sus dos semillas, como en la maldición del ganador." },
        { texto: "Entrenar de nuevo la mejor combinación con semillas que no se usaron en la búsqueda, y comparar ese resultado con la regla.", ok: true },
        { texto: "Repetir la búsqueda con las mismas semillas para confirmar que vuelve a ganar.", error: "mismas", mensaje: "Con las mismas semillas se obtienen los mismos números. No dice nada sobre lo que pasará con otras." },
        { texto: "Informar 104, que es el promedio de todas las combinaciones.", error: "promedio", mensaje: "Ese promedio incluye combinaciones que nadie va a usar. Interesa el costo de la escogida, medido con semillas nuevas." } ] },
  ];

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Objetivo de DQN doble", tipo: "codigo", funcion: "objetivo_doble", tema: "doble",
      enunciado: "Escriba la función que calcula el objetivo de DQN doble. <code>q_red</code> y <code>q_fija</code> son las salidas, en el estado de mañana, de la red que se entrena y de la red objetivo. Solo son factibles las primeras <code>cuantas</code> decisiones. Se minimizan costos.",
      inicial: "def objetivo_doble(costo, q_red, q_fija, cuantas, gamma):\n    mejor = ...\n    return ...\n",
      prueba: `
def _i(v): return v.index(min(v))
def correcta(c, r, f, n, g): return c + g * f[_i(r[:n])]
errores = [
  ("dqn", lambda c, r, f, n, g: c + g * min(f[:n])),
  ("solo_red", lambda c, r, f, n, g: c + g * min(r[:n])),
  ("al_reves", lambda c, r, f, n, g: c + g * r[_i(f[:n])]),
  ("sin_factibles", lambda c, r, f, n, g: c + g * f[_i(r)]),
  ("maximo", lambda c, r, f, n, g: c + g * f[r.index(max(r[:n]))]),
  ("sin_descuento", lambda c, r, f, n, g: c + f[_i(r[:n])]),
  ("indice", lambda c, r, f, n, g: c + g * _i(r[:n])),
]
casos = [(3, [50, 42, 47, 12], [48, 49, 41, 30], 3, 0.95), (0, [30.5, 28, 35], [33, 36, 31], 3, 0.9), (12, [61, 70, 65, 80, 20], [66, 58, 71, 77, 90], 4, 0.5)]
def describir(c, r, f, n, g): return f"costo={c}, q_red={r}, q_fija={f}, cuantas={n} y gamma={g}"
`,
      errores: [
        { id: "dqn", mensaje: "Es el objetivo de DQN. Escoge y valora con la red objetivo. En DQN doble la decisión la escoge la red que se entrena." },
        { id: "solo_red", mensaje: "Escoge y valora con la red que se entrena. El valor lo da la red objetivo." },
        { id: "al_reves", mensaje: "Las redes están intercambiadas. La que se entrena escoge y la red objetivo valora." },
        { id: "sin_factibles", tema: "dqn", mensaje: "Escoge entre todas las decisiones. Mañana solo se pueden tomar las primeras." },
        { id: "maximo", mensaje: "Escoge la decisión más costosa. Se minimizan costos." },
        { id: "sin_descuento", mensaje: "Falta multiplicar por gamma el valor de mañana." },
        { id: "indice", tema: "python", mensaje: "Usa la posición de la mejor decisión en lugar de su valor." } ] },
    { id: "P2", titulo: "Objetivo de varios pasos", tipo: "codigo", funcion: "objetivo_n", tema: "pasos",
      enunciado: "<code>costos</code> es la lista de los costos observados en n días seguidos, y <code>q_final</code> es el menor valor q del estado al que se llega. Devuelva el objetivo de n pasos.",
      inicial: "def objetivo_n(costos, q_final, gamma):\n    return ...\n",
      prueba: `
def _s(c, g, d=0): return sum(g**(k + d) * x for k, x in enumerate(c))
def correcta(c, q, g): return _s(c, g) + g**len(c) * q
errores = [
  ("sin_descuento", lambda c, q, g: sum(c) + g**len(c) * q),
  ("un_descuento", lambda c, q, g: _s(c, g) + g * q),
  ("desfasado", lambda c, q, g: _s(c, g, 1) + g**len(c) * q),
  ("exponente", lambda c, q, g: _s(c, g) + g**(len(c) - 1) * q),
  ("solo_primero", lambda c, q, g: c[0] + g * q),
  ("sin_final", lambda c, q, g: _s(c, g)),
  ("al_reves", lambda c, q, g: _s(c[::-1], g) + g**len(c) * q),
]
casos = [([4, 0, 12], 80, 0.5), ([1, 2, 3, 10], 50, 0.9), ([7, 3], 20.0, 0.8), ([5, 1, 9], 33, 0.95)]
def describir(c, q, g): return f"costos={c}, q_final={q} y gamma={g}"
`,
      errores: [
        { id: "sin_descuento", mensaje: "Suma los costos sin descontarlos. El de k días después se multiplica por gamma elevado a k." },
        { id: "un_descuento", mensaje: "Descuenta el valor final una sola vez. Está a n días, y se multiplica por gamma elevado a n." },
        { id: "desfasado", mensaje: "Descuenta también el costo de hoy. El primer costo se multiplica por gamma elevado a 0." },
        { id: "exponente", mensaje: "El valor final lleva un descuento de menos. Viene después del último costo." },
        { id: "solo_primero", mensaje: "Usa solo el primer costo. Es el objetivo de un paso." },
        { id: "sin_final", mensaje: "Falta el valor del estado al que se llega." },
        { id: "al_reves", tema: "python", mensaje: "Descuenta los costos en orden contrario. El primero de la lista es el de hoy." } ] },
    { id: "P3", titulo: "Valor y diferencias", tipo: "codigo", funcion: "combinar", tema: "duelo",
      enunciado: "Una red con valor y diferencias entrega <code>v</code> y la lista <code>dif</code>. Devuelva la lista de valores q, restando el promedio de las diferencias.",
      inicial: "def combinar(v, dif):\n    return ...\n",
      prueba: `
def correcta(v, d): m = sum(d) / len(d); return [v + x - m for x in d]
errores = [
  ("sin_centrar", lambda v, d: [v + x for x in d]),
  ("resta_minimo", lambda v, d: [v + x - min(d) for x in d]),
  ("suma", lambda v, d: [v + x - sum(d) for x in d]),
  ("signo", lambda v, d: [v - x + sum(d) / len(d) for x in d]),
  ("sin_v", lambda v, d: [x - sum(d) / len(d) for x in d]),
  ("uno", lambda v, d: min(correcta(v, d))),
]
casos = [(50, [3, -1, 4]), (12.5, [0.5, 2.0, -4.0, 6.0]), (0, [7, 1])]
def describir(v, d): return f"v={v} y dif={d}"
`,
      errores: [
        { id: "sin_centrar", mensaje: "Falta restar el promedio de las diferencias. Sin esa resta v no queda determinado." },
        { id: "resta_minimo", mensaje: "Resta el mínimo. Es otra forma válida de fijar v, propuesta en el mismo artículo, pero aquí se pide el promedio." },
        { id: "suma", mensaje: "Resta la suma de las diferencias. Falta dividir entre el número de decisiones." },
        { id: "signo", mensaje: "Resta las diferencias en lugar de sumarlas." },
        { id: "sin_v", mensaje: "Falta sumar v." },
        { id: "uno", mensaje: "Devuelve solo el menor. Se pide un valor por cada decisión." } ] },
    { id: "P4", titulo: "Sesgo de una red", tipo: "codigo", funcion: "sesgo", tema: "sesgo",
      enunciado: "<code>q</code> es una lista de listas, con las salidas de la red en varios estados. <code>costos</code> tiene, para cada estado, el costo futuro medio que se obtuvo al simular la política de la red desde ahí. Devuelva el promedio de lo predicho menos lo simulado, donde lo predicho en cada estado es la menor salida.",
      inicial: "def sesgo(q, costos):\n    return ...\n",
      prueba: `
def correcta(q, c): return sum(min(f) - x for f, x in zip(q, c)) / len(c)
errores = [
  ("signo", lambda q, c: -correcta(q, c)),
  ("absoluto", lambda q, c: sum(abs(min(f) - x) for f, x in zip(q, c)) / len(c)),
  ("media_q", lambda q, c: sum(sum(f) / len(f) - x for f, x in zip(q, c)) / len(c)),
  ("maximo", lambda q, c: sum(max(f) - x for f, x in zip(q, c)) / len(c)),
  ("suma", lambda q, c: sum(min(f) - x for f, x in zip(q, c))),
  ("minimo_total", lambda q, c: min(min(f) for f in q) - sum(c) / len(c)),
]
casos = [([[50, 42, 47], [60, 65, 61], [30, 33, 41]], [48, 58, 39]), ([[10.0, 12.0], [20.0, 14.0]], [15.0, 11.0]), ([[5, 9, 7], [8, 6, 12], [11, 14, 10], [3, 2, 8]], [6, 7, 9, 6])]
def describir(q, c): return f"q={q} y costos={c}"
`,
      errores: [
        { id: "signo", mensaje: "El signo está al contrario. Es lo predicho menos lo simulado, y sale negativo cuando la red subestima el costo." },
        { id: "absoluto", mensaje: "Promedia las distancias sin signo. Eso es un error medio. El sesgo necesita el signo para mostrar hacia dónde se equivoca la red." },
        { id: "media_q", mensaje: "Usa el promedio de las decisiones. La política toma la de menor salida." },
        { id: "maximo", mensaje: "Usa la mayor salida. La política toma la de menor costo." },
        { id: "suma", mensaje: "Devuelve la suma. Falta dividir entre el número de estados." },
        { id: "minimo_total", mensaje: "Usa la menor salida de todos los estados. Hay que comparar cada estado con su propio costo." } ] },
    { id: "P5", titulo: "Probabilidades según el error", tipo: "codigo", funcion: "prioridades", tema: "prioridad",
      enunciado: "En una memoria con prioridades, la probabilidad de escoger una transición es proporcional a (|error| + 0,01) elevado a <code>alfa</code>. Reciba la lista de errores, que pueden ser negativos, y devuelva la lista de probabilidades.",
      inicial: "def prioridades(errores, alfa):\n    p = ...\n    return ...\n",
      prueba: `
def _n(p): s = sum(p); return [x / s for x in p]
def correcta(e, a): return _n([(abs(x) + 0.01)**a for x in e])
errores = [
  ("sin_absoluto", lambda e, a: _n([max(x + 0.01, 0.0)**a if x + 0.01 > 0 else 0.0 for x in e])),
  ("sin_normalizar", lambda e, a: [(abs(x) + 0.01)**a for x in e]),
  ("sin_alfa", lambda e, a: _n([abs(x) + 0.01 for x in e])),
  ("sin_constante", lambda e, a: _n([abs(x)**a for x in e])),
  ("por_alfa", lambda e, a: _n([abs(x) * a + 0.01 for x in e])),
  ("uniforme", lambda e, a: [1 / len(e)] * len(e)),
  ("alfa_al_final", lambda e, a: [x**a for x in _n([abs(x) + 0.01 for x in e])]),
]
casos = [([2.0, -1.0, 0.0, 0.5], 0.6), ([-4.0, 4.0, 1.0], 0.5), ([0.0, 3.0], 0.7)]
def describir(e, a): return f"errores={e} y alfa={a}"
`,
      errores: [
        { id: "sin_absoluto", mensaje: "Las transiciones con error negativo quedan sin probabilidad. También enseñan, y se usa el valor absoluto." },
        { id: "sin_normalizar", mensaje: "Los números no suman 1. Falta dividir entre la suma." },
        { id: "sin_alfa", mensaje: "Falta elevar a alfa. Con alfa entre 0 y 1 las prioridades son menos extremas." },
        { id: "sin_constante", mensaje: "Falta sumar 0,01. Una transición con error cero no se volvería a escoger nunca, aunque la red cambie." },
        { id: "por_alfa", mensaje: "Multiplica por alfa. Alfa es el exponente." },
        { id: "uniforme", mensaje: "Da la misma probabilidad a todas. Es la memoria de la semana 4." },
        { id: "alfa_al_final", mensaje: "Eleva a alfa después de dividir, y las probabilidades ya no suman 1." } ] },
    { id: "P6", titulo: "Exploración que disminuye", tipo: "codigo", funcion: "exploracion", tema: "ajustes",
      enunciado: "La exploración empieza en <code>inicio</code>, baja en línea recta hasta <code>fin</code> en el día <code>duracion</code> y después se queda en <code>fin</code>. Devuelva la exploración del día <code>dia</code>, contado desde 0.",
      inicial: "def exploracion(dia, inicio, fin, duracion):\n    return ...\n",
      prueba: `
def _r(d, a, b, n): return a + (b - a) * d / n
def correcta(d, a, b, n): return b if d >= n else _r(d, a, b, n)
errores = [
  ("no_se_detiene", lambda d, a, b, n: _r(d, a, b, n)),
  ("constante", lambda d, a, b, n: a if d < n else b),
  ("sube", lambda d, a, b, n: a if d >= n else b + (a - b) * d / n),
  ("a_cero", lambda d, a, b, n: b if d >= n else a * (1 - d / n)),
  ("multiplica", lambda d, a, b, n: b if d >= n else max(b, a * b**(d / n))),
  ("solo_fin", lambda d, a, b, n: b),
]
casos = [(0, 1.0, 0.1, 1000), (500, 1.0, 0.1, 1000), (1000, 1.0, 0.1, 1000), (3000, 1.0, 0.1, 1000), (200, 0.5, 0.05, 800), (90, 0.8, 0.2, 100)]
def describir(d, a, b, n): return f"dia={d}, inicio={a}, fin={b} y duracion={n}"
`,
      errores: [
        { id: "no_se_detiene", mensaje: "Después de la duración sigue bajando, y llega a valores negativos. Se debe quedar en el valor final." },
        { id: "constante", mensaje: "Cambia de golpe. Debe bajar en línea recta." },
        { id: "sube", mensaje: "La exploración aumenta con los días. Se explora más al comienzo, cuando la red no sabe nada." },
        { id: "a_cero", mensaje: "Baja en línea recta hacia cero y salta al final. La recta debe terminar en el valor final." },
        { id: "multiplica", mensaje: "Baja con una curva exponencial. Se pide una línea recta." },
        { id: "solo_fin", mensaje: "Usa siempre el valor final. Falta el tramo en que disminuye." } ] },
    { id: "P7", titulo: "Tasa en escala logarítmica", tipo: "codigo", funcion: "sacar_tasa", tema: "busqueda",
      enunciado: "Convierta <code>u</code>, un número al azar entre 0 y 1, en una tasa de aprendizaje entre <code>a</code> y <code>b</code>, de modo que el logaritmo de la tasa quede repartido por igual. Con a = 0,0001 y b = 0,01, u = 0,5 debe dar 0,001.",
      inicial: "from math import exp, log\n\ndef sacar_tasa(u, a, b):\n    return ...\n",
      prueba: `
from math import exp as _e, log as _l
def correcta(u, a, b): return _e(_l(a) + u * (_l(b) - _l(a)))
errores = [
  ("uniforme", lambda u, a, b: a + u * (b - a)),
  ("sin_exp", lambda u, a, b: _l(a) + u * (_l(b) - _l(a))),
  ("al_reves", lambda u, a, b: _e(_l(b) + u * (_l(a) - _l(b)))),
  ("desde_uno", lambda u, a, b: _e(u * (_l(b) - _l(a)))),
]
casos = [(0.3, 0.0001, 0.01), (0.5, 0.0001, 0.01), (0.0, 0.001, 0.1), (0.9, 0.00001, 0.1), (0.25, 0.01, 1.0)]
def describir(u, a, b): return f"u={u}, a={a} y b={b}"
`,
      errores: [
        { id: "uniforme", mensaje: "Reparte por igual la tasa y no su logaritmo. Entre 0,0001 y 0,01, nueve de cada diez tasas quedarían por encima de 0,001." },
        { id: "sin_exp", mensaje: "Devuelve el logaritmo de la tasa. Falta aplicar la exponencial." },
        { id: "al_reves", mensaje: "Con u = 0 debe dar a, y con u = 1 debe dar b. Está al contrario." },
        { id: "desde_uno", mensaje: "Falta sumar el logaritmo de a. Así las tasas empiezan en 1." } ] },
    { id: "P8", titulo: "Reducción sucesiva", tipo: "codigo", funcion: "reducir", tema: "busqueda",
      enunciado: "<code>costo(c, dias)</code> da el costo simulado de la combinación <code>c</code> después de entrenarla <code>dias</code> días. Empiece con las combinaciones 0, 1, …, n − 1 y con <code>dias</code> días. En cada etapa ordene las que quedan por su costo, conserve la mejor mitad (división entera entre 2) y duplique los días. Termine cuando quede una y devuélvala. El número n es una potencia de 2.",
      inicial: "def reducir(costo, n, dias):\n    quedan = list(range(n))\n    while len(quedan) > 1:\n        # Ordene por costo, conserve la mitad y duplique los días\n        break\n    return quedan[0]\n",
      prueba: `
def _re(f, n, d, veces=2, peor=False):
    q = list(range(n))
    while len(q) > 1:
        q = sorted(q, key=lambda c: f(c, d), reverse=peor)[:len(q) // 2]; d *= veces
    return q[0]
def correcta(f, n, d): return _re(f, n, d)
errores = [
  ("sin_hacer", lambda f, n, d: 0),
  ("sin_duplicar", lambda f, n, d: _re(f, n, d, 1)),
  ("mayor", lambda f, n, d: _re(f, n, d, peor=True)),
  ("todas_al_final", lambda f, n, d: min(range(n), key=lambda c: f(c, d * n))),
]
class _Curvas:
    def __init__(self, inicio, final): self.a, self.b = inicio, final
    def __call__(self, c, dias): return round(self.b[c] + (self.a[c] - self.b[c]) * 1000 / dias, 3)
casos = [(_Curvas([9, 7, 8, 12, 6, 10, 11, 14], [5.2, 6.5, 5.6, 5.8, 6.4, 5.5, 5.4, 4.0]), 8, 1000),
         (_Curvas([7, 6, 9, 8], [5, 5.9, 3, 6]), 4, 1000),
         (_Curvas([8.0, 9.0, 7.0, 7.5, 12, 13, 6.5, 14], [6.2, 5.0, 5.1, 6.6, 5.5, 4.4, 6.1, 4.2]), 8, 1000)]
def describir(f, n, d): return f"n={n}, dias={d}, costos con {d} días {[f(c, d) for c in range(n)]} y costos con {4 * d} días {[f(c, 4 * d) for c in range(n)]}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "Devuelve siempre la combinación 0. Falta el ciclo que ordena y descarta." },
        { id: "sin_duplicar", mensaje: "Compara siempre con los primeros días, y gana la que aprendió más rápido. Las que quedan se deben entrenar el doble en cada etapa, porque una combinación que aprende despacio puede terminar mejor." },
        { id: "mayor", mensaje: "Conserva las de mayor costo. Se minimizan costos." },
        { id: "todas_al_final", mensaje: "Entrena todas las combinaciones con todos los días. Ese es el costo que la reducción sucesiva evita." } ] },
  ];

  const api = { id: "s06", titulo: "Semana 6 · Métodos basados en valor", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se decide cuándo usar DQN y con qué variante, se calculan a mano los objetivos y el sesgo, se interpretan comparaciones con varias semillas y se planea una búsqueda de hiperparámetros. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las partes de las variantes de DQN se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s06 = api;
})(typeof window !== "undefined" ? window : globalThis);
