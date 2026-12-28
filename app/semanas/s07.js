// Ejercicios de la semana 7. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s07/capitulo.html", LEC = "../semanas/s07/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    politica: ["Política con probabilidades", CAP + "#politica"],
    gradiente: ["Gradiente de la política", CAP + "#gradiente"],
    referencia: ["Costo de referencia", CAP + "#referencia"],
    critico: ["Actor y crítico", CAP + "#actor-critico"],
    ppo: ["PPO", CAP + "#ppo"],
    forma: ["Forma de la decisión", CAP + "#forma-decision"],
    continua: ["Decisión continua", CAP + "#continua"],
    sac: ["SAC", CAP + "#sac"],
    comparacion: ["Comparación de los tres algoritmos", CAP + "#comparacion"],
    ajustes: ["Ajustes que más importan", CAP + "#ajustes"],
    limites: ["Requisitos y límites", CAP + "#limites"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Ley del efecto", tipo: "opcion", tema: "lectura",
      enunciado: "¿Qué ajusta un método que sigue la ley del efecto?",
      opciones: [
        { texto: "El costo estimado de cada decisión, y después toma la de menor costo.", error: "valor", mensaje: "Eso hacen Q-learning y DQN. La ley del efecto no necesita estimar cuánto vale cada respuesta." },
        { texto: "La probabilidad de cada decisión, según el resultado que dio.", ok: true },
        { texto: "Las probabilidades con que el sistema cambia de estado.", error: "modelo", mensaje: "El método no estima cómo funciona el sistema. Cambia la frecuencia con que se toma cada decisión." } ] },
    { id: "L2", titulo: "Costo de referencia", tipo: "opcion", tema: "lectura",
      enunciado: "En el ejemplo de la lectura, el cambio promedio de θ es 0,5 con la referencia de 5 y también sin referencia. ¿Para qué sirve entonces?",
      opciones: [
        { texto: "Para que el cambio de cada día se parezca más al promedio, y se necesiten menos días.", ok: true },
        { texto: "Para que θ aumente más rápido en promedio.", error: "promedio", mensaje: "El promedio es el mismo. Lo que cambia es la variación de un día a otro." },
        { texto: "Para que la política encuentre una decisión distinta.", error: "otra", mensaje: "Las dos versiones favorecen la misma decisión, porque el cambio promedio es igual." } ] },
    { id: "L3", titulo: "Actor y crítico", tipo: "opcion", tema: "lectura",
      enunciado: "En el programa de la vara en equilibrio, ¿qué hacía la segunda parte, la que hoy se llama crítico?",
      opciones: [
        { texto: "Escogía el empujón cuando la primera parte tenía dudas.", error: "decide", mensaje: "El crítico no decide. La decisión siempre es del actor." },
        { texto: "Revisaba al final de cada intento qué empujón causó la caída.", error: "final", mensaje: "No espera al final. En cada instante compara lo que predecía antes con lo que predice ahora." },
        { texto: "Predecía qué tan cerca estaba la caída, y con eso le decía al actor en cada instante si la situación mejoró.", ok: true } ] },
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

  const metodos = { dqn: "DQN", ppo: "PPO", sac: "SAC", exacto: "Programación dinámica" };
  const pistasM = {
    dqn: "piense en pocas decisiones que se pueden comparar una por una, y en datos que conviene usar varias veces.",
    ppo: "piense en si las decisiones son varias a la vez o de tipos distintos, y si simular más días casi no cuesta.",
    sac: "piense en si la decisión es una cantidad continua y si cada dato es costoso.",
    exacto: "piense en cuántos estados hay y si las probabilidades se conocen.",
  };
  const partes = { referencia: "Costo de referencia", recorte: "Recorte de la razón", entropia: "Entropía", dos: "Dos críticos", memoria: "Memoria de repetición" };
  const pistasP = {
    referencia: "piense en qué reduce la variación del gradiente sin cambiar su promedio.",
    recorte: "piense en qué limita cuánto cambia la política con los mismos datos.",
    entropia: "piense en qué mantiene repartidas las probabilidades.",
    dos: "piense en qué corrige un crítico que subestima algunos costos.",
    memoria: "piense en qué permite usar datos de políticas anteriores.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Algoritmo para cada problema", tipo: "clasificar", tema: "limites", categorias: metodos, pistas: pistasM,
      enunciado: "Diga con qué algoritmo empezaría en cada problema.",
      elementos: [
        { texto: "Fijar cada cinco minutos el caudal de una bomba, entre 0 y 300 litros por segundo, con un simulador hidráulico lento", es: "sac" },
        { texto: "Decidir si una máquina sigue, se revisa o se cambia. El simulador es rápido y el estado son 12 sensores", es: "dqn" },
        { texto: "Fijar a la vez el nivel de inventario de 80 productos, con un simulador que hace mil días por segundo", es: "ppo" },
        { texto: "Decidir cuántos camiones salen, de 0 a 5, con 40 estados y probabilidades conocidas", es: "exacto" },
        { texto: "Escoger la fracción de la cartera que se deja en efectivo. Cada simulación de mercado tarda un minuto", es: "sac" },
        { texto: "Escoger ruta, proveedor y cantidad en la misma decisión, con simulación casi gratis", es: "ppo" } ] },
    { id: "M2", titulo: "Función de cada parte", tipo: "clasificar", tema: "sac", categorias: partes, pistas: pistasP,
      enunciado: "Diga qué parte de PPO o de SAC responde a cada observación.",
      elementos: [
        { texto: "A los pocos días una decisión tiene probabilidad 1 y las demás no se vuelven a probar", es: "entropia" },
        { texto: "Todos los costos son positivos, y la decisión tomada pierde probabilidad aunque sea buena", es: "referencia" },
        { texto: "Al repetir ocho veces los mismos datos, la política termina muy lejos de la que los generó", es: "recorte" },
        { texto: "El actor prefiere una cantidad que, al simularla, cuesta mucho más de lo que decía la red", es: "dos" },
        { texto: "Cada transición cuesta un minuto de simulación y se usa una sola vez", es: "memoria" } ] },
    { id: "M3", titulo: "Gradiente con dos decisiones", tipo: "numero", tema: "gradiente", tolerancia: 0.006,
      datos: g => { for (;;) { const x = { p: g.uno([.2, .3, .4, .6, .7, .8]), a: g.entero(4, 20), b: g.entero(4, 20), r: g.entero(5, 15) }; if (Math.abs(x.a - x.b) > 2 && x.r !== x.a && x.r !== x.b) return x; } },
      enunciado: d => `La política toma la decisión A con probabilidad p = 1/(1 + e<sup>−θ</sup>) = ${con(d.p)} y la B con probabilidad ${con(redondo(1 - d.p))}. A cuesta ${d.a} y B cuesta ${d.b}. La referencia es ${d.r}. Calcule (costo − referencia) por la derivada del logaritmo de la probabilidad, cuando se toma A y cuando se toma B, y el gradiente promedio.`,
      casillas: ["Si se toma A", "Si se toma B", "Promedio"],
      solucion: d => { const x = (d.a - d.r) * (1 - d.p), y = -(d.b - d.r) * d.p; return [redondo(x), redondo(y), redondo(d.p * x + (1 - d.p) * y)]; },
      errores: [
        { id: "signo_b", valor: d => { const x = (d.a - d.r) * (1 - d.p), y = (d.b - d.r) * d.p; return [redondo(x), redondo(y), redondo(d.p * x + (1 - d.p) * y)]; }, mensaje: "La derivada de ln(1 − p) respecto de θ es −p. Falta el signo en la decisión B." },
        { id: "sin_ponderar", valor: d => { const x = (d.a - d.r) * (1 - d.p), y = -(d.b - d.r) * d.p; return [redondo(x), redondo(y), redondo((x + y) / 2)]; }, mensaje: "Los dos primeros son correctos. El promedio se pondera con las probabilidades de cada decisión, que no son iguales." },
        { id: "derivadas_cambiadas", valor: d => { const x = (d.a - d.r) * d.p, y = -(d.b - d.r) * (1 - d.p); return [redondo(x), redondo(y), redondo(d.p * x + (1 - d.p) * y)]; }, mensaje: "Intercambió las derivadas. La de ln p es 1 − p, y la de ln(1 − p) es −p." },
        { id: "sin_referencia", tema: "referencia", valor: d => { const x = d.a * (1 - d.p), y = -d.b * d.p; return [redondo(x), redondo(y), redondo(d.p * x + (1 - d.p) * y)]; }, mensaje: "El promedio es correcto, porque la referencia no lo cambia. A los dos primeros les falta restar la referencia." } ],
      general: "Si se toma A es (costo de A − referencia)(1 − p). Si se toma B es −(costo de B − referencia)p. El promedio se pondera con p y 1 − p." },
    { id: "M4", titulo: "Ventaja de dos días", tipo: "numero", tema: "critico", tolerancia: 0.011,
      datos: g => ({ c: [g.entero(1, 9), g.entero(8, 24)], v: [g.entero(40, 60), g.entero(40, 60), g.entero(40, 60)], l: g.uno([.5, .8]) }),
      enunciado: d => `Dos días cuestan ${d.c[0]} y ${d.c[1]}. El crítico valora los tres estados seguidos en ${d.v.join(", ")}. El descuento es 0,9 y λ = ${con(d.l)}. Los costos del tercer día en adelante no se observaron. Calcule δ₀, δ₁ y la ventaja estimada del primer día.`,
      casillas: ["δ₀", "δ₁", "Ventaja del día 0"],
      solucion: d => { const a = d.c[0] + .9 * d.v[1] - d.v[0], b = d.c[1] + .9 * d.v[2] - d.v[1]; return [redondo(a), redondo(b), redondo(a + .9 * d.l * b)]; },
      errores: [
        { id: "sin_descuento", valor: d => { const a = d.c[0] + d.v[1] - d.v[0], b = d.c[1] + d.v[2] - d.v[1]; return [redondo(a), redondo(b), redondo(a + .9 * d.l * b)]; }, mensaje: "Falta descontar el valor del estado siguiente dentro de cada δ." },
        { id: "solo_lambda", valor: d => { const a = d.c[0] + .9 * d.v[1] - d.v[0], b = d.c[1] + .9 * d.v[2] - d.v[1]; return [redondo(a), redondo(b), redondo(a + d.l * b)]; }, mensaje: "Las dos δ son correctas. El segundo día se multiplica por γλ, y solo usó λ." },
        { id: "suma", valor: d => { const a = d.c[0] + .9 * d.v[1] - d.v[0], b = d.c[1] + .9 * d.v[2] - d.v[1]; return [redondo(a), redondo(b), redondo(a + b)]; }, mensaje: "Las dos δ son correctas. Al sumarlas falta multiplicar la segunda por γλ." },
        { id: "signo", valor: d => { const a = d.v[0] - d.c[0] - .9 * d.v[1], b = d.v[1] - d.c[1] - .9 * d.v[2]; return [redondo(a), redondo(b), redondo(a + .9 * d.l * b)]; }, mensaje: "El signo está al contrario. δ es el costo más el valor descontado de mañana, menos el valor de hoy. Sale positiva cuando el día resultó peor de lo esperado." } ],
      general: "δ₀ = c₀ + 0,9v₁ − v₀, δ₁ = c₁ + 0,9v₂ − v₁, y la ventaja es δ₀ + 0,9λδ₁." },
    { id: "M5", titulo: "Pérdida de PPO", tipo: "numero", tema: "ppo", tolerancia: 0.006,
      datos: g => { for (;;) { const x = { a: g.uno([.2, .25, .4, .5]), n: g.uno([.1, .3, .35, .45, .6, .7]), v: g.uno([-6, -4, -2, 2, 4, 6]) }; const r = x.n / x.a; if (Math.abs(r - 1) > .22 && r < 2.6) return x; } },
      enunciado: d => `Cuando se tomó una decisión tenía probabilidad ${con(d.a)}. Con la política actual tiene ${con(d.n)}. Su ventaja estimada es ${con(d.v)}, en costos. Con ε = 0,2, calcule la razón y la pérdida de PPO.`,
      casillas: ["Razón", "Pérdida"],
      solucion: d => { const r = d.n / d.a; return [redondo(r), redondo(Math.max(r * d.v, Math.min(Math.max(r, .8), 1.2) * d.v))]; },
      errores: [
        { id: "sin_recorte", valor: d => { const r = d.n / d.a; return [redondo(r), redondo(r * d.v)]; }, mensaje: "La razón es correcta. Falta comparar con la versión recortada, que en este caso es mayor. Con costos se toma el mayor de los dos valores." },
        { id: "inversa", valor: d => { const r = d.a / d.n; return [redondo(r), redondo(Math.max(r * d.v, Math.min(Math.max(r, .8), 1.2) * d.v))]; }, mensaje: "La razón está invertida. Es la probabilidad actual sobre la que tenía cuando se tomó la decisión." } ],
      general: "La razón es la probabilidad actual entre la anterior. La pérdida es el mayor entre razón por ventaja y razón recortada a [0,8; 1,2] por ventaja." },
    { id: "M6", titulo: "Probabilidades con decisiones no factibles", tipo: "numero", tema: "politica", tolerancia: 0.006,
      datos: g => { for (;;) { const e = Array.from({ length: 4 }, () => g.entero(1, 9)); if (new Set(e).size === 4) return { e }; } },
      enunciado: d => `La red del actor da cuatro salidas, y sus exponenciales e<sup>z</sup> son ${d.e.join(", ")} para admitir a 0, 1, 2 y 3 pacientes. Hoy solo hay dos en lista. Calcule la probabilidad de admitir a 0, a 1 y a 2.`,
      casillas: ["Admitir a 0", "Admitir a 1", "Admitir a 2"],
      solucion: d => { const s = d.e[0] + d.e[1] + d.e[2]; return d.e.slice(0, 3).map(x => redondo(x / s)); },
      errores: [
        { id: "todas", valor: d => { const s = d.e.reduce((a, b) => a + b, 0); return d.e.slice(0, 3).map(x => redondo(x / s)); }, mensaje: "Incluyó en la suma la decisión de admitir a 3, que hoy no es posible. Las tres probabilidades deben sumar 1." },
        { id: "repartida", valor: d => { const s = d.e.reduce((a, b) => a + b, 0), t = d.e[3] / s / 3; return d.e.slice(0, 3).map(x => redondo(x / s + t)); }, mensaje: "Repartió por igual la probabilidad de la decisión no factible. Al quitarla de la suma, las demás crecen en proporción a su valor." } ],
      general: "Cada exponencial se divide entre la suma de las tres factibles." },
    { id: "M7", titulo: "Camas libres a partir de una fracción", tipo: "numero", tema: "continua", tolerancia: 0.006,
      datos: g => ({ T: g.uno([20, 30, 40]), u: g.uno([-.7, -.6, -.4, -.3, .1, .3]), k: g.uno([.25, .5]) }),
      enunciado: d => `El actor de SAC da u = ${con(d.u)}, un número entre −1 y 1. La fracción es (u + 1)/2, y se aplica a ${d.k === .5 ? "la mitad" : "la cuarta parte"} de las ${d.T} camas. Calcule cuántas camas quedan libres en promedio, y la probabilidad de dejar el entero siguiente si se escoge al azar entre los dos enteros vecinos para conservar ese promedio.`,
      casillas: ["Camas libres en promedio", "Probabilidad del entero mayor"],
      solucion: d => { const x = redondo((d.u + 1) / 2 * d.k * d.T); return [x, redondo(x - Math.floor(x + 1e-9))]; },
      errores: [
        { id: "todas", valor: d => { const x = redondo((d.u + 1) / 2 * d.T); return [x, redondo(x - Math.floor(x + 1e-9))]; }, mensaje: "Aplicó la fracción a todas las camas. Se aplica solo a la parte que indica el enunciado." },
        { id: "sin_pasar", valor: d => { const x = redondo(Math.abs(d.u) * d.k * d.T); return [x, redondo(x - Math.floor(x + 1e-9))]; }, mensaje: "Usó u como si fuera la fracción. Primero se pasa de [−1, 1] a [0, 1] con (u + 1)/2." },
        { id: "complemento", valor: d => { const x = redondo((d.u + 1) / 2 * d.k * d.T); return [x, redondo(1 - (x - Math.floor(x + 1e-9)))]; }, mensaje: "El promedio es correcto. Esa es la probabilidad del entero menor. Con 3,4 camas, el 4 tiene probabilidad 0,4." } ],
      general: "La fracción (u + 1)/2 se multiplica por las camas que le corresponden. La probabilidad del entero mayor es la parte decimal." },
    { id: "M8", titulo: "Entrenamiento que se detiene", tipo: "opcion", tema: "ajustes",
      enunciado: `PPO decide a cuál de seis bodegas se envía cada pedido.${tabla(["Ronda", "Costo por pedido", "Entropía", "Razones recortadas"], [["1", "18,0", "1,79", "0 %"], ["10", "15,1", "0,21", "61 %"], ["50", "15,0", "0,01", "3 %"], ["200", "15,0", "0,00", "1 %"]])}La regla de la bodega más cercana cuesta 12. ¿Qué ocurrió y qué se cambia primero?`,
      opciones: [
        { texto: "Faltan rondas. Se entrena hasta 1.000.", error: "rondas", mensaje: "Desde la ronda 50 la entropía es casi cero. La política toma siempre la misma decisión en cada estado, no hay variación entre decisiones y el gradiente desaparece. Más rondas no cambian nada." },
        { texto: "La política se concentró muy pronto en unas decisiones. Se aumenta el peso de la entropía o se reduce la tasa de aprendizaje.", ok: true },
        { texto: "El recorte impide que la política mejore. Se quita.", error: "recorte", tema: "ppo", mensaje: "En la ronda 10 se recorta el 61 % de las razones, es decir, la política está cambiando demasiado rápido. Quitar el recorte permite cambios todavía mayores." },
        { texto: "El problema es muy difícil y hace falta una red más grande.", error: "red", mensaje: "La entropía cayó de 1,79 a 0,21 en diez rondas. Antes de cambiar la red conviene corregir la exploración, que es la causa visible." } ] },
    { id: "M9", titulo: "Escoger entre tres algoritmos", tipo: "opcion", tema: "comparacion",
      enunciado: `Una empresa de acueducto entrenó tres algoritmos con diez semillas. Su simulador tarda un segundo por día.${tabla(["Algoritmo", "Días simulados", "Costo por día", "Intervalo del 95 %"], [["PPO", "600.000", "41", "40 a 42"], ["SAC", "50.000", "42", "41 a 43"], ["DQN con 5 niveles", "50.000", "47", "45 a 49"]])}La regla actual cuesta 50. Cada mes cambian las tarifas de energía y hay que volver a entrenar. ¿Qué recomendaría?`,
      opciones: [
        { texto: "PPO, porque tiene el menor costo.", error: "menor", mensaje: "Los intervalos de PPO y de SAC se cruzan. Además, 600.000 segundos son siete días de simulación por semilla, y hay que repetirlos cada mes." },
        { texto: "SAC. Su costo no se distingue del de PPO y necesita doce veces menos simulación.", ok: true },
        { texto: "DQN, porque es el más sencillo de explicar.", error: "dqn", mensaje: "Es peor que los otros dos, con intervalos que no se cruzan. Los cinco niveles limitan lo que se puede decidir. Que la política se pueda explicar se trabaja después, sobre la mejor." },
        { texto: "Ninguno, hasta entrenar los tres con los mismos días.", error: "iguales", mensaje: "Igualar los días sirve para estudiar los algoritmos. Para decidir importa lo que cuesta llegar a cada resultado, y eso ya está en la tabla." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Probabilidades de las decisiones factibles", tipo: "codigo", funcion: "probabilidades", tema: "politica",
      enunciado: "<code>z</code> tiene una salida de la red por decisión. Solo son factibles las primeras <code>cuantas</code>. Devuelva la lista completa de probabilidades, con cero en las no factibles. Puede usar <code>math.exp</code>.",
      inicial: "import math\n\ndef probabilidades(z, cuantas):\n    return ...\n",
      prueba: `
import math
def _p(z, n): s = sum(math.exp(x) for x in z[:n]); return [math.exp(x) / s for x in z[:n]]
def correcta(z, n): return _p(z, n) + [0.0] * (len(z) - n)
def _t(z, n): s = sum(math.exp(x) for x in z); return [math.exp(x) / s if i < n else 0.0 for i, x in enumerate(z)]
errores = [
  ("suma_todas", _t),
  ("sin_factibles", lambda z, n: _p(z, len(z))),
  ("cortas", lambda z, n: _p(z, n)),
  ("sin_exponencial", lambda z, n: [x / sum(z[:n]) for x in z[:n]] + [0.0] * (len(z) - n)),
  ("sin_dividir", lambda z, n: [math.exp(x) for x in z[:n]] + [0.0] * (len(z) - n)),
  ("signo", lambda z, n: _p([-x for x in z], n) + [0.0] * (len(z) - n)),
]
casos = [([0.5, 1.5, -1.0, 2.0], 3), ([1.0, 2.0, 3.0], 2), ([0.2, -0.3, 0.8, 1.1, 0.4], 4)]
def describir(z, n): return f"z={z} y cuantas={n}"
`,
      errores: [
        { id: "suma_todas", mensaje: "La suma incluye las decisiones no factibles, y las probabilidades no suman 1." },
        { id: "sin_factibles", mensaje: "Da probabilidad a decisiones que hoy no se pueden tomar." },
        { id: "cortas", tema: "python", mensaje: "Las probabilidades son correctas, y faltan los ceros de las decisiones no factibles al final." },
        { id: "sin_exponencial", mensaje: "Divide las salidas entre su suma. Las salidas pueden ser negativas, y por eso se usa la exponencial." },
        { id: "sin_dividir", mensaje: "Falta dividir entre la suma de las exponenciales." },
        { id: "signo", mensaje: "El signo está al contrario. La salida mayor debe tener la mayor probabilidad." } ] },
    { id: "P2", titulo: "Corrección de θ con referencia", tipo: "codigo", funcion: "corregir", tema: "referencia",
      enunciado: "La política toma la decisión A con probabilidad p = 1/(1 + e<sup>−θ</sup>), y si no, la B. Dado que se tomó <code>decision</code>, <code>\"A\"</code> o <code>\"B\"</code>, con cierto <code>costo</code>, devuelva el nuevo θ después de un paso de descenso de tamaño <code>alfa</code>.",
      inicial: "import math\n\ndef corregir(theta, decision, costo, referencia, alfa):\n    p = 1 / (1 + math.exp(-theta))\n    return ...\n",
      prueba: `
import math
def _p(t): return 1 / (1 + math.exp(-t))
def _g(t, d): return 1 - _p(t) if d == "A" else -_p(t)
def correcta(t, d, c, b, a): return t - a * (c - b) * _g(t, d)
errores = [
  ("ascenso", lambda t, d, c, b, a: t + a * (c - b) * _g(t, d)),
  ("sin_referencia", lambda t, d, c, b, a: t - a * c * _g(t, d)),
  ("signo_b", lambda t, d, c, b, a: t - a * (c - b) * abs(_g(t, d))),
  ("derivadas", lambda t, d, c, b, a: t - a * (c - b) * (_p(t) if d == "A" else _p(t) - 1)),
  ("solo_cambio", lambda t, d, c, b, a: -a * (c - b) * _g(t, d)),
  ("sin_decision", lambda t, d, c, b, a: t - a * (c - b) * (1 - _p(t))),
]
casos = [(0.0, "A", 4, 5, 0.1), (0.0, "B", 6, 5, 0.1), (1.0, "A", 10, 6, 0.2), (-0.5, "B", 5, 9, 0.5), (2.0, "B", 12, 7, 0.1)]
def describir(t, d, c, b, a): return f"theta={t}, decision={d!r}, costo={c}, referencia={b} y alfa={a}"
`,
      errores: [
        { id: "ascenso", mensaje: "Suma el gradiente. Con costos se resta, para que las decisiones costosas pierdan probabilidad." },
        { id: "sin_referencia", mensaje: "Falta restar la referencia al costo." },
        { id: "signo_b", mensaje: "La derivada de ln(1 − p) es −p. Cuando se toma B el signo cambia." },
        { id: "derivadas", tema: "gradiente", mensaje: "Las derivadas están intercambiadas. La de ln p es 1 − p, y la de ln(1 − p) es −p." },
        { id: "solo_cambio", mensaje: "Devuelve solo el cambio. Falta sumarlo a θ." },
        { id: "sin_decision", mensaje: "Usa la misma derivada para las dos decisiones. Depende de cuál se tomó." } ] },
    { id: "P3", titulo: "Ventajas con λ", tipo: "codigo", funcion: "ventajas", tema: "critico",
      enunciado: "<code>costos</code> tiene T días y <code>v</code> tiene los T + 1 valores del crítico. Devuelva la lista de ventajas estimadas, calculadas del último día al primero.",
      inicial: "def ventajas(costos, v, gamma, lam):\n    A = [0.0] * len(costos)\n    acumulado = 0.0\n    for t in reversed(range(len(costos))):\n        ...\n    return A\n",
      prueba: `
def _a(c, v, g, l, k=None):
    A, s = [0.0] * len(c), 0.0
    for t in reversed(range(len(c))):
        s = c[t] + g * v[t + 1] - v[t] + (g * l if k is None else k) * s
        A[t] = s
    return A
def correcta(c, v, g, l): return _a(c, v, g, l)
errores = [
  ("solo_delta", lambda c, v, g, l: _a(c, v, g, l, 0.0)),
  ("solo_lambda", lambda c, v, g, l: _a(c, v, g, l, l)),
  ("solo_gamma", lambda c, v, g, l: _a(c, v, g, l, g)),
  ("sin_descuento", lambda c, v, g, l: _a(c, v, 1.0, l, g * l)),
  ("signo", lambda c, v, g, l: [-x for x in _a(c, v, g, l)]),
  ("sin_restar", lambda c, v, g, l: [x + y for x, y in zip(_a(c, v, g, l), v)]),
  ("al_reves", lambda c, v, g, l: _a(c, v, g, l)[::-1]),
]
casos = [([4, 12], [90, 88, 95], 0.95, 0.9), ([1, 0, 15, 2], [40, 42, 50, 38, 41], 0.9, 0.5), ([3.0], [20.0, 18.0], 0.9, 0.8)]
def describir(c, v, g, l): return f"costos={c}, v={v}, gamma={g} y lam={l}"
`,
      errores: [
        { id: "solo_delta", mensaje: "Devuelve la δ de cada día. Falta sumar γλ por la ventaja del día siguiente." },
        { id: "solo_lambda", mensaje: "Multiplica lo acumulado por λ. Es γλ." },
        { id: "solo_gamma", mensaje: "Multiplica lo acumulado por γ. Es γλ." },
        { id: "sin_descuento", mensaje: "Falta descontar el valor del estado siguiente dentro de δ." },
        { id: "signo", mensaje: "El signo está al contrario. La ventaja es positiva cuando el día resultó más costoso de lo esperado." },
        { id: "sin_restar", mensaje: "Falta restar el valor del estado de hoy. Lo que devuelve es el objetivo del crítico." },
        { id: "al_reves", tema: "python", mensaje: "Los valores están en orden contrario. El primero de la lista es el del primer día." } ] },
    { id: "P4", titulo: "Pérdida de PPO en un grupo", tipo: "codigo", funcion: "perdida_ppo", tema: "ppo",
      enunciado: "Reciba las probabilidades actuales y anteriores de las decisiones que se tomaron, y sus ventajas en costos. Devuelva el promedio de la pérdida de PPO.",
      inicial: "def perdida_ppo(ahora, antes, ventaja, eps):\n    return ...\n",
      prueba: `
def _l(n, a, v, e, f=max, rec=True):
    t = 0.0
    for x, y, z in zip(n, a, v):
        r = x / y; k = min(max(r, 1 - e), 1 + e)
        t += f(r * z, k * z) if rec else r * z
    return t / len(v)
def correcta(n, a, v, e): return _l(n, a, v, e)
errores = [
  ("minimo", lambda n, a, v, e: _l(n, a, v, e, min)),
  ("sin_recorte", lambda n, a, v, e: _l(n, a, v, e, rec=False)),
  ("siempre_recortada", lambda n, a, v, e: _l(n, a, v, e, lambda x, y: y)),
  ("inversa", lambda n, a, v, e: _l(a, n, v, e)),
  ("suma", lambda n, a, v, e: _l(n, a, v, e) * len(v)),
  ("diferencia", lambda n, a, v, e: sum(max((x - y) * z, min(max(x - y, -e), e) * z) for x, y, z in zip(n, a, v)) / len(v)),
]
casos = [([0.6, 0.2, 0.5], [0.4, 0.4, 0.5], [-3, 2, 1], 0.2), ([0.3, 0.9], [0.2, 0.5], [2, -1], 0.2), ([0.1, 0.7, 0.4, 0.3], [0.3, 0.5, 0.2, 0.4], [-2, 4, -5, 3], 0.1)]
def describir(n, a, v, e): return f"ahora={n}, antes={a}, ventaja={v} y eps={e}"
`,
      errores: [
        { id: "minimo", mensaje: "Usa el mínimo, que corresponde a la versión con recompensas. Con costos se toma el máximo." },
        { id: "sin_recorte", mensaje: "Falta comparar con la razón recortada." },
        { id: "siempre_recortada", mensaje: "Usa siempre la razón recortada. Si la política se alejó en la dirección equivocada, la derivada sería cero y el error no se corregiría." },
        { id: "inversa", mensaje: "La razón está invertida. Es la probabilidad actual entre la anterior." },
        { id: "suma", mensaje: "Devuelve la suma. Falta dividir entre el número de transiciones." },
        { id: "diferencia", mensaje: "Usa la diferencia de probabilidades. PPO usa el cociente." } ] },
    { id: "P5", titulo: "Objetivo del crítico de SAC", tipo: "codigo", funcion: "objetivo_sac", tema: "sac",
      enunciado: "<code>q1</code> y <code>q2</code> son los valores de los dos críticos objetivo para la decisión de mañana, y <code>log_prob</code> es el logaritmo de su densidad. Se minimizan costos. Devuelva el objetivo.",
      inicial: "def objetivo_sac(costo, q1, q2, log_prob, temperatura, gamma):\n    return ...\n",
      prueba: `
def correcta(c, a, b, l, t, g): return c + g * (max(a, b) + t * l)
errores = [
  ("minimo", lambda c, a, b, l, t, g: c + g * (min(a, b) + t * l)),
  ("promedio", lambda c, a, b, l, t, g: c + g * ((a + b) / 2 + t * l)),
  ("signo_entropia", lambda c, a, b, l, t, g: c + g * (max(a, b) - t * l)),
  ("sin_entropia", lambda c, a, b, l, t, g: c + g * max(a, b)),
  ("entropia_fuera", lambda c, a, b, l, t, g: c + g * max(a, b) + t * l),
  ("sin_descuento", lambda c, a, b, l, t, g: c + max(a, b) + t * l),
]
casos = [(5, 60, 58, -1.2, 0.5, 0.95), (0.0, 3.0, 4.5, 0.8, 0.2, 0.9), (12, 40, 44, -0.5, 2.0, 0.9)]
def describir(c, a, b, l, t, g): return f"costo={c}, q1={a}, q2={b}, log_prob={l}, temperatura={t} y gamma={g}"
`,
      errores: [
        { id: "minimo", mensaje: "Usa el menor de los dos críticos. Con costos, la estimación prudente es la mayor. El mínimo es para recompensas." },
        { id: "promedio", mensaje: "Promedia los críticos. El promedio todavía queda por debajo cuando el actor busca los valores bajos. Se toma el mayor." },
        { id: "signo_entropia", mensaje: "El signo de la entropía está al contrario. Se suma la temperatura por el logaritmo de la densidad, que es menor cuando la política está más repartida." },
        { id: "sin_entropia", mensaje: "Falta el término de la entropía." },
        { id: "entropia_fuera", mensaje: "La entropía de mañana también se descuenta. Va dentro del paréntesis que multiplica gamma." },
        { id: "sin_descuento", mensaje: "Falta multiplicar por gamma." } ] },
    { id: "P6", titulo: "Admisiones a partir de una fracción", tipo: "codigo", funcion: "admisiones", tema: "continua",
      enunciado: "El actor da <code>u</code> entre −1 y 1. La fracción (u + 1)/2 se aplica a <code>tope</code> camas, y el resultado es el número de camas que se dejan libres, redondeado al entero más cercano con <code>round</code>. Devuelva cuántos pacientes se admiten si hay <code>ocupadas</code> de <code>camas</code> camas y <code>lista</code> pacientes en espera.",
      inicial: "def admisiones(u, tope, camas, ocupadas, lista):\n    libres = ...\n    return ...\n",
      prueba: `
def _r(u, t): return round((u + 1) / 2 * t)
def correcta(u, t, b, o, w): return max(0, min(w, b - o - _r(u, t)))
errores = [
  ("sin_cero", lambda u, t, b, o, w: min(w, b - o - _r(u, t))),
  ("sin_lista", lambda u, t, b, o, w: max(0, b - o - _r(u, t))),
  ("sin_pasar", lambda u, t, b, o, w: max(0, min(w, b - o - round(u * t)))),
  ("sin_ocupadas", lambda u, t, b, o, w: max(0, min(w, b - _r(u, t)))),
  ("todas_camas", lambda u, t, b, o, w: max(0, min(w, b - o - _r(u, b)))),
  ("camas_libres", lambda u, t, b, o, w: _r(u, t)),
  ("sin_redondear", lambda u, t, b, o, w: max(0, min(w, b - o - (u + 1) / 2 * t))),
]
casos = [(-0.32, 10, 20, 12, 9), (-0.4, 10, 20, 19, 6), (0.24, 10, 20, 8, 3), (-0.9, 10, 20, 5, 30), (0.7, 8, 16, 4, 12)]
def describir(u, t, b, o, w): return f"u={u}, tope={t}, camas={b}, ocupadas={o} y lista={w}"
`,
      errores: [
        { id: "sin_cero", mensaje: "Con la unidad casi llena el resultado es negativo. No se pueden admitir menos de cero pacientes." },
        { id: "sin_lista", mensaje: "Admite a más pacientes de los que hay en lista." },
        { id: "sin_pasar", mensaje: "Usa u como fracción. Primero se pasa de [−1, 1] a [0, 1]." },
        { id: "sin_ocupadas", mensaje: "No descuenta las camas que ya están ocupadas." },
        { id: "todas_camas", mensaje: "Aplica la fracción a todas las camas en lugar de aplicarla al tope." },
        { id: "camas_libres", mensaje: "Devuelve las camas libres. Se piden las admisiones." },
        { id: "sin_redondear", mensaje: "Falta redondear las camas libres a un entero." } ] },
  ];

  const api = { id: "s07", titulo: "Semana 7 · Métodos basados en política y actor-crítico", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se escoge el algoritmo y la forma de la decisión, se calculan a mano el gradiente, la ventaja y la pérdida de PPO, y se interpretan entrenamientos. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las partes de PPO y de SAC se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s07 = api;
})(typeof window !== "undefined" ? window : globalThis);
