// Ejercicios de la semana 8. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s08/capitulo.html", LEC = "../semanas/s08/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    simular: ["Simulación de cada decisión", CAP + "#simular"],
    comunes: ["Escenarios comunes", CAP + "#comunes"],
    mitades: ["Descarte de decisiones por mitades", CAP + "#mitades"],
    dcl: ["DCL", CAP + "#dcl"],
    registros: ["Registros de operación", CAP + "#registros"],
    sin_cautela: ["Q-learning con datos fijos", CAP + "#sin-cautela"],
    cautela: ["CQL", CAP + "#cautela"],
    modelo: ["Modelo estimado con los registros", CAP + "#modelo"],
    evaluar: ["Evaluación sin operar", CAP + "#evaluar"],
    seleccion: ["Selección del método", CAP + "#seleccion"],
    limites: ["Requisitos y límites", CAP + "#limites"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Asma y neumonía", tipo: "opcion", tema: "lectura",
      enunciado: "¿Por qué los registros mostraban que los pacientes con asma morían menos de neumonía?",
      opciones: [
        { texto: "Porque los registros tenían errores.", error: "errores", mensaje: "Los registros eran correctos. Los pacientes con asma sí morían menos en esos hospitales." },
        { texto: "Porque pasaban directamente a cuidados intensivos, y esa atención reducía su riesgo.", ok: true },
        { texto: "Porque el asma protege contra la neumonía.", error: "causa", mensaje: "Los médicos sabían que ocurre lo contrario. El menor riesgo se debía a la decisión que se tomaba con ellos." } ] },
    { id: "L2", titulo: "Las mismas llegadas", tipo: "opcion", tema: "lectura",
      enunciado: "¿Para qué se usan las mismas llegadas y las mismas altas al comparar admitir a 4 y admitir a 5?",
      opciones: [
        { texto: "Para que la diferencia entre los dos costos se deba solo a la decisión.", ok: true },
        { texto: "Para que los costos sean más bajos.", error: "bajos", mensaje: "El costo promedio de cada decisión no depende de eso. Lo que se reduce es la variación de la diferencia." },
        { texto: "Para que el simulador se parezca más a la unidad real.", error: "real", mensaje: "Las llegadas siguen saliendo de la misma distribución. La ventaja está en la comparación." } ] },
    { id: "L3", titulo: "Decisiones ausentes", tipo: "opcion", tema: "lectura",
      enunciado: "Un hospital envió siempre a cuidados intensivos a los pacientes con asma. ¿Qué cambia si se consiguen diez años más de registros de ese hospital?",
      opciones: [
        { texto: "Se puede estimar con más precisión qué pasa si se envían a su casa.", error: "mas", mensaje: "Esa decisión sigue sin aparecer. Diez años más repiten la misma decisión." },
        { texto: "Se conoce mejor lo que ocurre en cuidados intensivos, y nada más sobre la otra decisión.", ok: true },
        { texto: "Los registros dejan de ser útiles.", error: "nada", mensaje: "Siguen sirviendo para lo que contienen, que es el resultado de la atención que se dio." } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d === undefined ? 4 : d)) / 10 ** (d === undefined ? 4 : d), con = x => String(x).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const suma = x => x.reduce((a, b) => a + b, 0), media = x => suma(x) / x.length, desv = x => { const m = media(x); return Math.sqrt(suma(x.map(y => (y - m) ** 2)) / (x.length - 1)); };

  // Repite el sorteo hasta que ningún error conocido dé el mismo resultado que la respuesta correcta.
  const sinEmpates = e => e.tipo !== "numero" ? e : { ...e, datos: g => {
    for (;;) {
      const d = e.datos(g), s = e.solucion(d);
      if (e.errores.every(x => x.valor(d).some((y, k) => Math.abs(y - s[k]) > 3 * e.tolerancia))) return d;
    }
  } };

  const metodos = { exacto: "Programación dinámica", dcl: "DCL", sac: "SAC", modelo: "Modelo estimado y después optimizar", cql: "CQL" };
  const pistasM = {
    exacto: "piense en cuántos estados hay y si las probabilidades se conocen.",
    dcl: "piense en si hay un simulador rápido que pueda volver muchas veces al mismo estado.",
    sac: "piense en si la decisión es una cantidad continua y si cada simulación es lenta.",
    modelo: "piense en si las reglas del sistema se conocen y solo faltan unas tasas que se pueden contar en los registros.",
    cql: "piense en si solo hay registros y nadie sabe escribir un modelo del sistema.",
  };
  const utiles = { si: "Sirven para comparar", variedad: "Falta variedad en las decisiones", dato: "Falta un dato que se usó al decidir" };
  const pistasU = {
    si: "piense en si en situaciones iguales se tomaron decisiones distintas, y en si se guardó todo lo que se miró al decidir.",
    variedad: "piense en si en una misma situación se tomó alguna vez la otra decisión.",
    dato: "piense en qué sabía la persona que decidió y si eso quedó guardado.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Método según los datos disponibles", tipo: "clasificar", tema: "seleccion", categorias: metodos, pistas: pistasM,
      enunciado: "Diga con qué método empezaría en cada problema.",
      elementos: [
        { texto: "Pedidos de un repuesto con demanda muy variable. Un simulador hace un millón de semanas por segundo y puede empezar en cualquier inventario. El estado tiene 12 cantidades", es: "dcl" },
        { texto: "Dosis de un medicamento en cuidados intensivos. Hay 40.000 historias con decisiones variadas, no se puede experimentar y nadie tiene un modelo del paciente", es: "cql" },
        { texto: "Una taquilla abre 1, 2 o 3 cajas según la fila. Se sabe cómo funciona la fila, y las tasas de llegada y de atención se pueden contar en los registros", es: "modelo" },
        { texto: "Mantenimiento de una máquina con 8 niveles de desgaste y probabilidades conocidas", es: "exacto" },
        { texto: "Apertura de una válvula, entre 0 y 100 %, con un simulador que tarda diez segundos por paso", es: "sac" } ] },
    { id: "M2", titulo: "Información de unos registros", tipo: "clasificar", tema: "limites", categorias: utiles, pistas: pistasU,
      enunciado: "Se quiere aprender una política con estos registros. Diga cuál es la situación de cada uno.",
      elementos: [
        { texto: "Tres jefes de turno abren entre 2 y 4 cajas con filas parecidas. Se guardan la hora, la fila y las cajas", es: "si" },
        { texto: "Un banco aprueba siempre los créditos con puntaje mayor que 600 y rechaza los demás", es: "variedad" },
        { texto: "Un médico escoge la dosis después de ver al paciente. Se guardan la edad y la dosis, y no la gravedad", es: "dato" },
        { texto: "Una tienda alterna por semanas dos cantidades de pedido para el mismo producto, y guarda ventas e inventario", es: "si" },
        { texto: "Un sistema automático pone siempre el mismo precio cuando el inventario es el mismo", es: "variedad" },
        { texto: "El despachador manda primero los camiones que, según lo que oye por la radio, van más cargados. La carga no se guarda", es: "dato" } ] },
    { id: "M3", titulo: "Diferencia con escenarios comunes", tipo: "numero", tema: "comunes", tolerancia: 0.011,
      datos: g => { const x = Array.from({ length: 4 }, () => g.entero(40, 120)); return { x, y: x.map(v => v + g.entero(-6, 9)) }; },
      enunciado: d => `Se simularon dos decisiones con los mismos cuatro escenarios.${tabla(["Escenario", "1", "2", "3", "4"], [["Decisión A", ...d.x], ["Decisión B", ...d.y]])}Calcule el promedio de la diferencia B − A y su desviación estándar, con n − 1 en el denominador.`,
      casillas: ["Diferencia promedio", "Desviación de la diferencia"],
      solucion: d => { const z = d.y.map((v, i) => v - d.x[i]); return [redondo(media(z)), redondo(desv(z))]; },
      errores: [
        { id: "por_separado", valor: d => { const z = d.y.map((v, i) => v - d.x[i]); return [redondo(media(z)), redondo(Math.sqrt(desv(d.x) ** 2 + desv(d.y) ** 2))]; }, mensaje: "El promedio es correcto. Sumó las varianzas de A y de B, como si los escenarios fueran distintos. Con los mismos escenarios se calcula la desviación de las cuatro diferencias." },
        { id: "con_n", valor: d => { const z = d.y.map((v, i) => v - d.x[i]); return [redondo(media(z)), redondo(desv(z) * Math.sqrt(3 / 4))]; }, mensaje: "El promedio es correcto. En la desviación dividió entre n. Con una muestra se divide entre n − 1." },
        { id: "signo", valor: d => { const z = d.y.map((v, i) => v - d.x[i]); return [redondo(-media(z)), redondo(desv(z))]; }, mensaje: "Calculó A − B. Se pide B − A." },
        { id: "varianza", valor: d => { const z = d.y.map((v, i) => v - d.x[i]); return [redondo(media(z)), redondo(desv(z) ** 2)]; }, mensaje: "El segundo valor es la varianza. Falta la raíz cuadrada." } ],
      general: "Reste primero escenario por escenario. Después calcule el promedio y la desviación de las cuatro diferencias." },
    { id: "M4", titulo: "Escenarios con descarte por mitades", tipo: "numero", tema: "mitades", tolerancia: 0.5,
      datos: g => ({ n: g.uno([8, 16, 32]), m: g.uno([10, 20, 30, 50]) }),
      enunciado: d => `Hay ${d.n} decisiones. En la primera etapa cada una se simula con ${d.m} escenarios. En cada etapa siguiente queda la mitad de las decisiones y se duplica el número acumulado de escenarios de las que quedan. El procedimiento termina cuando se comparan las dos últimas. Calcule cuántos escenarios se simulan en total, y cuántos harían falta si todas las decisiones tuvieran tantos como las dos últimas.`,
      casillas: ["Total por mitades", "Total con todas"],
      solucion: d => { const e = Math.log2(d.n); return [d.n * d.m + (e - 1) * d.n * d.m / 2, d.n * d.m * 2 ** (e - 1)]; },
      errores: [
        { id: "sin_acumular", valor: d => { const e = Math.log2(d.n); return [e * d.n * d.m, d.n * d.m * 2 ** (e - 1)]; }, mensaje: "El segundo valor es correcto. En el primero contó otra vez los escenarios de las etapas anteriores. Si una decisión pasa de 20 a 40 acumulados, solo se simulan 20 nuevos." },
        { id: "sin_duplicar", valor: d => { let t = 0; for (let k = d.n; k > 1; k /= 2) t += k * d.m; return [t, d.n * d.m * 2 ** (Math.log2(d.n) - 1)]; }, mensaje: "El segundo valor es correcto. En el primero usó los mismos escenarios nuevos en todas las etapas. El acumulado se duplica, y por eso los nuevos también crecen desde la tercera etapa." },
        { id: "una_mas", valor: d => { const e = Math.log2(d.n); return [d.n * d.m + e * d.n * d.m / 2, d.n * d.m * 2 ** e]; }, mensaje: "Contó una etapa de más. Cuando quedan dos decisiones se comparan y el procedimiento termina." } ],
      general: "La primera etapa simula n·m escenarios. Cada una de las siguientes simula n·m/2 nuevos, porque hay la mitad de decisiones y se duplica el acumulado. Si todas llegaran al último acumulado serían n veces ese número." },
    { id: "M5", titulo: "Días por simular", tipo: "numero", tema: "simular", tolerancia: 0.06,
      datos: g => ({ g: g.uno([.8, .9, .95, .97, .98]), c: g.entero(3, 12), n: g.uno([20, 30, 40, 50, 60, 80]) }),
      enunciado: d => `Con descuento ${con(d.g)}, cada decisión se simula ${d.n} días. El sistema cuesta en promedio ${d.c} por día. Calcule cuánto costo descontado queda por fuera de la simulación, y cuántos días harían falta para que quede por fuera menos del 1 % del total.`,
      casillas: ["Costo que falta", "Días necesarios"],
      solucion: d => [redondo(d.g ** d.n * d.c / (1 - d.g)), Math.ceil(Math.log(.01) / Math.log(d.g))],
      errores: [
        { id: "un_dia", valor: d => [redondo(d.g ** d.n * d.c), Math.ceil(Math.log(.01) / Math.log(d.g))], mensaje: "El número de días es correcto. En el costo solo contó el día siguiente. Faltan todos los demás, que suman 1/(1 − γ) veces ese costo." },
        { id: "simulado", valor: d => [redondo((1 - d.g ** d.n) * d.c / (1 - d.g)), Math.ceil(Math.log(.01) / Math.log(d.g))], mensaje: "Ese es el costo de los días que sí se simularon. Se pide el de los que quedan por fuera." },
        { id: "fraccion", valor: d => [redondo(d.g ** d.n), Math.ceil(Math.log(.01) / Math.log(d.g))], mensaje: "Esa es la fracción que falta. Se multiplica por el costo total, c/(1 − γ)." } ],
      general: "Los días desde n cuestan γⁿ·c/(1 − γ). La fracción que falta es γⁿ, y es menor que 0,01 cuando n es mayor que ln(0,01)/ln(γ)." },
    { id: "M6", titulo: "Penalización de CQL", tipo: "numero", tema: "cautela", tolerancia: 0.006,
      datos: g => { for (;;) { const e = Array.from({ length: 3 }, () => g.entero(1, 9)); if (new Set(e).size === 3) return { e, r: g.entero(0, 2), al: g.uno([.5, 1, 2]) }; } },
      enunciado: d => `En un estado de los registros hay tres decisiones, y e<sup>−q</sup> vale ${d.e.join(", ")} para las decisiones 1, 2 y 3. La persona tomó la decisión ${d.r + 1}. La cautela es ${con(d.al)}. Calcule cuánto cambia cada q con un paso de descenso de tamaño 1 sobre la penalización sola.`,
      casillas: ["Cambio de q₁", "Cambio de q₂", "Cambio de q₃"],
      solucion: d => { const s = suma(d.e); return d.e.map((x, a) => redondo(d.al * (x / s - (a === d.r ? 1 : 0)))); },
      errores: [
        { id: "signo", valor: d => { const s = suma(d.e); return d.e.map((x, a) => redondo(-d.al * (x / s - (a === d.r ? 1 : 0)))); }, mensaje: "Esos son los valores de la derivada. El descenso la resta, así que las decisiones no registradas suben y la registrada baja." },
        { id: "sin_registrada", valor: d => { const s = suma(d.e); return d.e.map(x => redondo(d.al * x / s)); }, mensaje: "Falta el segundo término de la penalización, que baja la q de la decisión registrada en la cautela completa." },
        { id: "registrada_sola", valor: d => { const s = suma(d.e); return d.e.map((x, a) => redondo(a === d.r ? -d.al : d.al * x / s)); }, mensaje: "La decisión registrada también está dentro de la suma de exponenciales. Baja α(1 − w), y no α." } ],
      general: "w es cada exponencial entre la suma. Las decisiones no registradas suben α·w, y la registrada baja α·(1 − w). Los tres cambios suman cero." },
    { id: "M7", titulo: "Costos negativos en la predicción", tipo: "opcion", tema: "sin_cautela",
      enunciado: `Con dos años de registros de una bodega se entrenó DQN sin simulador. Los costos de cada día son siempre positivos.${tabla(["Pasos de entrenamiento", "Costo por día que predice la red"], [["1.000", "14,2"], ["5.000", "9,8"], ["10.000", "1,1"], ["20.000", "−37,5"]])}La operación de esos dos años costó 15 por día. ¿Qué ocurrió?`,
      opciones: [
        { texto: "La red encontró una política mucho mejor que la de la bodega.", error: "mejor", mensaje: "Con costos positivos ninguna política puede costar −37,5. La predicción es imposible, y no dice nada bueno de la política." },
        { texto: "Faltan pasos de entrenamiento para que se estabilice.", error: "pasos", mensaje: "El problema crece con los pasos. Cada objetivo usa el mínimo del anterior, y el error se acumula." },
        { texto: "El mínimo escoge decisiones que no están en los registros, con valores muy bajos que ningún dato corrige.", ok: true },
        { texto: "El descuento es muy pequeño.", error: "descuento", mensaje: "El descuento no produce costos negativos. Mire de dónde salen los valores que se usan en el mínimo." } ] },
    { id: "M8", titulo: "DCL que empeora en cada ronda", tipo: "opcion", tema: "comunes",
      enunciado: `Una empresa entrena DCL desde su regla de pedidos, que cuesta 30 por semana.${tabla(["Ronda", "Acierto de la red al imitar", "Costo por semana"], [["0", "", "30,0"], ["1", "97 %", "32,1"], ["2", "96 %", "33,0"], ["3", "97 %", "33,8"]])}Usa 20 escenarios por decisión, distintos para cada una. La diferencia entre dos decisiones tiene una desviación de 40. ¿Qué se cambia primero?`,
      opciones: [
        { texto: "La red, por una más grande.", error: "red", mensaje: "La red imita bien, con 97 % de acierto. Lo que imita son decisiones mal escogidas." },
        { texto: "Los escenarios. Se usan los mismos para todas las decisiones de un estado.", ok: true },
        { texto: "El número de rondas, hasta que el costo baje.", error: "rondas", mensaje: "Cada ronda parte de una política peor que la anterior. Más rondas repiten el problema." },
        { texto: "El número de estados, de 4.000 a 40.000.", error: "estados", mensaje: "Con más estados habría más decisiones mal escogidas. Con 20 escenarios el error del promedio es de 40/√20 = 9, mucho mayor que las diferencias que se quieren ver." } ] },
    { id: "M9", titulo: "Recomendación a partir de registros", tipo: "opcion", tema: "evaluar",
      enunciado: `Una clínica tiene cuatro años de registros y ningún simulador. Los costos son los que predice cada modelo, sin haber operado con ninguna política nueva.${tabla(["Política", "Costo por día", "Días en que decide distinto a las personas"], [["Operación actual", "20,0, observado", ""], ["CQL", "18,2, predicho", "12 %"], ["DQN sin cautela", "9,5, predicho", "81 %"]])}¿Qué recomendaría?`,
      opciones: [
        { texto: "Adoptar DQN, que tiene el menor costo.", error: "dqn", tema: "sin_cautela", mensaje: "Ese costo es una predicción de la red sobre decisiones que casi no aparecen en los datos. Cambia el 81 % de las decisiones, y es la menos comprobada." },
        { texto: "Adoptar CQL en toda la clínica, porque ya se demostró que mejora.", error: "cql", mensaje: "El 18,2 también es una predicción. La cautela mejora el orden de las decisiones, y el nivel del costo que predice puede estar lejos del real." },
        { texto: "Revisar con las personas el 12 % de los días en que CQL decide distinto, y hacer un piloto en esos casos.", ok: true },
        { texto: "No usar los registros, porque sin simulador no se puede aprender nada.", error: "nada", tema: "registros", mensaje: "Los registros con decisiones variadas permiten comparar. Sirven para proponer cambios, que después se comprueban." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Costo de una decisión en un escenario", tipo: "codigo", funcion: "probar", tema: "simular",
      enunciado: "Tome <code>decision</code> el primer día y siga después con <code>politica(estado)</code>. <code>escenario</code> tiene un dato por día, y <code>paso(estado, decision, dato)</code> devuelve el costo del día y el estado siguiente. Devuelva el costo descontado de todos los días.",
      inicial: "def probar(estado, decision, politica, paso, escenario, gamma):\n    total = 0.0\n    for t, dato in enumerate(escenario):\n        ...\n    return total\n",
      prueba: `
def _r(s, a, pi, paso, e, g, siempre=False, regla=False, sin=False, tarde=False):
    x, p = 0.0, (g if tarde else 1.0)
    if regla: a = pi(s)
    for d in e:
        c, s = paso(s, a, d)
        x += p * c; p *= 1.0 if sin else g
        if not siempre: a = pi(s)
    return x
def correcta(s, a, pi, paso, e, g): return _r(s, a, pi, paso, e, g)
def _fija(s, a, pi, paso, e, g):
    x, b = 0.0, a
    for t, d in enumerate(e):
        c, _ = paso(s, b, d); x += g**t * c; b = pi(s)
    return x
errores = [
  ("siempre_igual", lambda s, a, pi, paso, e, g: _r(s, a, pi, paso, e, g, siempre=True)),
  ("sin_decision", lambda s, a, pi, paso, e, g: _r(s, a, pi, paso, e, g, regla=True)),
  ("sin_descuento", lambda s, a, pi, paso, e, g: _r(s, a, pi, paso, e, g, sin=True)),
  ("descuento_tarde", lambda s, a, pi, paso, e, g: _r(s, a, pi, paso, e, g, tarde=True)),
  ("estado_quieto", _fija),
  ("primer_dia", lambda s, a, pi, paso, e, g: paso(s, a, e[0])[0]),
]
def _paso(s, a, d): return s + 2 * a, max(s + a - d, 0)
def _regla(s): return max(3 - s, 0)
casos = [(2, 4, _regla, _paso, [1, 3, 0, 5], 0.9), (0, 0, _regla, _paso, [2, 2, 1], 0.5), (5, 1, _regla, _paso, [6, 0, 4, 3, 2], 0.95)]
def describir(s, a, pi, paso, e, g): return f"un inventario con estado={s}, decision={a}, demandas {e} y gamma={g}"
`,
      errores: [
        { id: "siempre_igual", mensaje: "Repite la decisión todos los días. Solo se prueba el primero, y después decide la política." },
        { id: "sin_decision", mensaje: "El primer día usó la política. Ese día se toma la decisión que se quiere probar." },
        { id: "sin_descuento", mensaje: "Falta multiplicar el costo del día t por gamma elevado a t." },
        { id: "descuento_tarde", mensaje: "El primer día no se descuenta. Su factor es 1." },
        { id: "estado_quieto", mensaje: "El estado no cambia de un día a otro. Guarde el que devuelve paso." },
        { id: "primer_dia", mensaje: "Devuelve solo el costo del primer día." } ] },
    { id: "P2", titulo: "Mejor decisión con escenarios comunes", tipo: "codigo", funcion: "comparar", tema: "comunes",
      enunciado: "<code>costos[a][i]</code> es el costo de la decisión a en el escenario i, con los mismos escenarios para todas. Devuelva la decisión de menor costo promedio y el error estándar de su diferencia con la decisión <code>actual</code>, es decir, la desviación de las diferencias, con n − 1, entre √n. Si la mejor es la actual, el error es 0.",
      inicial: "from math import sqrt\n\ndef comparar(costos, actual):\n    n = len(costos[0])\n    mejor = ...\n    return mejor, ...\n",
      prueba: `
from math import sqrt
def _v(x): m = sum(x) / len(x); return sum((y - m)**2 for y in x) / (len(x) - 1)
def _m(c, f=min): return f(range(len(c)), key=lambda a: sum(c[a]))
def _d(c, a, b): return [x - y for x, y in zip(c[a], c[b])]
def correcta(c, k): a = _m(c); return a, sqrt(_v(_d(c, a, k)) / len(c[0]))
def _sep(c, k): a = _m(c); return a, (sqrt((_v(c[a]) + _v(c[k])) / len(c[0])) if a != k else 0.0)
def _sd(c, k): a = _m(c); return a, sqrt(_v(_d(c, a, k)))
def _n(c, k): a = _m(c); n = len(c[0]); return a, sqrt(_v(_d(c, a, k)) * (n - 1) / n / n)
def _max(c, k): a = _m(c, max); return a, sqrt(_v(_d(c, a, k)) / len(c[0]))
def _min(c, k): a = min(range(len(c)), key=lambda x: min(c[x])); return a, sqrt(_v(_d(c, a, k)) / len(c[0]))
errores = [("por_separado", _sep), ("desviacion", _sd), ("con_n", _n), ("mayor", _max), ("un_escenario", _min)]
casos = [([[70, 52, 81, 60], [69, 50, 80, 71], [72, 53, 90, 88]], 1), ([[10, 40, 25], [22, 30, 20], [21, 28, 19]], 0), ([[5, 9, 4, 8, 12], [6, 7, 5, 8, 9]], 0)]
def describir(c, k): return f"costos={c} y actual={k}"
`,
      errores: [
        { id: "por_separado", mensaje: "Sumó las varianzas de las dos decisiones. Los escenarios son los mismos, y hay que usar la desviación de las diferencias." },
        { id: "desviacion", mensaje: "Devuelve la desviación de las diferencias. Falta dividir entre la raíz de n." },
        { id: "con_n", mensaje: "Usa n en la varianza. Se divide entre n − 1." },
        { id: "mayor", mensaje: "Escoge la decisión de mayor costo." },
        { id: "un_escenario", mensaje: "Escoge la decisión que tuvo el costo más bajo en algún escenario. Se comparan los promedios." } ] },
    { id: "P3", titulo: "Mitades sucesivas", tipo: "codigo", funcion: "mitades", tema: "mitades",
      enunciado: "<code>costos[a][i]</code> es el costo de la decisión a en el escenario i. Compare primero con los primeros <code>m</code> escenarios, conserve la mitad de menor costo promedio (si son impares, la mitad redondeada hacia arriba), duplique el número de escenarios y repita hasta que quede una. Devuelva esa decisión y la suma de escenarios nuevos que se usaron. Los datos alcanzan para todas las etapas.",
      inicial: "def mitades(costos, m):\n    vivas = list(range(len(costos)))\n    vistos, usados = 0, 0\n    # repita mientras quede más de una decisión\n    ...\n    return vivas[0], usados\n",
      prueba: `
def _h(c, m, piso=False, peor=False, dobla=True, nuevos=True, solo=False):
    v, vistos, hasta, u = list(range(len(c))), 0, m, 0
    while len(v) > 1:
        u += len(v) * ((hasta - vistos) if nuevos else hasta)
        v.sort(key=lambda a: sum(c[a][(vistos if solo else 0):hasta]), reverse=peor)
        v = v[:max(1, len(v) // 2 if piso else (len(v) + 1) // 2)]
        vistos = hasta; hasta = hasta * 2 if dobla else hasta + m
    return v[0], u
def correcta(c, m): return _h(c, m)
def _una(c, m): return min(range(len(c)), key=lambda a: sum(c[a][:m])), len(c) * m
errores = [
  ("peores", lambda c, m: _h(c, m, peor=True)),
  ("sin_restar", lambda c, m: _h(c, m, nuevos=False)),
  ("piso", lambda c, m: _h(c, m, piso=True)),
  ("sin_duplicar", lambda c, m: _h(c, m, dobla=False)),
  ("solo_nuevos", lambda c, m: _h(c, m, solo=True)),
  ("una_etapa", _una),
]
casos = [
  ([[9, 9, 9, 9, 9, 9, 9, 9], [5, 8, 1, 9, 7, 7, 7, 7], [6, 6, 9, 9, 2, 1, 1, 1], [4, 9, 9, 9, 3, 3, 3, 3], [7, 7, 7, 7, 7, 7, 7, 7]], 1),
  ([[3, 9, 9, 9], [4, 1, 1, 1], [8, 8, 8, 8], [7, 7, 7, 7]], 1),
  ([[5, 5, 5, 9, 1, 1, 1, 1], [1, 2, 9, 9, 9, 9, 9, 9], [2, 2, 8, 2, 8, 8, 8, 8], [9] * 8, [8] * 8, [6, 6, 6, 6, 6, 6, 6, 6]], 1),
]
def describir(c, m): return f"costos={c} y m={m}"
`,
      errores: [
        { id: "peores", mensaje: "Conserva la mitad de mayor costo." },
        { id: "sin_restar", mensaje: "La decisión es correcta. En la suma cuenta otra vez los escenarios que ya se habían simulado en etapas anteriores." },
        { id: "piso", mensaje: "Con un número impar de decisiones se conserva la mitad redondeada hacia arriba." },
        { id: "sin_duplicar", mensaje: "Agrega m escenarios en cada etapa. El número acumulado se duplica." },
        { id: "solo_nuevos", mensaje: "Compara solo con los escenarios nuevos. El promedio incluye todos los que se han visto." },
        { id: "una_etapa", mensaje: "Escoge con la primera etapa. Falta repetir con las decisiones que quedan." } ] },
    { id: "P4", titulo: "Pérdida de CQL en una transición", tipo: "codigo", funcion: "perdida_cql", tema: "cautela",
      enunciado: "<code>q</code> tiene los valores de las decisiones factibles en el estado, <code>registrada</code> es la posición de la que se tomó y <code>objetivo</code> es el de DQN. Devuelva el error al cuadrado más <code>cautela</code> por la penalización, para costos.",
      inicial: "from math import exp, log\n\ndef perdida_cql(q, registrada, objetivo, cautela):\n    return ...\n",
      prueba: `
from math import exp, log
def _p(q, r, s=-1): return log(sum(exp(s * x) for x in q)) - s * q[r]
def correcta(q, r, y, c): return (q[r] - y)**2 + c * _p(q, r)
errores = [
  ("recompensas", lambda q, r, y, c: (q[r] - y)**2 + c * _p(q, r, 1)),
  ("sin_registrada", lambda q, r, y, c: (q[r] - y)**2 + c * log(sum(exp(-x) for x in q))),
  ("solo_penalizacion", lambda q, r, y, c: c * _p(q, r)),
  ("sin_cautela", lambda q, r, y, c: (q[r] - y)**2 + _p(q, r)),
  ("sin_logaritmo", lambda q, r, y, c: (q[r] - y)**2 + c * (sum(exp(-x) for x in q) + q[r])),
  ("minimo", lambda q, r, y, c: (min(q) - y)**2 + c * _p(q, r)),
]
casos = [([1.0, 0.8, 0.3], 0, 0.9, 0.1), ([0.5, 0.7], 1, 1.2, 2.0), ([1.4, 1.1, 0.6, 0.9], 3, 0.7, 0.5)]
def describir(q, r, y, c): return f"q={q}, registrada={r}, objetivo={y} y cautela={c}"
`,
      errores: [
        { id: "recompensas", mensaje: "Usa los signos del artículo, que maximiza recompensas. Con costos la penalización es ln Σ exp(−q) más la q de la decisión registrada." },
        { id: "sin_registrada", mensaje: "Falta sumar la q de la decisión registrada dentro de la penalización." },
        { id: "solo_penalizacion", mensaje: "Falta el error al cuadrado de DQN." },
        { id: "sin_cautela", mensaje: "Falta multiplicar la penalización por la cautela." },
        { id: "sin_logaritmo", mensaje: "Falta el logaritmo de la suma de exponenciales." },
        { id: "minimo", tema: "sin_cautela", mensaje: "El error se calcula con la q de la decisión que se tomó, y no con la menor." } ] },
    { id: "P5", titulo: "Decisiones que aparecen en los registros", tipo: "codigo", funcion: "decisiones_vistas", tema: "registros",
      enunciado: "<code>registros</code> es una lista de tuplas (estado, decisión, costo). Devuelva un diccionario con cada estado y la lista ordenada de las decisiones que se tomaron en él al menos <code>minimo</code> veces. Un estado sin decisiones suficientes aparece con la lista vacía.",
      inicial: "def decisiones_vistas(registros, minimo):\n    cuenta = {}\n    for estado, decision, costo in registros:\n        ...\n    return ...\n",
      prueba: `
def _c(r):
    c = {}
    for s, a, _ in r: c.setdefault(s, {}); c[s][a] = c[s].get(a, 0) + 1
    return c
def correcta(r, m): return {s: sorted(a for a, n in d.items() if n >= m) for s, d in _c(r).items()}
errores = [
  ("estricto", lambda r, m: {s: sorted(a for a, n in d.items() if n > m) for s, d in _c(r).items()}),
  ("sin_minimo", lambda r, m: {s: sorted(d) for s, d in _c(r).items()}),
  ("sin_vacios", lambda r, m: {s: v for s, v in correcta(r, m).items() if v}),
  ("cuentas", lambda r, m: {s: {a: n for a, n in d.items() if n >= m} for s, d in _c(r).items()}),
  ("repetidas", lambda r, m: {s: sorted(a for a, n in d.items() for _ in range(n) if n >= m) for s, d in _c(r).items()}),
]
casos = [([("A", 2, 5.0), ("A", 1, 3.0), ("A", 2, 4.0), ("B", 0, 1.0), ("A", 3, 2.0), ("B", 1, 2.0), ("A", 1, 6.0), ("A", 1, 2.0)], 2), ([(4, 1, 0.0), (4, 1, 1.0), (7, 2, 1.0), (7, 0, 3.0), (7, 2, 1.0), (7, 2, 0.5), (7, 0, 1.0)], 3)]
def describir(r, m): return f"registros={r} y minimo={m}"
`,
      errores: [
        { id: "estricto", mensaje: "Exige más de minimo veces. Con minimo veces ya es suficiente." },
        { id: "sin_minimo", mensaje: "Incluye decisiones que aparecen menos veces que el mínimo." },
        { id: "sin_vacios", mensaje: "Faltan los estados que no tienen ninguna decisión con suficientes datos. Son los que más interesa ver." },
        { id: "cuentas", tema: "python", mensaje: "Devuelve las cuentas. Se pide la lista ordenada de decisiones." },
        { id: "repetidas", tema: "python", mensaje: "Cada decisión debe aparecer una sola vez." } ] },
    { id: "P6", titulo: "Tasas de un modelo estimado", tipo: "codigo", funcion: "estimar", tema: "modelo",
      enunciado: "Cada registro es (urgencias, camas ocupadas durante el día, altas). Cada paciente sale al final del día con la misma probabilidad. Devuelva la tasa diaria de urgencias y la probabilidad de alta.",
      inicial: "def estimar(registros):\n    return ..., ...\n",
      prueba: `
def _s(r, k): return sum(x[k] for x in r)
def correcta(r): return _s(r, 0) / len(r), _s(r, 2) / _s(r, 1)
errores = [
  ("promedio_razones", lambda r: (_s(r, 0) / len(r), sum(x[2] / x[1] for x in r) / len(r))),
  ("altas_por_dia", lambda r: (_s(r, 0) / len(r), _s(r, 2) / len(r))),
  ("invertida", lambda r: (_s(r, 0) / len(r), _s(r, 1) / _s(r, 2))),
  ("sin_promedio", lambda r: (_s(r, 0), _s(r, 2) / _s(r, 1))),
  ("cambiadas", lambda r: correcta(r)[::-1]),
]
casos = [([(2, 18, 7), (3, 12, 5), (1, 5, 4)],), ([(0, 10, 3), (4, 20, 9), (2, 16, 6), (5, 19, 9)],)]
def describir(r): return f"registros={r}"
`,
      errores: [
        { id: "promedio_razones", mensaje: "Promedia la proporción de cada día. Un día con 5 pacientes pesa igual que uno con 18. Divida el total de altas entre el total de días de cama." },
        { id: "altas_por_dia", mensaje: "Devuelve las altas por día. La probabilidad es por paciente, y se divide entre los días de cama ocupada." },
        { id: "invertida", mensaje: "La razón está invertida. Es el número de altas entre el de días de cama." },
        { id: "sin_promedio", mensaje: "Falta dividir las urgencias entre el número de días." },
        { id: "cambiadas", tema: "python", mensaje: "Los dos valores están en orden contrario." } ] },
  ];

  const api = { id: "s08", titulo: "Semana 8 · Planeación con simulador y aprendizaje con datos históricos", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se escoge el método según los datos que hay, se revisa qué contienen unos registros y se calculan a mano las partes de DCL y de CQL. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las partes de DCL y de CQL se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s08 = api;
})(typeof window !== "undefined" ? window : globalThis);
