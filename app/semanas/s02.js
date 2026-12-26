// Ejercicios de la semana 2. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s02/capitulo.html", LEC = "../semanas/s02/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    registro: ["El registro de operación", CAP + "#registro"],
    montecarlo: ["Evaluación de una política con Monte Carlo", CAP + "#monte-carlo"],
    paso: ["Promedio incremental y tamaño del paso", CAP + "#promedio"],
    td: ["Diferencias temporales", CAP + "#td"],
    q: ["La función q", CAP + "#q"],
    exploracion: ["Exploración", CAP + "#exploracion"],
    qlearning: ["Q-learning", CAP + "#q-learning"],
    convergencia: ["Convergencia", CAP + "#convergencia"],
    sarsa: ["SARSA", CAP + "#sarsa"],
    comparacion: ["Comparación con el óptimo en la unidad", CAP + "#comparacion"],
    modelo: ["Uso de los mismos datos para estimar el modelo", CAP + "#modelo-estimado"],
    descuento: ["Políticas y valor de una política (semana 1)", "../semanas/s01/capitulo.html#politicas"],
    markov: ["Variable de estado y propiedad de Markov (semana 1)", "../semanas/s01/capitulo.html#estado"],
    python: ["Listas y diccionarios en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Datos que reemplazan las probabilidades", tipo: "opcion", tema: "lectura",
      enunciado: "El grupo de DiDi no conocía la probabilidad de que apareciera un viaje entre cada par de zonas a cada hora. ¿Con qué calculó la tabla de valores?",
      opciones: [
        { texto: "Con el registro de los viajes de los conductores, corrigiendo la tabla con cada uno.", ok: true },
        { texto: "Con probabilidades supuestas a partir de la distancia entre las zonas.", error: "supuestas", mensaje: "La tabla se estimó con viajes observados. La distancia se usaba en la regla de enviar al conductor más cercano." },
        { texto: "Con el ingreso del siguiente viaje de cada conductor.", error: "solo_siguiente", mensaje: "La tabla contiene lo que se espera ganar hasta el final del día, y no solo en el viaje siguiente." } ] },
    { id: "L2", titulo: "Corrección de una parte de la diferencia", tipo: "opcion", tema: "lectura",
      enunciado: "En la lectura, la tabla decía 60 y el día observado dio 54,3. ¿Por qué se corrigió la tabla a 59,43 y no a 54,3?",
      opciones: [
        { texto: "Porque el descuento de 0,95 obliga a corregir poco.", error: "descuento", mensaje: "El descuento ya está dentro de los 54,3. La fracción que se corrige es otro número, que se escoge aparte." },
        { texto: "Porque un solo día depende del azar, y se corrige solo una parte para promediar muchos días.", ok: true },
        { texto: "Porque 54,3 es un error de medición.", error: "medicion", mensaje: "El costo y el estado siguiente se observaron bien. Otro día, con otras urgencias, habrían sido distintos." },
        { texto: "Porque la tabla ya tenía el valor exacto.", error: "exacto", mensaje: "La tabla era provisional. Si tuviera el valor exacto, no haría falta corregirla." } ] },
    { id: "L3", titulo: "Decisiones que no están en el registro", tipo: "opcion", tema: "lectura",
      enunciado: "La unidad usa siempre la regla de dejar una cama libre y acumula 50 años de registros. ¿Puede saber con ellos cuánto cuesta admitir a uno cuando hay 7 camas ocupadas y 5 pacientes en espera?",
      opciones: [
        { texto: "Sí, porque 50 años son suficientes datos.", error: "cantidad", mensaje: "La cantidad no resuelve el problema. En ese estado la regla siempre admite a dos, y ninguna de las filas muestra qué pasa al admitir a uno." },
        { texto: "No, porque en ese estado la regla siempre admite a dos.", ok: true },
        { texto: "No, porque las urgencias cambian de un día a otro.", error: "azar", mensaje: "El azar de las urgencias se promedia con muchos días. Lo que falta es haber tomado esa decisión alguna vez." } ] },
  ];

  // ---------- Modelamiento ----------
  const f = (x, d) => x.toFixed(d === undefined ? 2 : d).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const redondo = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

  const categorias = { modelo: "Solo la programación dinámica", datos: "Solo Q-learning", ambos: "Los dos métodos" };
  const pistas = {
    modelo: "piense si Q-learning recibe ese dato en algún momento. Solo observa costos y estados.",
    datos: "piense si aparece en la iteración de valor. Allí todo se calcula con probabilidades, sin observar días.",
    ambos: "piense si hace falta para plantear el problema, sin importar cómo se resuelva.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Datos que necesita cada método", tipo: "clasificar", tema: "registro", categorias, pistas,
      enunciado: "Se quiere encontrar la política de admisión de la unidad de 10 camas. Clasifique cada elemento según el método que lo necesita, la iteración de valor de la semana 1 o Q-learning.",
      elementos: [
        { texto: "Probabilidad de que lleguen dos urgencias en un día", es: "modelo" },
        { texto: "Costo que se pagó el día observado", es: "datos", pista: { modelo: "la iteración de valor usa el costo esperado, que se calcula con las probabilidades. No necesita observar un día.", ambos: "la iteración de valor usa el costo esperado, calculado con probabilidades, y no el que se pagó un día." } },
        { texto: "Factor de descuento", es: "ambos" },
        { texto: "Decisiones factibles en cada estado", es: "ambos", pista: { datos: "también la iteración de valor busca el mínimo entre las decisiones factibles." } },
        { texto: "Estado en que amaneció la unidad al día siguiente", es: "datos", pista: { modelo: "la iteración de valor promedia sobre todos los estados posibles, sin observar uno.", ambos: "la iteración de valor promedia sobre todos los estados posibles, sin observar uno." } },
        { texto: "Probabilidad ε de tomar una decisión al azar", es: "datos", pista: { ambos: "la iteración de valor calcula todas las decisiones de todos los estados, así que no necesita explorar." } },
        { texto: "Distribución del número de altas", es: "modelo" } ] },
    { id: "M2", titulo: "Registro para un banco de sangre", tipo: "opcion", tema: "registro",
      enunciado: "Un banco de sangre decide cada mañana cuántas unidades de plaquetas pide. Las plaquetas vencen a los cinco días, y se entregan primero las más viejas. Se quiere aprender la política de pedidos con Q-learning. ¿Qué debe guardar cada fila del registro?",
      opciones: [
        { texto: "El total de unidades en la mañana, el pedido, el costo del día y el total de la mañana siguiente.", error: "sin_edad", tema: "markov", mensaje: "Con 20 unidades que vencen hoy y con 20 recién llegadas, el día siguiente es muy distinto. El total no cumple la propiedad de Markov." },
        { texto: "Las unidades de cada edad en la mañana, el pedido, el costo del día y las unidades de cada edad de la mañana siguiente.", ok: true },
        { texto: "Las unidades de cada edad en la mañana, el pedido y la demanda del día.", error: "sin_costo", mensaje: "Q-learning necesita el costo que se pagó y el estado al que se llegó. Con la demanda se podrían calcular, pero solo si se programa la transición, es decir, si se usa un modelo." },
        { texto: "Las unidades de cada edad en la mañana, la demanda del día, el pedido que habría sido mejor y el costo.", error: "anticipa", mensaje: "El pedido que habría sido mejor se conoce después de ver la demanda, y no es una decisión que alguien tomó. El registro guarda la decisión tomada y sus consecuencias." } ] },
    { id: "M3", titulo: "Retorno de un registro corto", tipo: "numero", tema: "montecarlo", tolerancia: 0.006,
      datos: g => ({ c: [g.entero(2, 5), g.entero(6, 9), g.entero(10, 18)], g: g.uno([0.8, 0.9]) }),
      enunciado: d => `Desde un estado se observaron tres días, con costos ${d.c[0]}, ${d.c[1]} y ${d.c[2]}, y ahí terminó el episodio. El descuento es ${f(d.g, 1)}. ¿Cuál es el retorno desde el primer día? Use dos decimales.`,
      casillas: ["Retorno"],
      solucion: d => [redondo(d.c[0] + d.g * d.c[1] + d.g ** 2 * d.c[2], 4)],
      errores: [
        { id: "sin_descuento", tema: "descuento", valor: d => [d.c[0] + d.c[1] + d.c[2]], mensaje: "Sumó los costos sin descontarlos. El del segundo día se multiplica por γ y el del tercero por γ²." },
        { id: "descuenta_primero", tema: "descuento", valor: d => [redondo(d.g * d.c[0] + d.g ** 2 * d.c[1] + d.g ** 3 * d.c[2], 4)], mensaje: "Descontó también el costo del primer día, que se paga completo." },
        { id: "sin_cuadrado", tema: "descuento", valor: d => [redondo(d.c[0] + d.g * (d.c[1] + d.c[2]), 4)], mensaje: "El costo del tercer día se descuenta dos veces, así que lleva γ²." },
        { id: "al_reves", valor: d => [redondo(d.c[2] + d.g * d.c[1] + d.g ** 2 * d.c[0], 4)], mensaje: "Recorrió los costos en el orden contrario. El cálculo empieza en el último día, pero el que no se descuenta es el primero." },
        { id: "promedio", valor: d => [redondo((d.c[0] + d.g * d.c[1] + d.g ** 2 * d.c[2]) / 3, 4)], mensaje: "Dividió entre los tres días. El retorno es la suma descontada. El promedio se calcula entre retornos de visitas distintas." } ],
      general: "Empiece por el último día y avance hacia el primero con G = costo + γ × G del día siguiente." },
    { id: "M4", titulo: "Error típico de Monte Carlo", tipo: "numero", tema: "montecarlo", tolerancia: 0.006,
      datos: g => ({ s: g.uno([24, 30, 36, 42]), n: g.uno([25, 36, 64, 100, 144]), k: g.uno([4, 9]) }),
      enunciado: d => `Con ${d.n} retornos independientes se estimó el valor de un estado. La desviación estándar de los retornos es ${d.s}. ¿Cuál es el error típico de la estimación, y cuál sería con ${d.k} veces más retornos? Use dos decimales.`,
      casillas: ["Error típico", `Con más retornos`],
      solucion: d => [redondo(d.s / Math.sqrt(d.n), 4), redondo(d.s / Math.sqrt(d.n * d.k), 4)],
      errores: [
        { id: "sin_raiz", valor: d => [redondo(d.s / d.n, 4), redondo(d.s / d.n / d.k, 4)], mensaje: "Dividió la desviación entre el número de retornos. El error típico se divide entre la raíz de ese número." },
        { id: "proporcional", valor: d => [redondo(d.s / Math.sqrt(d.n), 4), redondo(d.s / Math.sqrt(d.n) / d.k, 4)], mensaje: "El primer valor es correcto. Al multiplicar los retornos, el error se divide entre la raíz de ese factor, y no entre el factor." },
        { id: "desviacion", valor: d => [d.s, d.s], mensaje: "Esa es la desviación de un retorno. El promedio de muchos varía menos." } ],
      general: "El error típico del promedio es la desviación de los retornos dividida entre la raíz del número de retornos." },
    { id: "M5", titulo: "Una actualización de TD(0)", tipo: "numero", tema: "td", tolerancia: 0.006,
      datos: g => {
        for (;;) {
          const x = { v: 10 * g.entero(4, 7), v2: 10 * g.entero(2, 8) + 5, c: g.entero(2, 19), a: g.uno([0.1, 0.2, 0.4]), g: 0.9 };
          if (Math.abs(x.c + x.g * x.v2 - x.v) > 3) return x;
        }
      },
      enunciado: d => `La tabla dice ${d.v} para el estado de hoy y ${d.v2} para el estado en que amaneció el sistema mañana. El costo del día fue ${d.c}. Con descuento 0,9 y paso ${f(d.a, 1)}, ¿cuál es la nueva estimación del estado de hoy? Use dos decimales.`,
      casillas: ["Estimación nueva"],
      solucion: d => [redondo(d.v + d.a * (d.c + d.g * d.v2 - d.v), 4)],
      errores: [
        { id: "objetivo", tema: "paso", valor: d => [redondo(d.c + d.g * d.v2, 4)], mensaje: "Ese es el objetivo. Falta avanzar hacia él solo la fracción que indica el paso." },
        { id: "sin_descuento", tema: "descuento", valor: d => [redondo(d.v + d.a * (d.c + d.v2 - d.v), 4)], mensaje: "Falta multiplicar por 0,9 la estimación del estado siguiente." },
        { id: "sin_restar", valor: d => [redondo(d.v + d.a * (d.c + d.g * d.v2), 4)], mensaje: "Sumó una parte del objetivo completo. Se suma una parte de la diferencia entre el objetivo y la estimación actual." },
        { id: "signo", valor: d => [redondo(d.v - d.a * (d.c + d.g * d.v2 - d.v), 4)], mensaje: "Corrigió en el sentido contrario. Si el objetivo es mayor que la estimación, la estimación sube." },
        { id: "pesos", tema: "paso", valor: d => [redondo((1 - d.a) * (d.c + d.g * d.v2) + d.a * d.v, 4)], mensaje: "Invirtió los pesos. El paso multiplica al objetivo, y uno menos el paso multiplica a la estimación anterior." } ],
      general: "Calcule el objetivo, que es el costo más 0,9 por la estimación del estado siguiente. Después sume a la estimación actual el paso por la diferencia." },
    { id: "M6", titulo: "Una actualización de Q-learning", tipo: "numero", tema: "qlearning", tolerancia: 0.006,
      datos: g => {
        for (;;) {
          const b = g.entero(3, 6) * 10;
          const x = { q: g.entero(5, 8) * 10, otra: g.entero(1, 2) * 10 + 5, m: b, M: b + g.entero(1, 3) * 10, c: g.entero(3, 9), a: g.uno([0.2, 0.5]), g: 0.9 };
          if (Math.abs(x.c + x.g * x.m - x.q) > 3) return x;
        }
      },
      enunciado: d => `Esta es una parte de la tabla de Q-learning.${tabla(["Estado", "Esperar", "Actuar"], [["Hoy", d.otra, d.q], ["Mañana", d.M, d.m]])}En el estado de hoy se tomó la decisión <em>actuar</em>, se pagó ${d.c} y el sistema amaneció en el estado de mañana. Allí, por exploración, se va a tomar la decisión <em>esperar</em>. Con descuento 0,9 y paso ${f(d.a, 1)}, ¿cuál es el nuevo valor de <em>q</em>(hoy, actuar)? Use dos decimales.`,
      casillas: ["q(hoy, actuar)"],
      solucion: d => [redondo(d.q + d.a * (d.c + d.g * d.m - d.q), 4)],
      errores: [
        { id: "sarsa", tema: "sarsa", valor: d => [redondo(d.q + d.a * (d.c + d.g * d.M - d.q), 4)], mensaje: "Usó la decisión que se va a tomar mañana. Eso hace SARSA. Q-learning usa el menor valor de la fila de mañana, aunque se explore." },
        { id: "fila_hoy", valor: d => [redondo(d.q + d.a * (d.c + d.g * Math.min(d.otra, d.q) - d.q), 4)], mensaje: "Buscó el mínimo en la fila de hoy. El futuro empieza en el estado de mañana." },
        { id: "otra_casilla", valor: d => [redondo(d.otra + d.a * (d.c + d.g * d.m - d.otra), 4)], mensaje: "El objetivo está bien, pero corrigió el valor de esperar. Solo se corrige la decisión que se tomó, que fue actuar." },
        { id: "objetivo", tema: "paso", valor: d => [redondo(d.c + d.g * d.m, 4)], mensaje: "Ese es el objetivo. Falta avanzar hacia él la fracción que indica el paso." },
        { id: "sin_descuento", tema: "descuento", valor: d => [redondo(d.q + d.a * (d.c + d.m - d.q), 4)], mensaje: "Falta multiplicar por 0,9 el valor de mañana." } ],
      general: "El objetivo es el costo más 0,9 por el menor valor de la fila de mañana. Con él se corrige la casilla de la decisión que se tomó hoy." },
    { id: "M7", titulo: "Entrenamiento sin exploración", tipo: "opcion", tema: "exploracion",
      enunciado: "Se entrena Q-learning con ε = 0. La tabla empieza con todos los valores en 100, y en este problema todos los costos futuros reales son menores que 60. ¿Qué puede ocurrir?",
      opciones: [
        { texto: "Nada especial. Q-learning converge porque es un método fuera de política.", error: "fuera_politica", tema: "convergencia", mensaje: "Fuera de política significa que las decisiones pueden venir de otra política. El teorema exige, además, que todos los pares se visiten infinitas veces." },
        { texto: "En cada estado se puede repetir siempre la primera decisión que se probó, aunque haya otra mejor.", ok: true },
        { texto: "Se probarán todas las decisiones, porque las que no se han probado parecen baratas.", error: "inicio_cero", mensaje: "Eso ocurre cuando la tabla empieza en cero. Aquí empieza en 100, y lo que no se ha probado parece más costoso que lo probado." },
        { texto: "La tabla no cambia, porque sin exploración no hay actualizaciones.", error: "sin_actualizar", tema: "qlearning", mensaje: "La tabla se actualiza todos los días, con cualquier decisión. Lo que falta es variedad en las decisiones." } ] },
    { id: "M8", titulo: "Lectura de diez entrenamientos", tipo: "opcion", tema: "comparacion",
      enunciado: `Se entrenó Q-learning con diez semillas en una bodega. Este es el costo por día de las políticas aprendidas y el de la regla que se usa hoy, medidos en una misma simulación de un año.${tabla(["", "Mejor semilla", "Mediana", "Peor semilla"], [["Q-learning", "18,2", "20,9", "24,6"], ["Regla actual", "20,1", "20,1", "20,1"]])}¿Qué se puede afirmar?`,
      opciones: [
        { texto: "Q-learning reduce el costo de 20,1 a 18,2.", error: "mejor_semilla", mensaje: "Ese es el resultado de una semilla entre diez. La mitad de los entrenamientos dio una política más costosa que 20,9." },
        { texto: "Q-learning no sirve para este problema.", error: "descarta", mensaje: "Al menos una semilla encontró una política mejor que la regla. Con más días, otro paso u otro valor inicial, el resultado puede cambiar." },
        { texto: "Con este entrenamiento, la mitad o más de las veces se obtiene una política peor que la regla actual. La de la mejor semilla se puede usar si su costo se confirma con datos distintos de los que sirvieron para escogerla.", ok: true },
        { texto: "Conviene promediar las decisiones de las diez políticas.", error: "promediar", mensaje: "El promedio de varias políticas es una política nueva, cuyo costo nadie ha medido. Puede ser peor que todas." } ] },
    { id: "M9", titulo: "Selección del método", tipo: "opcion", tema: "modelo",
      enunciado: "Un laboratorio tiene dos equipos iguales y decide cada semana si hace mantenimiento a alguno. El estado de cada equipo tiene cinco niveles de desgaste. Hay tres años de registros de otros 40 equipos iguales, con el nivel de cada semana, con mantenimiento y sin él. ¿Qué procedimiento conviene probar primero?",
      opciones: [
        { texto: "Q-learning con los equipos reales, con ε = 0,1.", error: "real", tema: "exploracion", mensaje: "Con una fila por semana tardaría siglos, y mientras tanto tomaría decisiones al azar sobre equipos reales." },
        { texto: "Estimar las probabilidades de pasar de un nivel a otro y resolver el modelo con iteración de valor.", ok: true },
        { texto: "Una red neuronal, porque hay muchos datos.", error: "red", mensaje: "Son 25 estados y la tabla cabe en una hoja. La red se necesita cuando los estados no caben en una tabla." },
        { texto: "Evaluar con Monte Carlo la política actual.", error: "solo_evaluar", tema: "q", mensaje: "Con eso se sabe cuánto cuesta lo que se hace hoy, pero no cuál decisión es mejor." } ] },
  ];

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Retornos de un registro", tipo: "codigo", funcion: "retornos", tema: "montecarlo",
      enunciado: "Escriba la función que recibe la lista de costos de un episodio y el descuento <code>gamma</code>, y devuelve la lista con el retorno desde cada día, en el mismo orden de los costos. Recorra los costos del último al primero.",
      inicial: "def retornos(costos, gamma):\n    G = 0.0\n    salida = [0.0] * len(costos)\n    # Recorra los días del último al primero\n\n    return salida\n",
      prueba: `
def correcta(c, g):
    G, s = 0.0, [0.0] * len(c)
    for t in range(len(c) - 1, -1, -1):
        G = c[t] + g * G; s[t] = G
    return s
def adelante(c, g):
    G, s = 0.0, []
    for x in c:
        G = x + g * G; s.append(G)
    return s
errores = [
  ("sin_hacer", lambda c, g: [0.0] * len(c)),
  ("hacia_adelante", adelante),
  ("orden_inverso", lambda c, g: correcta(c, g)[::-1]),
  ("sin_descuento", lambda c, g: correcta(c, 1.0)),
  ("descuenta_hoy", lambda c, g: [g * x for x in correcta(c, g)]),
  ("solo_primero", lambda c, g: correcta(c, g)[0]),
]
casos = [([1, 1, 10, 10, 1], 0.8), ([3, 0, 16], 0.95), ([5], 0.9), ([2, 4, 6, 8], 0.5)]
def describir(c, g): return f"costos={c} y gamma={g}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "La lista sale en ceros. Falta recorrer los días y guardar el retorno de cada uno." },
        { id: "hacia_adelante", mensaje: "Recorrió los días del primero al último. Así cada número acumula los costos pasados, y el retorno suma los futuros." },
        { id: "orden_inverso", mensaje: "Los retornos están bien calculados, pero en el orden contrario. El primero de la lista corresponde al primer día." },
        { id: "sin_descuento", tema: "descuento", mensaje: "Falta multiplicar por gamma el retorno del día siguiente." },
        { id: "descuenta_hoy", tema: "descuento", mensaje: "Multiplicó por gamma también el costo del mismo día, que se paga completo." },
        { id: "solo_primero", mensaje: "Devuelve solo el retorno del primer día. Se pide la lista con el de todos." } ] },
    { id: "P2", titulo: "TD(0) sobre un registro", tipo: "codigo", funcion: "td0", tema: "td",
      enunciado: "Escriba TD(0) para evaluar una política. <code>registro</code> es una lista de transiciones <code>(s, costo, s2)</code>, en el orden en que ocurrieron, y <code>v</code> es un diccionario con la estimación inicial de cada estado. Use paso constante <code>alfa</code> y devuelva un diccionario nuevo, sin modificar el que recibe.",
      inicial: "def td0(registro, v, alfa, gamma):\n    v = dict(v)\n    for s, costo, s2 in registro:\n        # Calcule el objetivo y corrija v[s]\n        pass\n    return v\n",
      prueba: `
