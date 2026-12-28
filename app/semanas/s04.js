// Ejercicios de la semana 4. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s04/capitulo.html", LEC = "../semanas/s04/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    q: ["Función q con parámetros", CAP + "#q-aproximada"],
    actualizacion: ["Corrección de los parámetros", CAP + "#actualizacion"],
    parametro: ["Un parámetro en la unidad", CAP + "#un-parametro"],
    condiciones: ["Condiciones de la divergencia", CAP + "#condiciones"],
    red: ["Red entrenada con pocos pacientes", CAP + "#red-pocos"],
    qred: ["Q-learning con una red", CAP + "#q-learning-red"],
    memoria: ["Memoria de repetición", CAP + "#memoria"],
    objetivo: ["Red objetivo", CAP + "#red-objetivo"],
    entradas: ["Entradas de la red", CAP + "#entradas"],
    seleccion: ["Selección de la red que se usa", CAP + "#seleccion"],
    diagnostico: ["Diagnóstico de un entrenamiento", CAP + "#diagnostico"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Correcciones repetidas", tipo: "opcion", tema: "lectura",
      enunciado: "En la lectura, la transición de 2 a 4 pacientes se repite y el error crece. ¿Por qué?",
      opciones: [
        { texto: "Porque al subir θ el valor de mañana aumenta más que el de hoy.", ok: true },
        { texto: "Porque el paso de 0,01 es demasiado grande.", error: "paso", mensaje: "Con un paso menor el parámetro crece más despacio, pero sigue creciendo. La transición tiene más pacientes mañana que hoy, y θ multiplica a los dos." },
        { texto: "Porque la transición está mal registrada.", error: "dato", mensaje: "La transición es correcta. La unidad casi vacía se llena, y eso ocurre de verdad." } ] },
    { id: "L2", titulo: "Procedencia de los datos", tipo: "opcion", tema: "lectura",
      enunciado: "Con los días de operación el parámetro se estabiliza cerca de 4,1. ¿Qué tienen esos días que no tienen los datos de 6 pacientes o menos?",
      opciones: [
        { texto: "Costos más altos, que mantienen alto el parámetro.", error: "costos", mensaje: "Los costos influyen en el valor al que llega θ. Lo que evita que crezca sin límite son los días en que la unidad se desocupa." },
        { texto: "Días con muchos pacientes, en los que la unidad se desocupa y la corrección compensa la de los otros días.", ok: true },
        { texto: "Más transiciones en total.", error: "cantidad", mensaje: "Con más datos de 6 pacientes o menos θ crece más. Importa de qué estados vienen los datos." } ] },
    { id: "L3", titulo: "Error de entrenamiento pequeño", tipo: "opcion", tema: "lectura",
      enunciado: "La red entrenada con pocos pacientes tiene un error de entrenamiento muy pequeño y dice que el costo futuro es menor que 4, cuando es 59,6. ¿Cómo es posible?",
      opciones: [
        { texto: "La red está sobreajustada.", error: "sobreajuste", mensaje: "El sobreajuste aparece cuando la red reproduce el azar de las etiquetas. Aquí las etiquetas las calcula la misma red, y ninguna trae el costo de los días con la unidad llena." },
        { texto: "El error se mide contra las predicciones de la misma red, y con esos datos casi nunca aparece un costo.", ok: true },
        { texto: "El valor exacto está mal calculado.", error: "exacto", mensaje: "El valor exacto se calculó en la semana 1 con las probabilidades de la unidad." } ] },
  ];

  // ---------- Modelamiento ----------
  const f = (x, d) => x.toFixed(d === undefined ? 2 : d).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const redondo = (x, d) => Math.round(x * 10 ** (d || 4)) / 10 ** (d || 4);
  const con = x => String(x).replace("-", "−").replace(".", ",");

  const categorias = { funcion: "Función aproximada", propia: "Objetivo con la propia estimación", datos: "Datos de otra distribución" };
  const pistas = {
    funcion: "piense si corregir el valor de un estado cambia el de otros.",
    propia: "piense si la etiqueta se calcula con la misma función que se está ajustando.",
    datos: "piense si los estados aparecen con la frecuencia que tendrían al usar la política que se evalúa.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Condiciones de la divergencia", tipo: "clasificar", tema: "condiciones", categorias, pistas,
      enunciado: "Un hospital aprende el costo futuro de sus unidades con una red. Diga a cuál de las tres condiciones corresponde cada hecho.",
      elementos: [
        { texto: "Cuatro unidades comparten una red de 1.377 parámetros", es: "funcion" },
        { texto: "El costo desde mañana se reemplaza por lo que predice la red", es: "propia" },
        { texto: "Los registros son de la regla que el hospital usaba el año pasado", es: "datos" },
        { texto: "Corregir el valor con 7 camas ocupadas cambia el valor con 8", es: "funcion" },
        { texto: "Cada corrida del simulador empieza con la unidad vacía y dura tres días", es: "datos" },
        { texto: "La etiqueta es el costo de hoy más 0,95 por el menor q de mañana", es: "propia" },
        { texto: "En la memoria hay transiciones de cuando se admitía al azar", es: "datos", pista: { propia: "la memoria guarda transiciones observadas. La etiqueta se calcula después, cuando la transición se usa." } } ] },
    { id: "M2", titulo: "Red para una flota de ambulancias", tipo: "opcion", tema: "q",
      enunciado: "Un centro regulador decide a cuál de 6 bases regresa cada ambulancia que termina un servicio. El estado tiene 8 números, que son las ambulancias disponibles en cada base, la hora y el día. ¿Qué red conviene para aproximar q(s, a)?",
      opciones: [
        { texto: "Ocho entradas y una salida, que es el número de la base.", error: "decision", mensaje: "Una red así daría una base, no el costo futuro de cada una. Q-learning compara los costos de las decisiones para escoger la menor y para calcular el objetivo." },
        { texto: "Ocho entradas y seis salidas, una por cada base.", ok: true },
        { texto: "Ocho entradas y una salida, que es el menor costo futuro.", error: "v", mensaje: "Esa red aproxima v. Para decidir con v hay que calcular el estado de mañana con cada base, y eso requiere las probabilidades." },
        { texto: "Seis redes, una por base, y en cada día se entrenan todas con el mismo costo.", error: "todas", mensaje: "El costo observado corresponde a la base que se escogió. Asignárselo a las otras cinco les enseña un valor que no se observó." } ] },
    { id: "M3", titulo: "Corrección de un parámetro", tipo: "numero", tema: "actualizacion", tolerancia: 0.006,
      datos: g => { for (;;) { const x = { x: g.entero(2, 9), x2: g.entero(1, 9), c: g.entero(1, 12), t: g.entero(2, 6), a: g.uno([0.01, 0.02]) }; x.e = redondo(x.c + .9 * x.t * x.x2 - x.t * x.x); if (x.x !== x.x2 && Math.abs(x.e) > 1 && Math.abs(x.e) !== 1) return x; } },
      enunciado: d => `Un puesto de peaje aproxima el costo futuro con v(x) = θx, donde x son los vehículos en cola. Con θ = ${d.t} se observa una cola de ${d.x}, un costo de ${d.c} y una cola de ${d.x2} en el período siguiente. El descuento es 0,9 y el paso es ${con(d.a)}. Calcule el error (objetivo menos predicción) y el nuevo θ. Use tres decimales si hacen falta.`,
      casillas: ["Error", "θ nuevo"],
      solucion: d => [d.e, redondo(d.t + d.a * d.e * d.x)],
      errores: [
        { id: "sin_entrada", valor: d => [d.e, redondo(d.t + d.a * d.e)], mensaje: "El error es correcto. Falta multiplicar por x, que es la derivada de la predicción respecto de θ." },
        { id: "sin_descuento", valor: d => { const e = d.c + d.t * d.x2 - d.t * d.x; return [e, redondo(d.t + d.a * e * d.x)]; }, mensaje: "Falta el descuento de 0,9 en el valor del período siguiente." },
        { id: "signo", valor: d => [-d.e, redondo(d.t - d.a * d.e * d.x)], mensaje: "Calculó predicción menos objetivo y el parámetro se movió en sentido contrario. Si el objetivo es mayor que la predicción, θ aumenta." },
        { id: "sin_costo", valor: d => { const e = redondo(.9 * d.t * d.x2 - d.t * d.x); return [e, redondo(d.t + d.a * e * d.x)]; }, mensaje: "El objetivo incluye el costo del período, que se observó." },
        { id: "gradiente_completo", tema: "actualizacion", valor: d => [d.e, redondo(d.t - d.a * d.e * (.9 * d.x2 - d.x))], mensaje: "El error es correcto. Derivó también el objetivo. En TD(0) y en Q-learning el objetivo se trata como un número fijo." },
        { id: "con_x2", valor: d => [d.e, redondo(d.t + d.a * d.e * d.x2)], mensaje: "Multiplicó por la cola del período siguiente. La predicción que se corrige es la del estado de hoy." } ],
      general: "La predicción es θx, el objetivo es el costo más 0,9·θ·x′, y θ aumenta en el paso por el error por x." },
    { id: "M4", titulo: "Crecimiento o convergencia del parámetro", tipo: "numero", tema: "parametro", tolerancia: 0.011,
      datos: g => { for (;;) { const x = { a: g.entero(1, 3), a2: g.entero(3, 5), b: g.entero(5, 8), b2: g.entero(2, 5), c: g.entero(2, 20) }; x.A = redondo(x.a * (.9 * x.a2 - x.a)); x.B = redondo(x.b * (.9 * x.b2 - x.b)); x.m = redondo((x.A + x.B) / 2); x.l = redondo((x.b * x.c / 2) / -x.m); if (x.a2 > x.a && x.A > .5 && x.m < -1 && Math.abs(x.l - Math.round(x.l * 10) / 10) < 1e-9 && x.l > .5) return x; } },
      enunciado: d => `Se aproxima v(x) = θx con descuento 0,9. La mitad de las transiciones van de x = ${d.a} a x′ = ${d.a2} con costo 0, y la otra mitad de x = ${d.b} a x′ = ${d.b2} con costo ${d.c}. Calcule el promedio de x(0,9x′ − x) y el valor al que tiende θ.`,
      casillas: ["Promedio", "Límite de θ"],
      solucion: d => [d.m, d.l],
      errores: [
        { id: "sin_x", valor: d => { const m = redondo(((.9 * d.a2 - d.a) + (.9 * d.b2 - d.b)) / 2); return [m, redondo(d.c / 2 / -m)]; }, mensaje: "Promedió 0,9x′ − x sin multiplicar por x. La corrección de cada transición lleva ese factor." },
        { id: "suma", valor: d => [redondo(2 * d.m), d.l], mensaje: "El límite es correcto. En la primera casilla escribió la suma. Falta dividir entre dos." },
        { id: "costo_sin_x", valor: d => [d.m, redondo(d.c / 2 / -d.m)], mensaje: "El promedio es correcto. En el límite, el costo también va multiplicado por x." },
        { id: "sin_descuento", valor: d => { const m = (d.a * (d.a2 - d.a) + d.b * (d.b2 - d.b)) / 2; return [m, redondo(d.b * d.c / 2 / -m)]; }, mensaje: "Falta el descuento de 0,9 en el estado siguiente." },
        { id: "signo", valor: d => [d.m, -d.l], mensaje: "El promedio es correcto. El límite resulta de igualar a cero el promedio del costo por x más θ por el promedio de la primera casilla, así que se divide entre su opuesto." },
        { id: "solo_segunda", valor: d => [d.B, redondo(d.b * d.c / -d.B)], mensaje: "Usó solo la segunda clase de transiciones. La primera también corrige a θ, y lo hace crecer." } ],
      general: "Para cada clase calcule x(0,9x′ − x) y promedie. El límite cumple promedio(x·costo) + θ·promedio(x(0,9x′ − x)) = 0." },
    { id: "M5", titulo: "Objetivo con red objetivo", tipo: "numero", tema: "objetivo", tolerancia: 0.006,
      datos: g => { for (;;) { const e = () => Array.from({ length: 4 }, () => g.entero(20, 60)), x = { r: e(), o: e(), c: g.entero(1, 15), n: g.entero(1, 2) }; const F = v => v.slice(0, x.n + 1), m = Math.min; x.sol = redondo(x.c + .95 * m(...F(x.o))); const otras = [x.c + .95 * m(...F(x.r)), x.c + .95 * m(...x.o), x.c + .95 * Math.max(...F(x.o)), x.c + .95 * x.o[F(x.r).indexOf(m(...F(x.r)))], x.c + m(...F(x.o)), .95 * m(...F(x.o))].map(v => redondo(v)); if (new Set([x.sol, ...otras]).size === 7) return x; } },
      enunciado: d => `Mañana la unidad amanece con ${10 - d.n} camas ocupadas y 6 pacientes en espera. El costo de hoy fue ${d.c} y el descuento es 0,95. Estas son las primeras salidas de las dos redes para el estado de mañana.${tabla(["Admitir", "0", "1", "2", "3"], [["Red que se entrena", ...d.r], ["Red objetivo", ...d.o]])}La unidad tiene 10 camas. ¿Cuál es el objetivo de Q-learning para la transición de hoy?`,
      casillas: ["Objetivo"],
      solucion: d => [d.sol],
      errores: [
        { id: "no_factible", tema: "q", valor: d => [redondo(d.c + .95 * Math.min(...d.o))], mensaje: "El menor valor corresponde a una decisión que no se puede tomar, porque no hay camas. Se busca solo entre las admisiones posibles." },
        { id: "red_actual", valor: d => [redondo(d.c + .95 * Math.min(...d.r.slice(0, d.n + 1)))], mensaje: "Usó la red que se entrena. El objetivo se calcula con la red objetivo, que está fija." },
        { id: "maximo", tema: "qred", valor: d => [redondo(d.c + .95 * Math.max(...d.o.slice(0, d.n + 1)))], mensaje: "Usó el máximo. En la unidad se minimizan costos." },
        { id: "mezcla", valor: d => { const r = d.r.slice(0, d.n + 1); return [redondo(d.c + .95 * d.o[r.indexOf(Math.min(...r))])]; }, mensaje: "Escogió la decisión con la red que se entrena y la valoró con la red objetivo. Esa variante existe, se llama Q-learning doble y se estudia en la semana 6. Aquí las dos cosas se hacen con la red objetivo." },
        { id: "sin_descuento", tema: "qred", valor: d => [d.c + Math.min(...d.o.slice(0, d.n + 1))], mensaje: "Falta multiplicar por 0,95 el valor de mañana." },
        { id: "sin_costo", tema: "qred", valor: d => [redondo(.95 * Math.min(...d.o.slice(0, d.n + 1)))], mensaje: "Falta sumar el costo de hoy." } ],
      general: "Descarte las admisiones que no caben, busque la menor salida de la red objetivo entre las demás, multiplique por 0,95 y sume el costo de hoy." },
    { id: "M6", titulo: "Transiciones de la memoria", tipo: "numero", tema: "memoria", tolerancia: 0.51,
      datos: g => ({ n: g.uno([10000, 20000, 50000, 100000]), b: g.uno([16, 32, 64]), k: g.uno([2, 4, 8]) }),
      enunciado: d => `Una red se entrena con una memoria de ${String(d.n).replace(/\B(?=(\d{3})+$)/g, ".")} transiciones, que ya está llena. Cada ${d.k} días se da un paso con ${d.b} transiciones escogidas al azar. Una transición entra a la memoria el día en que ocurre y sale cuando la reemplaza una nueva. ¿Cuántos días permanece en la memoria, y cuántas veces se usa en promedio durante ese tiempo?`,
      casillas: ["Días en la memoria", "Veces que se usa"],
      solucion: d => [d.n, d.b / d.k],
      errores: [
        { id: "cada_dia", valor: d => [d.n, d.b], mensaje: `Los días son correctos. El número de veces sería ese si se diera un paso cada día. Aquí se da uno cada varios días.` },
        { id: "una_vez", valor: d => [d.n, 1], mensaje: "Los días son correctos. Una transición se puede escoger muchas veces mientras está en la memoria. Esa es una de las ventajas de guardarla." },
        { id: "sin_probabilidad", valor: d => [d.n, d.n / d.k], mensaje: "Los días son correctos. Contó los pasos que se dan mientras la transición está guardada. En cada paso la probabilidad de escogerla es el tamaño del grupo entre el de la memoria." },
        { id: "al_reves", valor: d => [d.n, d.b * d.k], mensaje: "Los días son correctos. Con menos pasos la transición se usa menos veces. Se divide entre los días que pasan de un paso al siguiente." } ],
      general: "Entra una transición por día. Los pasos que ocurren mientras está guardada, multiplicados por la probabilidad de escogerla en cada uno, dan el promedio." },
    { id: "M7", titulo: "Valores que crecen", tipo: "opcion", tema: "diagnostico",
      enunciado: `Una red aproxima el costo futuro de una bodega. El costo de un día está siempre entre 0 y 40, y el descuento es 0,95. Los datos vienen de un simulador que reinicia el inventario en cero cada semana.${tabla(["Pasos", "Pérdida", "Valor medio que predice"], [["1.000", "0,4", "210"], ["5.000", "9,8", "1.350"], ["10.000", "212", "7.900"]])}¿Qué se debe revisar primero?`,
      opciones: [
        { texto: "El tamaño de la red. Con más neuronas la pérdida bajará.", error: "tamano", mensaje: "El problema no es de capacidad. Ningún costo futuro puede pasar de 40/(1 − 0,95) = 800, y la red predice 7.900. Una red más grande con los mismos datos puede hacer lo mismo." },
        { texto: "De qué estados vienen los datos, porque los valores ya son imposibles y siguen creciendo.", ok: true },
        { texto: "Nada todavía. Hay que entrenar más pasos.", error: "esperar", mensaje: "Un costo futuro no puede pasar de 40/(1 − 0,95) = 800. Los valores ya lo superan y crecen cada vez más rápido, así que con más pasos el resultado empeora." },
        { texto: "La copia de la red objetivo. Con copias menos frecuentes el problema se corrige.", error: "copia", tema: "objetivo", mensaje: "Con copias menos frecuentes los valores crecen más despacio. La causa sigue ahí si los datos vienen de estados que no representan la operación." } ] },
    { id: "M8", titulo: "Selección de la red que se usa", tipo: "opcion", tema: "seleccion",
      enunciado: `Se entrenó una red con Q-learning y se guardó una copia cada 5.000 días. Cada política se simuló diez años con las mismas llegadas.${tabla(["Días de entrenamiento", "Pérdida", "Costo por día simulado"], [["45.000", "2,1", "2,03"], ["50.000", "2,0", "1,91"], ["55.000", "1,8", "2,31"], ["60.000", "1,7", "2,12"]])}La regla actual cuesta 1,95. ¿Qué se debe hacer?`,
      opciones: [
        { texto: "Usar la de 60.000 días, que es la que más aprendió y tiene la menor pérdida.", error: "ultima", mensaje: "La pérdida compara a la red con un objetivo que ella misma calcula, así que no mide la calidad de la política. La última red cuesta 2,12, más que la regla actual." },
        { texto: "Usar el promedio de los cuatro costos, 2,09, como resultado de la red.", error: "promedio", mensaje: "El promedio describe qué tan inestable es el entrenamiento. En la operación se usa una sola red, y hay que decir cuál y cuánto cuesta." },
        { texto: "Escoger la de 50.000 días, y simularla otra vez con llegadas nuevas antes de compararla con la regla actual.", ok: true },
        { texto: "Escoger la de 50.000 días e informar que cuesta 1,91.", error: "mismas", mensaje: "La red es la adecuada, pero se escogió porque salió bien en esa simulación, y 1,91 puede ser optimista. Con llegadas nuevas se obtiene un costo que no influyó en la selección." } ] },
    { id: "M9", titulo: "Entradas de la red en una tienda", tipo: "opcion", tema: "entradas",
      enunciado: "Una tienda ve cada noche su inventario s, de 0 a 200, y pide a unidades que llegan antes de abrir. El costo del día siguiente y el inventario con que cierra dependen solo de s + a y de la demanda. Pedir cuesta 2 por unidad. ¿Qué forma de q aprovecha mejor los datos?",
      opciones: [
        { texto: "Una red que recibe s y tiene 201 salidas, una por cada cantidad.", error: "salidas", mensaje: "Funciona, pero cada noche corrige una sola de las 201 salidas. No aprovecha que pedir 10 con 50 en inventario y pedir 20 con 40 dejan la tienda en la misma situación." },
        { texto: "2a más una red que recibe s + a y tiene una salida.", ok: true },
        { texto: "Una red que recibe s + a y tiene una salida, sin nada más.", error: "sin_costo", mensaje: "Pedir 10 con 50 y pedir 20 con 40 dejan el mismo inventario, y no cuestan lo mismo. El costo de pedir se conoce y se suma aparte." },
        { texto: "Una red que recibe la demanda de mañana y la cantidad a.", error: "demanda", mensaje: "La demanda de mañana no se conoce cuando se decide." } ] },
  ];

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Objetivo de Q-learning", tipo: "codigo", funcion: "objetivo", tema: "qred",
      enunciado: "Escriba la función que calcula el objetivo de una transición. <code>costo</code> es el costo de hoy. <code>q_manana</code> es la lista de salidas de la red en el estado de mañana, una por decisión. <code>factibles</code> es una lista de <code>True</code> y <code>False</code> del mismo tamaño. Se minimizan costos.",
      inicial: "def objetivo(costo, q_manana, factibles, gamma):\n    return ...\n",
      prueba: `
def _f(q, f): return [x for x, ok in zip(q, f) if ok]
def correcta(c, q, f, g): return c + g * min(_f(q, f))
errores = [
  ("sin_factibles", lambda c, q, f, g: c + g * min(q)),
  ("maximo", lambda c, q, f, g: c + g * max(_f(q, f))),
  ("sin_descuento", lambda c, q, f, g: c + min(_f(q, f))),
  ("sin_costo", lambda c, q, f, g: g * min(_f(q, f))),
  ("descuento_total", lambda c, q, f, g: g * (c + min(_f(q, f)))),
  ("primera", lambda c, q, f, g: c + g * q[0]),
  ("promedio", lambda c, q, f, g: c + g * sum(_f(q, f)) / len(_f(q, f))),
  ("indice", lambda c, q, f, g: c + g * q.index(min(_f(q, f)))),
]
casos = [(3, [50, 42, 40, 12], [True, True, True, False], 0.95), (0, [30.5, 28, 35], [True, False, True], 0.9), (12, [61, 70, 65, 80], [True, True, True, True], 0.5), (4, [20, 18], [True, True], 0.8)]
def describir(c, q, f, g): return f"costo={c}, q_manana={q}, factibles={f} y gamma={g}"
`,
      errores: [
        { id: "sin_factibles", tema: "q", mensaje: "Toma el mínimo de todas las salidas, incluidas las de decisiones que no se pueden tomar. La red nunca corrige esas salidas y pueden tener cualquier valor." },
        { id: "maximo", mensaje: "Usa el máximo. Aquí se minimizan costos." },
        { id: "sin_descuento", mensaje: "Falta multiplicar por gamma el valor de mañana." },
        { id: "sin_costo", mensaje: "Falta sumar el costo de hoy." },
        { id: "descuento_total", mensaje: "Descuenta también el costo de hoy. El descuento se aplica solo al valor de mañana." },
        { id: "primera", mensaje: "Usa siempre la primera decisión. Se necesita la menor entre las factibles." },
        { id: "promedio", mensaje: "Promedia las decisiones. Q-learning supone que mañana se toma la mejor." },
        { id: "indice", mensaje: "Usa la posición de la mejor decisión en lugar de su valor." } ] },
    { id: "P2", titulo: "Corrección de una función lineal", tipo: "codigo", funcion: "corregir", tema: "actualizacion",
      enunciado: "La función es v(s) = θ₀φ₀(s) + θ₁φ₁(s) + … . <code>theta</code> es la lista de parámetros, y <code>phi</code> y <code>phi2</code> son las listas de características del estado de hoy y del de mañana. Devuelva la lista de parámetros después de una corrección de TD(0). No modifique <code>theta</code>.",
      inicial: "def corregir(theta, phi, costo, phi2, alfa, gamma):\n    v = ...\n    error = ...\n    return ...\n",
      prueba: `
def _v(t, p): return sum(a * b for a, b in zip(t, p))
def _c(t, p, c, p2, a, g, e=None, d=None):
    e = c + g * _v(t, p2) - _v(t, p) if e is None else e
    return [x + a * e * y for x, y in zip(t, p if d is None else d)]
def correcta(t, p, c, p2, a, g): return _c(t, p, c, p2, a, g)
def _en_ciclo(t, p, c, p2, a, g):
    t = list(t)
    for i in range(len(t)): t[i] += a * (c + g * _v(t, p2) - _v(t, p)) * p[i]
    return t
errores = [
  ("sin_hacer", lambda t, p, c, p2, a, g: list(t)),
  ("sin_phi", lambda t, p, c, p2, a, g: _c(t, p, c, p2, a, g, d=[1] * len(t))),
  ("signo", lambda t, p, c, p2, a, g: _c(t, p, c, p2, -a, g)),
  ("sin_descuento", lambda t, p, c, p2, a, g: _c(t, p, c, p2, a, 1)),
  ("sin_costo", lambda t, p, c, p2, a, g: _c(t, p, 0, p2, a, g)),
  ("con_phi2", lambda t, p, c, p2, a, g: _c(t, p, c, p2, a, g, d=p2)),
  ("gradiente_completo", lambda t, p, c, p2, a, g: _c(t, p, c, p2, a, g, d=[x - g * y for x, y in zip(p, p2)])),
  ("en_ciclo", _en_ciclo),
  ("solo_objetivo", lambda t, p, c, p2, a, g: _c(t, p, c, p2, a, g, e=c + g * _v(t, p2))),
]
casos = [([1.0, 2.0], [1, 3], 4, [1, 5], 0.1, 0.9), ([5.0], [2], 0, [4], 0.01, 0.95), ([0.5, -1.0, 2.0], [1, 0.2, 0.7], 3, [1, 0.4, 0.1], 0.05, 0.8)]
def describir(t, p, c, p2, a, g): return f"theta={t}, phi={p}, costo={c}, phi2={p2}, alfa={a} y gamma={g}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "Los parámetros salen iguales. Falta sumar la corrección." },
        { id: "sin_phi", mensaje: "Suma la misma corrección a todos los parámetros. Cada uno se corrige en proporción a su característica, que es la derivada de v respecto de él." },
        { id: "signo", mensaje: "Mueve los parámetros en sentido contrario. Si el objetivo es mayor que la predicción, v debe aumentar." },
        { id: "sin_descuento", mensaje: "Falta multiplicar por gamma el valor de mañana." },
        { id: "sin_costo", mensaje: "Falta el costo de hoy en el objetivo." },
        { id: "con_phi2", mensaje: "Usa las características de mañana en la corrección. Se corrige la predicción de hoy." },
        { id: "gradiente_completo", mensaje: "Deriva también el objetivo. En TD(0) el objetivo se trata como un número fijo, y por eso el método se llama de semigradiente." },
        { id: "en_ciclo", mensaje: "Cambia un parámetro y recalcula el error antes de corregir el siguiente. El error se calcula una sola vez, con los parámetros anteriores." },
        { id: "solo_objetivo", mensaje: "Usa el objetivo completo como error. Falta restar la predicción de hoy." } ] },
    { id: "P3", titulo: "Memoria de repetición", tipo: "codigo", funcion: "guardar", tema: "memoria",
      enunciado: "Escriba la función que agrega una transición a la memoria. <code>memoria</code> es una lista ordenada de la más antigua a la más reciente, con <code>cupo</code> transiciones como máximo. Si está llena, sale la más antigua. Devuelva la lista que resulta.",
      inicial: "def guardar(memoria, nueva, cupo):\n    return ...\n",
      prueba: `
def correcta(m, n, k): return (list(m) + [n])[-k:]
errores = [
  ("sin_agregar", lambda m, n, k: list(m)),
  ("sin_limite", lambda m, n, k: list(m) + [n]),
  ("sale_reciente", lambda m, n, k: (list(m) if len(m) < k else list(m)[:-1]) + [n]),
  ("rechaza", lambda m, n, k: list(m) + [n] if len(m) < k else list(m)),
  ("al_comienzo", lambda m, n, k: ([n] + list(m))[:k]),
  ("cupo_menos_uno", lambda m, n, k: (list(m) + [n])[-(k - 1):]),
  ("vacia", lambda m, n, k: [n] if len(m) >= k else list(m) + [n]),
]
casos = [([(6, 0, 2), (7, 1, 3)], (5, 2, 0), 5), ([1, 2, 3, 4], 5, 4), ([1, 2, 3], 4, 4), ([8, 9, 7], 6, 3), ([], 1, 3)]
def describir(m, n, k): return f"memoria={m}, nueva={n} y cupo={k}"
`,
      errores: [
        { id: "sin_agregar", mensaje: "La transición nueva no queda en la memoria." },
        { id: "sin_limite", mensaje: "La memoria queda con más transiciones que el cupo. Cuando se pasa del máximo debe salir la más antigua." },
        { id: "sale_reciente", mensaje: "Cuando está llena saca la más reciente. Así las transiciones del comienzo, cuando la política era mala, se quedan para siempre." },
        { id: "rechaza", mensaje: "Cuando la memoria se llena deja de guardar. La red seguiría entrenando solo con los primeros días." },
        { id: "al_comienzo", tema: "python", mensaje: "Agrega la transición al comienzo. El orden que se pide va de la más antigua a la más reciente." },
        { id: "cupo_menos_uno", mensaje: "Saca una transición cuando todavía hay espacio. La memoria puede tener tantas como indica el cupo." },
        { id: "vacia", mensaje: "Cuando la memoria se llena borra todo. Solo sale la más antigua." } ] },
    { id: "P4", titulo: "Copia de los parámetros para el objetivo", tipo: "codigo", funcion: "entrenar", tema: "objetivo",
      enunciado: "La función es v(x) = θx, con descuento 0,95. <code>datos</code> es una lista de transiciones <code>(x, costo, x2)</code>, que se usan una sola vez y en orden. El objetivo se calcula con <code>fijo</code>, una copia de θ que se actualiza después de cada <code>cada</code> correcciones. Al comienzo la copia es el θ inicial. Devuelva el θ final.",
      inicial: "def entrenar(theta, datos, alfa, cada):\n    fijo = theta\n    for k, (x, costo, x2) in enumerate(datos, start=1):\n        # 1. Calcule el objetivo con la copia y corrija theta\n        # 2. Actualice la copia cuando corresponda\n        pass\n    return theta\n",
      prueba: `
def _e(th, D, a, cada, actual=False, copia=True, antes=False, desfase=0, entrada=True, predice_fijo=False, fin=False):
    fijo = th
    for k, (x, c, x2) in enumerate(D, start=1):
        if antes and k % cada == 0: fijo = th
        y = c + 0.95 * (th if actual else fijo) * x2
        th = th + a * (y - (fijo if predice_fijo else th) * x) * (x if entrada else 1)
        if copia and not antes and (k + desfase) % cada == 0: fijo = th
    return fijo if fin else th
def correcta(*a): return _e(*a)
errores = [
  ("sin_hacer", lambda th, D, a, c: th),
  ("sin_copiar", lambda *a: _e(*a, copia=False)),
  ("red_actual", lambda *a: _e(*a, actual=True)),
  ("copia_antes", lambda *a: _e(*a, antes=True)),
  ("copia_primera", lambda *a: _e(*a, desfase=-1)),
  ("prediccion_fija", lambda *a: _e(*a, predice_fijo=True)),
  ("sin_x", lambda *a: _e(*a, entrada=False)),
  ("devuelve_copia", lambda *a: _e(*a, fin=True)),
]
_D = [(2, 0, 4), (4, 1, 5), (8, 6, 6), (3, 0, 5), (9, 11, 7), (5, 2, 6), (7, 4, 8)]
casos = [(5.0, _D, 0.01, 3), (1.0, _D, 0.005, 2), (3.0, _D[:5], 0.02, 4)]
def describir(th, D, a, c): return f"theta={th}, datos={D}, alfa={a} y cada={c}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "θ no cambia. Falta la corrección dentro del ciclo." },
        { id: "sin_copiar", mensaje: "La copia nunca se actualiza. El objetivo se queda con los valores iniciales." },
        { id: "red_actual", mensaje: "Calcula el objetivo con θ, que cambia en cada corrección. Se usa la copia." },
        { id: "copia_antes", mensaje: "Actualiza la copia antes de usarla en esa corrección. La copia se hace después de corregir." },
        { id: "copia_primera", tema: "python", mensaje: "La primera copia se hace una corrección después de lo pedido, o en la primera. Con cada = 3 se copia después de las correcciones 3, 6, 9…" },
        { id: "prediccion_fija", mensaje: "Usa la copia también en la predicción de hoy. Solo el objetivo se calcula con la copia. La predicción es la que se corrige y usa θ." },
        { id: "sin_x", tema: "actualizacion", mensaje: "Falta multiplicar el error por x." },
        { id: "devuelve_copia", mensaje: "Devuelve la copia. Se pide el θ que se entrenó." } ] },
    { id: "P5", titulo: "Un paso de Q-learning con función lineal", tipo: "codigo", funcion: "paso_q", tema: "qred",
      enunciado: "Cada decisión tiene su lista de parámetros, y q(s, a) es la suma de <code>theta[a][i] * phi[i]</code>. Escriba un paso de Q-learning para la transición (<code>phi</code>, <code>a</code>, <code>costo</code>, <code>phi2</code>), donde <code>cuantas</code> es el número de decisiones factibles mañana, que son las primeras. Devuelva la lista completa de parámetros. No modifique <code>theta</code>. La función <code>q</code> ya está escrita.",
      ayuda: `def q(theta, phi, a):
    return sum(t * p for t, p in zip(theta[a], phi))
`,
      inicial: "def paso_q(theta, phi, a, costo, phi2, cuantas, alfa, gamma):\n    nuevo = [list(fila) for fila in theta]\n    # 1. Objetivo con la mejor decisión factible de mañana\n    # 2. Corrija solo los parámetros de la decisión a\n    return nuevo\n",
      prueba: `
def _q(t, p, a): return sum(x * y for x, y in zip(t[a], p))
def _p(t, p, a, c, p2, m, al, g, fact=True, mejor=min, todas=False, misma=False, desc=True, ent=True, otra=None):
    n = [list(f) for f in t]; v = [_q(t, p2, b) for b in range(m if fact else len(t))]
    sig = _q(t, p2, a) if misma else mejor(v)
    e = c + (g if desc else 1) * sig - _q(t, p, a)
    for b in range(len(t)):
        if todas or b == (a if otra is None else v.index(min(v))): n[b] = [x + al * e * (y if ent else 1) for x, y in zip(n[b], p)]
    return n
def correcta(*x): return _p(*x)
errores = [
  ("sin_hacer", lambda t, *x: [list(f) for f in t]),
  ("sin_factibles", lambda *x: _p(*x, fact=False)),
  ("maximo", lambda *x: _p(*x, mejor=max)),
  ("todas", lambda *x: _p(*x, todas=True)),
  ("misma_decision", lambda *x: _p(*x, misma=True)),
  ("sin_descuento", lambda *x: _p(*x, desc=False)),
  ("sin_phi", lambda *x: _p(*x, ent=False)),
  ("corrige_otra", lambda *x: _p(*x, otra=True)),
]
_T = [[10.0, 4.0], [12.0, 3.0], [15.0, 1.0]]
casos = [(_T, [1, 2], 1, 6, [1, 5], 2, 0.1, 0.9), (_T, [1, 6], 0, 2, [1, 1], 3, 0.05, 0.95), (_T, [1, 3], 2, 9, [1, 4], 2, 0.1, 0.8), (_T, [1, 0.5], 0, 0, [1, 3], 1, 0.2, 0.9)]
def describir(t, p, a, c, p2, m, al, g): return f"theta={t}, phi={p}, a={a}, costo={c}, phi2={p2}, cuantas={m}, alfa={al} y gamma={g}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "Los parámetros no cambian. Falta la corrección." },
        { id: "sin_factibles", tema: "q", mensaje: "Busca el mínimo entre todas las decisiones. Mañana solo se pueden tomar las primeras, según el valor de cuantas." },
        { id: "maximo", mensaje: "Usa el máximo de mañana. Se minimizan costos." },
        { id: "todas", mensaje: "Corrige los parámetros de todas las decisiones. El costo observado corresponde solo a la decisión que se tomó." },
        { id: "misma_decision", mensaje: "Supone que mañana se repite la decisión de hoy. Q-learning usa la mejor de las factibles." },
        { id: "sin_descuento", mensaje: "Falta multiplicar por gamma el valor de mañana." },
        { id: "sin_phi", tema: "actualizacion", mensaje: "Falta multiplicar el error por cada característica del estado de hoy." },
        { id: "corrige_otra", mensaje: "Corrige los parámetros de la mejor decisión de mañana. Se corrige la decisión que se tomó hoy." } ] },
    { id: "P6", titulo: "Revisión de los valores de una red", tipo: "codigo", funcion: "imposibles", tema: "diagnostico",
      enunciado: "El costo de un período está siempre entre <code>cmin</code> y <code>cmax</code>, así que el costo futuro está entre <code>cmin / (1 - gamma)</code> y <code>cmax / (1 - gamma)</code>. Escriba la función que recibe la lista de valores que predice una red y devuelve la lista de posiciones cuyos valores son imposibles. Los límites sí son posibles.",
      inicial: "def imposibles(valores, cmin, cmax, gamma):\n    return ...\n",
      prueba: `
def _i(v, a, b, g, k=True, bajo=True, alto=True, igual=False, h=None):
    h = 1 / (1 - g) if h is None else h
    e = 1e-9
    return [i for i, x in enumerate(v) if (bajo and (x < a * h - e or (igual and abs(x - a * h) <= e))) or (alto and (x > b * h + e or (igual and abs(x - b * h) <= e)))]
def correcta(v, a, b, g): return _i(v, a, b, g)
errores = [
  ("sin_hacer", lambda v, a, b, g: []),
  ("sin_dividir", lambda v, a, b, g: _i(v, a, b, g, h=1)),
  ("solo_altos", lambda v, a, b, g: _i(v, a, b, g, bajo=False)),
  ("solo_bajos", lambda v, a, b, g: _i(v, a, b, g, alto=False)),
  ("limites", lambda v, a, b, g: _i(v, a, b, g, igual=True)),
  ("valores", lambda v, a, b, g: [v[i] for i in _i(v, a, b, g)]),
  ("posibles", lambda v, a, b, g: [i for i in range(len(v)) if i not in _i(v, a, b, g)]),
  ("por_gamma", lambda v, a, b, g: _i(v, a, b, g, h=1 / g)),
]
casos = [([12.0, -3.0, 55.0, 90.5, 0.0], 0, 4, 0.95), ([10.0, 20.0, 9.0, 21.0, 15.0], 5, 10, 0.5), ([3.0, 700.0, 2.5, -1.0], 1, 60, 0.75)]
def describir(v, a, b, g): return f"valores={v}, cmin={a}, cmax={b} y gamma={g}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "La lista sale vacía aunque hay valores imposibles." },
        { id: "sin_dividir", mensaje: "Compara con el costo de un período. El costo futuro suma muchos períodos con descuento, y sus límites se dividen entre 1 − γ." },
        { id: "solo_altos", mensaje: "Solo revisa el límite superior. Un valor por debajo del mínimo también es imposible, y al minimizar es el que más daño hace." },
        { id: "solo_bajos", mensaje: "Solo revisa el límite inferior. Falta comparar con cmax / (1 − γ)." },
        { id: "limites", mensaje: "Marca los valores iguales a los límites, que sí son posibles." },
        { id: "valores", tema: "python", mensaje: "Devuelve los valores. Se piden sus posiciones en la lista." },
        { id: "posibles", mensaje: "Devuelve las posiciones de los valores posibles. Se piden las de los imposibles." },
        { id: "por_gamma", mensaje: "Divide entre γ. La suma de γ elevado a cada período es 1/(1 − γ)." } ] },
  ];

  const api = { id: "s04", titulo: "Semana 4 · Aproximación de la función de valor con redes", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se decide qué recibe y qué entrega la red, se calculan a mano las correcciones y se interpreta un entrenamiento que falla. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las partes de Q-learning con una función aproximada se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s04 = api;
})(typeof window !== "undefined" ? window : globalThis);