def _td(r, v, a, g, obj=lambda c, v, s, s2, g: c + g * v[s2], forma="bien", viejo=False):
    base = dict(v); v = dict(v)
    for s, c, s2 in r:
        o = obj(c, base if viejo else v, s, s2, g)
        if forma == "bien": v[s] += a * (o - v[s])
        elif forma == "reemplaza": v[s] = o
        elif forma == "signo": v[s] -= a * (o - v[s])
        elif forma == "sin_restar": v[s] += a * o
        elif forma == "siguiente": v[s2] += a * (o - v[s2])
    return v
correcta = _td
errores = [
  ("sin_hacer", lambda r, v, a, g: dict(v)),
  ("reemplaza", lambda r, v, a, g: _td(r, v, a, g, forma="reemplaza")),
  ("signo", lambda r, v, a, g: _td(r, v, a, g, forma="signo")),
  ("sin_restar", lambda r, v, a, g: _td(r, v, a, g, forma="sin_restar")),
  ("estado_siguiente", lambda r, v, a, g: _td(r, v, a, g, forma="siguiente")),
  ("sin_descuento", lambda r, v, a, g: _td(r, v, a, g, obj=lambda c, v, s, s2, g: c + v[s2])),
  ("solo_costo", lambda r, v, a, g: _td(r, v, a, g, obj=lambda c, v, s, s2, g: c)),
  ("tabla_inicial", lambda r, v, a, g: _td(r, v, a, g, viejo=True)),
]
R = [("T", 1, "T"), ("T", 1, "C"), ("C", 10, "C"), ("C", 10, "T"), ("T", 1, "C")]
casos = [(R, {"T": 0.0, "C": 0.0}, 0.5, 0.8), (R, {"T": 20.0, "C": 30.0}, 0.1, 0.8), ([("A", 4, "B"), ("B", 7, "A"), ("A", 2, "B")], {"A": 5.0, "B": 9.0}, 0.2, 0.9)]
def describir(r, v, a, g): return f"{len(r)} transiciones, v={v}, alfa={a} y gamma={g}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "La tabla sale igual a la inicial. Falta corregir v[s] con cada transición." },
        { id: "reemplaza", tema: "paso", mensaje: "Reemplaza la estimación por el objetivo. Falta usar alfa para corregir solo una parte de la diferencia." },
        { id: "signo", mensaje: "Corrige en el sentido contrario. A v[s] se le suma alfa por (objetivo − v[s])." },
        { id: "sin_restar", mensaje: "Suma alfa por el objetivo completo. Falta restar v[s] dentro del paréntesis." },
        { id: "estado_siguiente", mensaje: "Corrige el estado al que se llegó. La transición informa sobre el estado del que se salió." },
        { id: "sin_descuento", tema: "descuento", mensaje: "Falta multiplicar por gamma la estimación del estado siguiente." },
        { id: "solo_costo", mensaje: "El objetivo solo incluye el costo del día. Falta sumar gamma por la estimación del estado siguiente." },
        { id: "tabla_inicial", mensaje: "Calcula todos los objetivos con la tabla inicial. TD(0) usa la tabla ya corregida con las transiciones anteriores." } ] },
    { id: "P3", titulo: "Decisión ε-voraz", tipo: "codigo", funcion: "decidir", tema: "exploracion",
      enunciado: "Escriba la política ε-voraz. <code>fila</code> es un diccionario con el valor <em>q</em> de cada decisión factible, en costos. <code>x</code> es un número al azar entre 0 y 1. Si <code>x</code> es menor que <code>epsilon</code>, devuelva la decisión <code>sorteada</code>, que ya se escogió al azar. Si no, devuelva la de menor costo.",
      inicial: "def decidir(fila, epsilon, x, sorteada):\n    # Explorar con probabilidad epsilon\n\n    # Si no, la decisión de menor costo\n    return ...\n",
      prueba: `
def correcta(f, e, x, s): return s if x < e else min(f, key=f.get)
errores = [
  ("mayor_costo", lambda f, e, x, s: s if x < e else max(f, key=f.get)),
  ("al_reves", lambda f, e, x, s: s if x >= e else min(f, key=f.get)),
  ("siempre_voraz", lambda f, e, x, s: min(f, key=f.get)),
  ("siempre_azar", lambda f, e, x, s: s),
  ("devuelve_valor", lambda f, e, x, s: s if x < e else min(f.values())),
  ("menor_decision", lambda f, e, x, s: s if x < e else min(f)),
]
F = {0: 58.4, 1: 56.0, 2: 55.9, 3: 60.5}
casos = [(F, 0.1, 0.73, 0), (F, 0.1, 0.04, 3), ({"seguir": 26.0, "refuerzo": 25.0}, 0.3, 0.29, "seguir"), ({"seguir": 21.0, "refuerzo": 25.0}, 0.3, 0.9, "refuerzo"), (F, 0.0, 0.0, 1)]
def describir(f, e, x, s): return f"fila={f}, epsilon={e}, x={x} y sorteada={s!r}"
`,
      errores: [
        { id: "mayor_costo", tema: "q", mensaje: "Escoge la decisión de mayor valor. Aquí los valores son costos, y se busca el menor." },
        { id: "al_reves", mensaje: "Explora cuando debería ser voraz. Con epsilon = 0,1, solo el 10 % de los valores de x debe llevar a la decisión sorteada." },
        { id: "siempre_voraz", mensaje: "Nunca explora. Falta comparar x con epsilon." },
        { id: "siempre_azar", mensaje: "Siempre devuelve la decisión sorteada." },
        { id: "devuelve_valor", tema: "python", mensaje: "Devuelve el menor costo, y se pide la decisión que lo produce. Use min(fila, key=fila.get)." },
        { id: "menor_decision", tema: "python", mensaje: "min(fila) compara los nombres de las decisiones. Para comparar los costos, use key=fila.get." } ] },
    { id: "P4", titulo: "Actualización de Q-learning", tipo: "codigo", funcion: "actualizar", tema: "qlearning",
      enunciado: "Escriba la actualización de Q-learning para una transición. <code>q[s][a]</code> es el valor de la decisión <code>a</code> en el estado <code>s</code>. Devuelva solo el nuevo valor de <code>q[s][a]</code>.",
      inicial: "def actualizar(q, s, a, costo, s2, alfa, gamma):\n    objetivo = ...\n    return ...\n",
      prueba: `
def _u(q, s, a, c, s2, al, g, fut=None, m=lambda x: x):
    f = min(q[s2].values()) if fut is None else fut(q, s, a, s2)
    return q[s][a] + al * (c + g * f - q[s][a])
def correcta(q, s, a, c, s2, al, g): return _u(q, s, a, c, s2, al, g)
errores = [
  ("maximo", lambda q, s, a, c, s2, al, g: _u(q, s, a, c, s2, al, g, lambda q, s, a, s2: max(q[s2].values()))),
  ("fila_actual", lambda q, s, a, c, s2, al, g: _u(q, s, a, c, s2, al, g, lambda q, s, a, s2: min(q[s].values()))),
  ("misma_decision", lambda q, s, a, c, s2, al, g: _u(q, s, a, c, s2, al, g, lambda q, s, a, s2: q[s2].get(a, min(q[s2].values())))),
  ("promedio", lambda q, s, a, c, s2, al, g: _u(q, s, a, c, s2, al, g, lambda q, s, a, s2: sum(q[s2].values()) / len(q[s2]))),
  ("sin_descuento", lambda q, s, a, c, s2, al, g: _u(q, s, a, c, s2, al, 1.0)),
  ("solo_objetivo", lambda q, s, a, c, s2, al, g: c + g * min(q[s2].values())),
  ("sin_costo", lambda q, s, a, c, s2, al, g: _u(q, s, a, 0, s2, al, g)),
]
Q = {"B": {"producir": 6.0, "mantener": 8.0}, "D": {"producir": 12.0, "mantener": 9.0}}
R = {"baja": {"nada": 20.0, "pedir": 14.0, "urgente": 26.0}, "alta": {"nada": 5.0, "pedir": 9.0, "urgente": 17.0}}
casos = [(R, "alta", "nada", 2, "baja", 0.2, 0.9), (Q, "B", "producir", 1, "D", 0.5, 0.9), (Q, "D", "mantener", 5, "B", 0.2, 0.9), (Q, "D", "producir", 10, "D", 0.1, 0.8)]
def describir(q, s, a, c, s2, al, g): return f"q={q}, s={s!r}, a={a!r}, costo={c}, s2={s2!r}, alfa={al} y gamma={g}"
`,
      errores: [
        { id: "maximo", mensaje: "Usa el mayor valor de la fila siguiente. Los valores son costos, así que se toma el menor." },
        { id: "fila_actual", mensaje: "Busca el mínimo en la fila de s. El futuro empieza en s2." },
        { id: "misma_decision", mensaje: "Usa en s2 la misma decisión que se tomó en s. Se toma la de menor valor en s2, cualquiera que sea." },
        { id: "promedio", mensaje: "Promedia la fila de s2. Eso evalúa la política que decide al azar. Q-learning usa el mínimo." },
        { id: "sin_descuento", tema: "descuento", mensaje: "Falta multiplicar por gamma el valor de s2." },
        { id: "solo_objetivo", tema: "paso", mensaje: "Devuelve el objetivo. Falta sumar a q[s][a] solo una fracción alfa de la diferencia." },
        { id: "sin_costo", mensaje: "Falta el costo del día en el objetivo." } ] },
    { id: "P5", titulo: "Q-learning con paso decreciente", tipo: "codigo", funcion: "q_learning", tema: "qlearning",
      enunciado: "Complete Q-learning para una lista de transiciones <code>(s, a, costo, s2)</code> que ya ocurrieron. La tabla <code>q</code> trae los valores iniciales. El paso de cada par (<em>s</em>, <em>a</em>) es 1/<em>n</em><sup>0,6</sup>, donde <em>n</em> cuenta las veces que se ha observado ese par, incluida la actual. Devuelva la pareja <code>(q, politica)</code>, donde <code>politica</code> tiene la decisión de menor costo de cada estado.",
      ayuda: `from copy import deepcopy
`,
      inicial: "def q_learning(transiciones, q, gamma):\n    q = deepcopy(q)\n    visitas = {}\n    for s, a, costo, s2 in transiciones:\n        # 1. Cuente la visita al par (s, a) y calcule el paso\n        # 2. Corrija q[s][a]\n        pass\n    politica = {}\n    return q, politica\n",
      prueba: `
from copy import deepcopy
def _q(tr, q, g, w=0.6, llave=lambda s, a: (s, a), antes=False, eleg=min, sarsa=False, vacia=False, tiempo=False):
    q, n = deepcopy(q), {}
    for t, (s, a, c, s2) in enumerate(tr):
        k = llave(s, a); n[k] = n.get(k, 0) + 1
        al = 1 / (t + 1 if tiempo else n[k]) ** w
        f = q[tr[t + 1][0]][tr[t + 1][1]] if sarsa and t + 1 < len(tr) else min(q[s2].values())
        q[s][a] += al * (c + g * f - q[s][a])
    return q, ({} if vacia else {s: eleg(q[s], key=q[s].get) for s in q})
def correcta(tr, q, g): return _q(tr, q, g)
errores = [
  ("sin_hacer", lambda tr, q, g: (deepcopy(q), {})),
  ("sin_politica", lambda tr, q, g: _q(tr, q, g, vacia=True)),
  ("politica_mayor", lambda tr, q, g: _q(tr, q, g, eleg=max)),
  ("cuenta_dias", lambda tr, q, g: _q(tr, q, g, tiempo=True)),
  ("cuenta_estados", lambda tr, q, g: _q(tr, q, g, llave=lambda s, a: s)),
  ("paso_1n", lambda tr, q, g: _q(tr, q, g, w=1.0)),
  ("paso_constante", lambda tr, q, g: _q(tr, q, g, w=0.0)),
  ("sarsa", lambda tr, q, g: _q(tr, q, g, sarsa=True)),
]
Q0 = {"T": {"seguir": 0.0}, "C": {"seguir": 0.0, "refuerzo": 0.0}}
A = [("C", "seguir", 10, "C"), ("C", "refuerzo", 13, "T"), ("T", "seguir", 1, "C"), ("C", "seguir", 10, "T"), ("T", "seguir", 1, "T"), ("T", "seguir", 1, "C"), ("C", "seguir", 10, "C"), ("C", "refuerzo", 13, "T"), ("T", "seguir", 1, "T")]
Q1 = {"B": {"producir": 6.0, "mantener": 8.0}, "D": {"producir": 12.0, "mantener": 8.0}}
B = [("B", "producir", 0, "D"), ("D", "producir", 10, "D"), ("D", "mantener", 7, "B"), ("B", "producir", 0, "B"), ("B", "mantener", 7, "B"), ("B", "producir", 0, "D"), ("D", "producir", 10, "D")]
casos = [(A, Q0, 0.8), (B, Q1, 0.9)]
def describir(tr, q, g): return f"{len(tr)} transiciones, q={q} y gamma={g}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "La tabla sale igual y la política está vacía. Falta corregir q dentro del ciclo." },
        { id: "sin_politica", tema: "q", mensaje: "La tabla está bien. Falta llenar politica con la decisión de menor costo de cada estado." },
        { id: "politica_mayor", tema: "q", mensaje: "La tabla está bien, pero la política escoge la decisión de mayor costo." },
        { id: "cuenta_dias", tema: "convergencia", mensaje: "El paso disminuye con los días transcurridos. Tiene que disminuir con las visitas a cada par, porque un par poco visitado todavía necesita correcciones grandes." },
        { id: "cuenta_estados", tema: "convergencia", mensaje: "Cuenta las visitas al estado. Se cuentan las visitas al par de estado y decisión." },
        { id: "paso_1n", tema: "paso", mensaje: "Usa el paso 1/n. Se pide 1/n elevado a 0,6." },
        { id: "paso_constante", tema: "paso", mensaje: "Con paso 1 cada valor se reemplaza por el último objetivo observado. El paso tiene que disminuir con las visitas." },
        { id: "sarsa", tema: "sarsa", mensaje: "Usa la decisión que se tomó en el paso siguiente, como SARSA. Q-learning usa el menor valor de la fila de s2." } ] },
  ];

  const api = { id: "s02", titulo: "Semana 2 · Monte Carlo y Q-learning", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se decide qué datos hacen falta, se calculan las actualizaciones y se leen los resultados de un entrenamiento. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Python se ejecuta en su navegador, sin instalar nada. La primera vez tarda unos segundos en cargar.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s02 = api;
})(typeof window !== "undefined" ? window : globalThis);
