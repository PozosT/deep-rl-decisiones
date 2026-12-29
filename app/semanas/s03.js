// Ejercicios de la semana 3. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s03/capitulo.html", LEC = "../semanas/s03/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    aproximacion: ["Aproximación de la función de valor", CAP + "#aproximacion"],
    perdida: ["Función de pérdida y modelo lineal", CAP + "#perdida"],
    gradiente: ["Descenso de gradiente", CAP + "#gradiente"],
    perceptron: ["Perceptrón multicapa", CAP + "#perceptron"],
    parametros: ["Número de parámetros", CAP + "#parametros"],
    atras: ["Retropropagación", CAP + "#retropropagacion"],
    pytorch: ["Entrenamiento en PyTorch", CAP + "#pytorch"],
    exacto: ["Aproximación del valor exacto", CAP + "#valor-exacto"],
    sobreajuste: ["Retornos observados y sobreajuste", CAP + "#sobreajuste"],
    validacion: ["Validación y parada temprana", CAP + "#validacion"],
    salida: ["Activación de salida y pérdida", CAP + "#activacion-salida"],
    seleccion: ["Selección de la red", CAP + "#seleccion-red"],
    decisiones: ["De los valores a las decisiones", CAP + "#decisiones"],
    sindatos: ["Valores en estados sin datos", CAP + "#extrapolacion"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Casillas sin datos", tipo: "opcion", tema: "lectura",
      enunciado: "La lectura describe una tabla de 336.000 casillas para pronosticar el consumo de energía. ¿Por qué no alcanzan diez años de registros para llenarla?",
      opciones: [
        { texto: "Porque diez años son 87.600 horas, y la mayoría de las combinaciones no ocurre ninguna vez.", ok: true },
        { texto: "Porque un computador no puede guardar 336.000 números.", error: "memoria", mensaje: "Ese número de casillas cabe en cualquier computador. Lo que falta son datos para llenarlas." },
        { texto: "Porque las redes neuronales necesitan más de diez años.", error: "red", mensaje: "La red se propuso porque aprovecha mejor los datos que hay. La dificultad está en la tabla, que usa cada hora para una sola casilla." } ] },
    { id: "L2", titulo: "Función con dos neuronas", tipo: "opcion", tema: "lectura",
      enunciado: "Con la función de la lectura, 29 + 4·max(n − 6, 0) + 4,5·max(n − 12, 0), ¿cuánto aumenta el costo futuro cuando la unidad pasa de 14 a 15 pacientes?",
      opciones: [
        { texto: "4", error: "solo_primera", mensaje: "Después de 12 pacientes crecen las dos neuronas, y sus aumentos se suman." },
        { texto: "4,5", error: "solo_segunda", mensaje: "La primera neurona sigue creciendo después de 12. Hay que sumar su aumento, que es 4." },
        { texto: "8,5", ok: true },
        { texto: "29", error: "nivel", mensaje: "29 es el valor con pocos pacientes. Se pregunta por el aumento al agregar un paciente." } ] },
    { id: "L3", titulo: "Error que se debe informar", tipo: "opcion", tema: "lectura",
      enunciado: "Una red con muchos parámetros se equivoca muy poco en los datos con los que se entrenó. ¿Qué se puede concluir?",
      opciones: [
        { texto: "Que va a pronosticar bien los datos nuevos.", error: "generaliza", mensaje: "Con muchos parámetros la red puede reproducir hasta el azar de esos datos, que no se repite." },
        { texto: "Que está sobreajustada y no sirve.", error: "descarta", mensaje: "Tampoco se puede afirmar. Con los valores exactos de la unidad la red se equivocó poco en los datos de entrenamiento y también en los demás." },
        { texto: "Todavía nada sobre los datos nuevos. Hay que medir el error en datos que no se usaron.", ok: true } ] },
  ];

  // ---------- Modelamiento ----------
  const f = (x, d) => x.toFixed(d === undefined ? 2 : d).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const redondo = (x, d) => Math.round(x * 10 ** (d || 4)) / 10 ** (d || 4);
  const con = x => String(x).replace("-", "−").replace(".", ",");
  const suma = x => (x < 0 ? "− " : "+ ") + con(Math.abs(x));

  const categorias = { dato: "Dato", parametro: "Parámetro", hiper: "Hiperparámetro" };
  const pistas = {
    dato: "piense si se conoce antes de entrenar porque se observó o se midió.",
    parametro: "piense si el descenso de gradiente lo corrige en cada paso.",
    hiper: "piense si lo escoge quien modela y queda fijo durante el entrenamiento.",
  };

  const modelamiento = [
    { id: "M1", titulo: "Datos, parámetros e hiperparámetros", tipo: "clasificar", tema: "validacion", categorias, pistas,
      enunciado: "Una empresa eléctrica entrena una red que pronostica el consumo de cada hora de mañana. Clasifique cada elemento.",
      elementos: [
        { texto: "Temperatura pronosticada para mañana", es: "dato" },
        { texto: "Peso de la temperatura en la tercera neurona de la primera capa", es: "parametro" },
        { texto: "Número de neuronas de cada capa", es: "hiper", pista: { parametro: "el gradiente corrige los pesos de las neuronas que existen. No agrega ni quita neuronas." } },
        { texto: "Tasa de aprendizaje", es: "hiper", pista: { parametro: "la tasa multiplica al gradiente en cada paso, pero el gradiente no la corrige." } },
        { texto: "Consumo observado en cada hora del año pasado", es: "dato" },
        { texto: "Sesgo de la neurona de salida", es: "parametro" },
        { texto: "Número de pasos que se entrena", es: "hiper" } ] },
    { id: "M2", titulo: "Entradas para una farmacia hospitalaria", tipo: "opcion", tema: "aproximacion",
      enunciado: "Una farmacia hospitalaria atiende cuatro servicios, que son urgencias, cirugía, pediatría y consulta. Una red va a aproximar el costo futuro a partir de las unidades en inventario, de 0 a 500, y del servicio que hace el siguiente pedido. ¿Cómo conviene darle el estado a la red?",
      opciones: [
        { texto: "El inventario entre 0 y 500, y el servicio como un número de 1 a 4.", error: "codigo", mensaje: "Con los códigos 1 a 4 la red recibe que consulta es cuatro veces urgencias y que cirugía está entre urgencias y pediatría. Ese orden no existe. Además, las dos entradas quedan en escalas muy distintas." },
        { texto: "El inventario llevado a una escala de −1 a 1, y cuatro entradas de 0 o 1, una por servicio.", ok: true },
        { texto: "Solo el inventario, porque el servicio no es un número.", error: "omite", mensaje: "Si el costo futuro depende del servicio, la red tiene que recibirlo. Una categoría se representa con entradas de 0 o 1." },
        { texto: "El inventario en una escala de −1 a 1, y la demanda que tendrá mañana cada servicio.", error: "anticipa", mensaje: "La demanda de mañana no se conoce cuando se decide. La red no la tendría al usarse." } ] },
    { id: "M3", titulo: "Número de parámetros", tipo: "numero", tema: "parametros", tolerancia: 0.5,
      datos: g => ({ e: g.entero(3, 9), m: g.uno([8, 10, 16, 20]), k: g.uno([4, 5, 6]) }),
      enunciado: d => `Una red tiene ${d.e} entradas, una primera capa oculta de ${d.m} neuronas, una segunda de ${d.k} neuronas y una salida. Todas las neuronas tienen sesgo. ¿Cuántos parámetros tiene?`,
      casillas: ["Parámetros"],
      solucion: d => [d.m * (d.e + 1) + d.k * (d.m + 1) + d.k + 1],
      errores: [
        { id: "sin_sesgos", valor: d => [d.m * d.e + d.k * d.m + d.k], mensaje: "Contó los pesos y faltan los sesgos, uno por cada neurona, incluida la de salida." },
        { id: "sesgo_por_capa", valor: d => [d.m * d.e + d.k * d.m + d.k + 3], mensaje: "Sumó un sesgo por capa. Cada neurona tiene el suyo." },
        { id: "sin_salida", valor: d => [d.m * (d.e + 1) + d.k * (d.m + 1)], mensaje: "Falta la neurona de salida, que recibe la segunda capa y tiene un sesgo." },
        { id: "sin_segunda", valor: d => [d.m * (d.e + 1) + d.m + 1], mensaje: "Conectó la primera capa con la salida. Falta la segunda capa oculta." },
        { id: "neuronas", tema: "perceptron", valor: d => [d.e + d.m + d.k + 1], mensaje: "Contó las neuronas y las entradas. Los parámetros son los pesos de las conexiones y los sesgos." } ],
      general: "Una capa con e entradas y m neuronas tiene m × (e + 1) parámetros. Sume las tres capas." },
    { id: "M4", titulo: "Salida de una red pequeña", tipo: "numero", tema: "perceptron", tolerancia: 0.006,
      datos: g => {
        for (;;) {
          const x = { x1: g.entero(1, 4), x2: g.entero(1, 4), a: g.entero(1, 3), b: g.entero(1, 2), s1: g.uno([-2, -1, 1, 2]), c1: g.entero(1, 2), c2: -g.entero(2, 3), s2: g.uno([-2, -1, 1]), v1: g.entero(2, 4), v2: g.uno([-2, 2, 3]), c: g.uno([1, 2, 3]) };
          x.z1 = x.a * x.x1 + x.b * x.x2 + x.s1; x.z2 = x.c1 * x.x1 + x.c2 * x.x2 + x.s2;
          if (x.z1 > 1 && x.z2 < 0) return x;
        }
      },
      enunciado: d => `Una red tiene dos entradas, dos neuronas ocultas con ReLU y una salida lineal.<br>h₁ = ReLU(${d.a}·x₁ + ${d.b}·x₂ ${suma(d.s1)})<br>h₂ = ReLU(${d.c1}·x₁ − ${-d.c2}·x₂ ${suma(d.s2)})<br>Salida = ${d.v1}·h₁ ${suma(d.v2)}·h₂ + ${d.c}<br>Calcule las dos neuronas y la salida para x₁ = ${d.x1} y x₂ = ${d.x2}.`,
      casillas: ["h₁", "h₂", "Salida"],
      solucion: d => [d.z1, 0, d.v1 * d.z1 + d.c],
      errores: [
        { id: "sin_relu", valor: d => [d.z1, d.z2, d.v1 * d.z1 + d.v2 * d.z2 + d.c], mensaje: "La segunda neurona recibe un número negativo, y ReLU lo convierte en cero." },
        { id: "relu_tarde", valor: d => [d.z1, 0, d.v1 * d.z1 + d.v2 * d.z2 + d.c], mensaje: "h₂ está bien, pero en la salida usó el número que la neurona recibió, y no el que entregó, que es cero." },
        { id: "valor_absoluto", valor: d => [d.z1, -d.z2, d.v1 * d.z1 - d.v2 * d.z2 + d.c], mensaje: "Le quitó el signo al número de la segunda neurona. ReLU deja igual los positivos y convierte los negativos en cero." },
        { id: "sin_sesgo", valor: d => [d.z1 - d.s1, Math.max(d.z2 - d.s2, 0), d.v1 * (d.z1 - d.s1) + d.v2 * Math.max(d.z2 - d.s2, 0) + d.c], mensaje: "Faltan los sesgos de las neuronas ocultas, que son los números sin entrada." },
        { id: "sin_c", valor: d => [d.z1, 0, d.v1 * d.z1], mensaje: "Las neuronas están bien. A la salida le falta su propio sesgo." } ],
      general: "Calcule lo que recibe cada neurona, aplique ReLU, y con los dos resultados calcule la salida." },
    { id: "M5", titulo: "Un paso de descenso de gradiente", tipo: "numero", tema: "gradiente", tolerancia: 0.006,
      datos: g => {
        for (;;) {
          const x = { x1: g.entero(1, 2), x2: g.entero(3, 4), y1: g.entero(2, 8), y2: g.entero(6, 16), t: g.entero(1, 4), n: g.uno([0.1, 0.05]) };
          x.e1 = x.t * x.x1 - x.y1; x.e2 = x.t * x.x2 - x.y2; x.g = (x.e1 * x.x1 + x.e2 * x.x2) / 2;
          if (Math.abs(x.g) > 2 && Math.abs(x.e1 + x.e2) > 1 && x.e1 !== 0 && x.e2 !== 0) return x;
        }
      },
      enunciado: d => `Se ajusta ŷ = θx con dos datos, (${d.x1}, ${d.y1}) y (${d.x2}, ${d.y2}). La pérdida es la mitad del error cuadrático medio, así que la derivada es el promedio de (ŷ − y)·x. Con θ = ${d.t} y tasa de aprendizaje ${f(d.n)}, calcule la derivada y el nuevo θ. Use tres decimales si hacen falta.`,
      casillas: ["Derivada", "θ nuevo"],
      solucion: d => [d.g, redondo(d.t - d.n * d.g)],
      errores: [
        { id: "sube", valor: d => [d.g, redondo(d.t + d.n * d.g)], mensaje: "La derivada es correcta, pero avanzó en su misma dirección. Para reducir la pérdida se resta." },
        { id: "sin_tasa", valor: d => [d.g, redondo(d.t - d.g)], mensaje: "La derivada es correcta. Falta multiplicarla por la tasa de aprendizaje." },
        { id: "sin_entrada", valor: d => [(d.e1 + d.e2) / 2, redondo(d.t - d.n * (d.e1 + d.e2) / 2)], mensaje: "Promedió los errores sin multiplicarlos por la entrada. Un cambio en θ modifica más la predicción cuando x es grande." },
        { id: "suma", valor: d => [2 * d.g, redondo(d.t - 2 * d.n * d.g)], mensaje: "Sumó los dos términos y no los dividió entre el número de datos." },
        { id: "signo_error", valor: d => [-d.g, redondo(d.t + d.n * d.g)], mensaje: "Calculó el error como y − ŷ, y la derivada quedó con el signo contrario." } ],
      general: "Calcule el error ŷ − y de cada dato, multiplíquelo por su x y promedie. Después reste a θ la tasa por esa derivada." },
    { id: "M6", titulo: "Retropropagación en una neurona", tipo: "numero", tema: "atras", tolerancia: 0.006,
      datos: g => {
        for (;;) {
          const x = { x: g.entero(2, 5), w: g.entero(1, 3), b: g.uno([-1, 1]), v: g.entero(2, 5), c: g.entero(1, 3), r: g.uno([-4, -3, -2, 2, 3, 4]) };
          x.h = x.w * x.x + x.b; x.s = x.v * x.h + x.c; x.y = x.s - x.r;
          if (x.h !== x.v * x.x && x.h !== x.x && x.h !== x.v && x.v !== x.x && x.h > 1) return x;
        }
      },
      enunciado: d => `Una red tiene una entrada, una neurona oculta y una salida, con h = ReLU(${d.w}·x ${suma(d.b)}) y ŷ = ${d.v}·h + ${d.c}. Para x = ${d.x} la etiqueta es y = ${con(d.y)}. La pérdida es ½(ŷ − y)². Calcule la derivada de la pérdida respecto del peso de salida, que vale ${d.v}, y respecto del peso de la entrada, que vale ${d.w}.`,
      casillas: ["Peso de salida", "Peso de la entrada"],
      solucion: d => [d.r * d.h, d.r * d.v * d.x],
      errores: [
        { id: "signo", valor: d => [-d.r * d.h, -d.r * d.v * d.x], mensaje: "El error es ŷ − y. Si lo toma al revés, las dos derivadas quedan con el signo contrario." },
        { id: "sin_v", valor: d => [d.r * d.h, d.r * d.x], mensaje: "La primera es correcta. En la segunda falta multiplicar por el peso de salida, porque el efecto de h en ŷ pasa por él." },
        { id: "sin_x", valor: d => [d.r * d.h, d.r * d.v], mensaje: "La primera es correcta. La segunda es la derivada respecto del sesgo. Para el peso falta multiplicar por la entrada x." },
        { id: "h_en_ambas", valor: d => [d.r * d.h, d.r * d.v * d.h], mensaje: "La primera es correcta. En la segunda el peso multiplica a la entrada x, y no a h." },
        { id: "invertidas", valor: d => [d.r * d.v * d.x, d.r * d.h], mensaje: "Los dos números son correctos y están en el orden contrario." } ],
      general: "Calcule h, la salida y el error ŷ − y. El peso de salida multiplica a h. El de la entrada multiplica a x, y su efecto pasa por el peso de salida." },
    { id: "M7", titulo: "Lectura de las curvas de entrenamiento", tipo: "opcion", tema: "sobreajuste",
      enunciado: `Se entrenó una red con los costos observados de una bodega. Estos son los errores durante el entrenamiento.${tabla(["Pasos", "Entrenamiento", "Validación"], [["100", "41,0", "42,3"], ["500", "35,2", "38,1"], ["1.000", "33,0", "37,6"], ["3.000", "29,4", "39,9"], ["10.000", "22,8", "46,5"]])}¿Qué red se debe conservar?`,
      opciones: [
        { texto: "La de 10.000 pasos, porque tiene el menor error de entrenamiento.", error: "entrenamiento", mensaje: "El error de entrenamiento baja casi siempre que se sigue entrenando. El de validación subió de 37,6 a 46,5, así que la red está reproduciendo el azar de los datos." },
        { texto: "La de 100 pasos, porque los dos errores son más parecidos.", error: "parecidos", mensaje: "Que los errores se parezcan no los hace pequeños. A los 100 pasos la red todavía no ha aprendido lo que los datos permiten." },
        { texto: "La de 1.000 pasos, porque tiene el menor error de validación.", ok: true },
        { texto: "Ninguna. El error de validación debería llegar a cero.", error: "cero", mensaje: "Los costos observados tienen azar, y ninguna función los predice exactamente. El error de validación no baja del ruido." } ] },
    { id: "M8", titulo: "División de los datos de una cadena de tiendas", tipo: "opcion", tema: "validacion",
      enunciado: "Una cadena tiene tres años de ventas diarias de 50 tiendas. La red va a pronosticar las ventas de la semana siguiente en esas mismas tiendas, y usa como entradas las ventas de los siete días anteriores. ¿Cómo se deben apartar los datos de validación y de prueba?",
      opciones: [
        { texto: "Al azar, el 20 % de las filas.", error: "azar", mensaje: "Las filas de días seguidos comparten casi todas sus entradas. Si una queda en entrenamiento y la siguiente en validación, el error resulta menor del que habrá al pronosticar semanas nuevas." },
        { texto: "Los últimos meses, primero un período de validación y después uno de prueba.", ok: true },
        { texto: "Diez de las 50 tiendas.", error: "tiendas", mensaje: "Eso mide el error en tiendas que la red no conoce. La red se va a usar en las mismas tiendas y en fechas nuevas, y así se debe probar." },
        { texto: "Los últimos meses, y con ellos se escoge el tamaño de la red y se informa el error.", error: "mismos", mensaje: "Si con los mismos datos se escoge la red y se informa el error, el resultado es optimista. Hacen falta dos períodos distintos." } ] },
    { id: "M9", titulo: "Selección de la función para decidir", tipo: "opcion", tema: "decisiones",
      enunciado: `Tres funciones aproximan el costo futuro de un taller de reparación, donde todos los costos son positivos. El error se midió en los registros de prueba. Con cada función se calculó una política y se simuló un año, con las mismas llegadas para todas. La regla actual cuesta 120 por semana.${tabla(["Función", "Error de prueba", "Menor valor que predice", "Costo de la política"], [["Lineal", "9,1", "14", "118"], ["Red A", "4,0", "−35", "171"], ["Red B", "4,6", "12", "109"]])}¿Cuál se debe usar?`,
      opciones: [
        { texto: "La red A, porque tiene el menor error.", error: "error_menor", mensaje: "El error se midió en los estados del registro. La política de la red A lleva a otros estados, y cuesta 171, más que la regla actual. Además predice costos negativos, que aquí son imposibles." },
        { texto: "La red A, después de reemplazar por cero los valores negativos.", error: "recorta", tema: "sindatos", mensaje: "Cero también es un valor falso y muy atractivo cuando se minimiza. Los valores negativos indican que faltan datos en esos estados." },
        { texto: "La red B, porque su política es la de menor costo y sus valores son posibles. Antes de usarla conviene repetir la comparación con otras semillas.", ok: true },
        { texto: "La lineal, porque es más fácil de explicar.", error: "lineal", mensaje: "Que se pueda explicar es una ventaja, y mejora la regla actual en 2. La red B la mejora en 11. Habría que justificar por qué se renuncia a esa diferencia." } ] },
    { id: "M10", titulo: "Activación de salida", tipo: "clasificar", tema: "salida",
      categorias: { ninguna: "Ninguna", sigmoide: "Sigmoide", softmax: "Softmax", exponencial: "Exponencial" },
      pistas: { ninguna: "la cantidad puede ser positiva o negativa, y no tiene límites.", sigmoide: "es un solo número entre 0 y 1.", softmax: "son varios números positivos que suman 1.", exponencial: "es una cantidad positiva sin un máximo." },
      enunciado: "Una empresa de energía solar entrena varias redes. Escoja la activación de la capa de salida para cada predicción.",
      elementos: [
        { texto: "Ganancia o pérdida de mañana en la bolsa de energía", es: "ninguna", pista: { exponencial: "la exponencial es siempre positiva, y la red no podría predecir un día con pérdida." } },
        { texto: "Probabilidad de que un inversor falle esta semana", es: "sigmoide", pista: { softmax: "hay un solo suceso, que ocurre o no. Con una salida basta la sigmoide.", ninguna: "sin activación la red puede dar una probabilidad negativa o mayor que 1." } },
        { texto: "Probabilidades de cargar, descargar o no usar la batería en la próxima hora", es: "softmax", pista: { sigmoide: "tres sigmoides dan tres números entre 0 y 1 que no tienen por qué sumar 1. Las tres decisiones son excluyentes." } },
        { texto: "Desviación estándar de la demanda de la próxima hora", es: "exponencial", pista: { ninguna: "una desviación negativa no existe, y sin activación la red puede darla.", sigmoide: "la sigmoide no pasa de 1, y la desviación puede ser mayor." } },
        { texto: "Valor q de cada decisión, con las etiquetas centradas en su media", es: "ninguna", pista: { softmax: "los valores q son costos esperados. No son probabilidades ni suman 1.", exponencial: "después de restar la media hay etiquetas negativas." } } ] },
    { id: "M11", titulo: "Comparación de estructuras", tipo: "opcion", tema: "seleccion",
      enunciado: `Un estudiante compara redes para pronosticar el tiempo de atención de una línea de emergencias. Cada red se entrenó con cinco semillas y la misma tasa, 0,001, que se había ajustado para la primera.${tabla(["Red", "Parámetros", "Error de validación", "Error estándar"], [["1 capa de 32, ReLU", "353", "4,1", "0,2"], ["2 capas de 32, ReLU", "1.409", "4,0", "0,2"], ["3 capas de 128, ReLU", "34.433", "3,9", "0,2"], ["2 capas de 32, sigmoide", "1.409", "6,8", "0,3"]])}¿Qué se puede concluir?`,
      opciones: [
        { texto: "Conviene la de tres capas, porque tiene el menor error.", error: "menor", mensaje: "La ventaja es de 0,2 y el error estándar de cada red también es de 0,2. Con cinco semillas no se distinguen, y esa red tiene casi cien veces más parámetros que la primera." },
        { texto: "La sigmoide es peor que la ReLU en este problema.", error: "sigmoide", mensaje: "La tasa se ajustó para una red con ReLU. En la unidad de 10 camas, la sigmoide también parecía mucho peor con 0,001, y con 0,03 dio el mismo error que la ReLU. Hay que ajustar la tasa de cada red antes de compararlas." },
        { texto: "Entre las redes con ReLU conviene la de una capa. Para descartar la sigmoide falta ajustar su tasa.", ok: true },
        { texto: "Conviene medir las cuatro con los datos de prueba y escoger la mejor.", error: "prueba", tema: "validacion", mensaje: "Si la red se escoge con los datos de prueba, ya no quedan datos para medir su error sin optimismo. La selección se hace con validación." } ] },
  ];

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Capa con ReLU", tipo: "codigo", funcion: "capa", tema: "perceptron",
      enunciado: "Escriba la función que calcula la salida de una capa. <code>W</code> es una lista de filas, una por neurona, con el peso de cada entrada. <code>b</code> es la lista de sesgos y <code>x</code> la de entradas. Devuelva una lista con ReLU aplicada a lo que recibe cada neurona.",
      inicial: "def capa(W, b, x):\n    h = []\n    for fila, sesgo in zip(W, b):\n        # Calcule lo que recibe la neurona y aplique ReLU\n        pass\n    return h\n",
      prueba: `
def _z(W, b, x): return [sum(p * v for p, v in zip(f, x)) + s for f, s in zip(W, b)]
def correcta(W, b, x): return [max(z, 0) for z in _z(W, b, x)]
errores = [
  ("sin_hacer", lambda W, b, x: []),
  ("sin_relu", _z),
  ("sin_sesgo", lambda W, b, x: [max(z, 0) for z in _z(W, [0] * len(b), x)]),
  ("sesgo_despues", lambda W, b, x: [max(z, 0) + s for z, s in zip(_z(W, [0] * len(b), x), b)]),
  ("transpuesta", lambda W, b, x: [max(sum(W[j][i] * x[j] for j in range(min(len(W), len(x)))) + b[i], 0) if i < len(W[0]) else 0 for i in range(len(b))]),
  ("relu_por_termino", lambda W, b, x: [sum(max(p * v, 0) for p, v in zip(f, x)) + s for f, s in zip(W, b)]),
  ("valor_absoluto", lambda W, b, x: [abs(z) for z in _z(W, b, x)]),
  ("al_reves", lambda W, b, x: [min(z, 0) for z in _z(W, b, x)]),
]
casos = [([[1, 1], [1, -1]], [-1, 0], [1, 2]), ([[2, -1], [0.5, 3]], [1, -4], [2, 1]), ([[1, 0], [0, 1], [-1, -2]], [-3, 0.5, 4], [2, 1.5]), ([[-2, 4]], [-3], [1, 1])]
def describir(W, b, x): return f"W={W}, b={b} y x={x}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "La lista sale vacía. Falta agregar a h la salida de cada neurona." },
        { id: "sin_relu", mensaje: "Calcula bien lo que recibe cada neurona. Falta aplicar ReLU, es decir, max(z, 0)." },
        { id: "sin_sesgo", mensaje: "Falta sumar el sesgo de cada neurona antes de aplicar ReLU." },
        { id: "sesgo_despues", mensaje: "Suma el sesgo después de ReLU. El sesgo forma parte de lo que recibe la neurona, y por eso decide si se activa." },
        { id: "transpuesta", mensaje: "Recorre W por columnas. Cada fila tiene los pesos de una neurona." },
        { id: "relu_por_termino", mensaje: "Aplica ReLU a cada producto por separado. Se aplica una sola vez, a la suma completa." },
        { id: "valor_absoluto", mensaje: "Usa el valor absoluto. ReLU convierte los negativos en cero." },
        { id: "al_reves", mensaje: "Usa el mínimo con cero. ReLU es el máximo con cero." } ] },
    { id: "P2", titulo: "Error cuadrático medio", tipo: "codigo", funcion: "ecm", tema: "perdida",
      enunciado: "Escriba la función que recibe la lista de predicciones y la de etiquetas, y devuelve el error cuadrático medio, sin raíz.",
      inicial: "def ecm(predicciones, etiquetas):\n    return ...\n",
      prueba: `
def _d(p, y): return [a - b for a, b in zip(p, y)]
def correcta(p, y): return sum(e * e for e in _d(p, y)) / len(y)
errores = [
  ("suma", lambda p, y: sum(e * e for e in _d(p, y))),
  ("raiz", lambda p, y: correcta(p, y) ** 0.5),
  ("absoluto", lambda p, y: sum(abs(e) for e in _d(p, y)) / len(y)),
  ("sin_cuadrado", lambda p, y: sum(_d(p, y)) / len(y)),
  ("cuadrado_media", lambda p, y: (sum(_d(p, y)) / len(y)) ** 2),
  ("lista", lambda p, y: [e * e for e in _d(p, y)]),
  ("todas_parejas", lambda p, y: sum((a - b) ** 2 for a in p for b in y) / (len(p) * len(y))),
]
casos = [([5, 7, 1], [8, 6, 3]), ([50.0, 41.5], [55.5, 40.0]), ([1, 2, 3, 4], [2, 2, 5, 1])]
def describir(p, y): return f"predicciones={p} y etiquetas={y}"
`,
      errores: [
        { id: "suma", mensaje: "Suma los cuadrados y no los divide entre el número de datos." },
        { id: "raiz", mensaje: "Devuelve la raíz. Sirve para informar el error, pero aquí se pide sin raíz." },
        { id: "absoluto", mensaje: "Promedia los valores absolutos. Se pide el promedio de los cuadrados." },
        { id: "sin_cuadrado", mensaje: "Promedia los errores con su signo, y los positivos se compensan con los negativos." },
        { id: "cuadrado_media", mensaje: "Promedia primero y eleva al cuadrado después. Cada error se eleva al cuadrado antes de promediar." },
        { id: "lista", tema: "python", mensaje: "Devuelve la lista de los cuadrados. Falta promediarlos." },
        { id: "todas_parejas", tema: "pytorch", mensaje: "Compara cada predicción con todas las etiquetas. Es el mismo error que aparece en PyTorch cuando la salida tiene forma (n, 1) y las etiquetas (n)." } ] },
    { id: "P3", titulo: "Gradiente del modelo lineal", tipo: "codigo", funcion: "gradiente", tema: "gradiente",
      enunciado: "El modelo es ŷ = θ₀ + θ₁x₁ + … + θₖxₖ. <code>theta</code> es la lista de parámetros, con θ₀ primero. <code>X</code> es la lista de entradas, una lista por dato, y <code>y</code> la de etiquetas. Devuelva la lista de derivadas del <strong>error cuadrático medio</strong>, en el mismo orden de <code>theta</code>. La derivada de un cuadrado trae un 2.",
      inicial: "def gradiente(theta, X, y):\n    g = [0.0] * len(theta)\n    n = len(y)\n    for x, etiqueta in zip(X, y):\n        # 1. Prediga y calcule el error\n        # 2. Sume la contribución de este dato a cada derivada\n        pass\n    return g\n",
      prueba: `
def _g(th, X, y, dos=2, media=True, signo=1, entrada=True, inter=True):
    g = [0.0] * len(th)
    for x, t in zip(X, y):
        e = signo * ((th[0] if inter else 0) + sum(a * b for a, b in zip(th[1:], x)) - t)
        g[0] += dos * e / (len(y) if media else 1)
        for j, v in enumerate(x): g[j + 1] += dos * e * (v if entrada else 1) / (len(y) if media else 1)
    return g
def correcta(th, X, y): return _g(th, X, y)
errores = [
  ("sin_hacer", lambda th, X, y: [0.0] * len(th)),
  ("sin_dos", lambda th, X, y: _g(th, X, y, dos=1)),
  ("sin_promedio", lambda th, X, y: _g(th, X, y, media=False)),
  ("signo", lambda th, X, y: _g(th, X, y, signo=-1)),
  ("sin_entrada", lambda th, X, y: _g(th, X, y, entrada=False)),
  ("sin_intercepto", lambda th, X, y: _g(th, X, y, inter=False)),
  ("derivada_cero", lambda th, X, y: [0.0] + _g(th, X, y)[1:]),
]
casos = [([1.0, 2.0], [[1], [3], [4]], [4, 5, 11]), ([3.0, 5.0, 4.0], [[7, 5], [2, 1]], [56, 28]), ([0.5, -1.0], [[2], [-1]], [1, 3])]
def describir(th, X, y): return f"theta={th}, X={X} y y={y}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "Las derivadas salen en cero. Falta sumar la contribución de cada dato." },
        { id: "sin_dos", tema: "perdida", mensaje: "Falta el 2. Esa es la derivada de la mitad del error cuadrático medio, como en el ejemplo a mano." },
        { id: "sin_promedio", tema: "perdida", mensaje: "Suma las contribuciones y no las divide entre el número de datos." },
        { id: "signo", mensaje: "Calcula el error como etiqueta menos predicción, y las derivadas salen con el signo contrario." },
        { id: "sin_entrada", mensaje: "Falta multiplicar el error por la entrada que corresponde a cada parámetro. Solo la de θ₀ es 1." },
        { id: "sin_intercepto", mensaje: "La predicción no incluye θ₀." },
        { id: "derivada_cero", mensaje: "La derivada de θ₀ sale en cero. Su entrada es 1, así que recibe el promedio de los errores, por 2." } ] },
    { id: "P4", titulo: "Retropropagación con una capa oculta", tipo: "codigo", funcion: "atras", tema: "atras",
      enunciado: "La red es h = ReLU(<em>W</em>x + <em>b</em>) y ŷ = <em>v</em>·h + <em>c</em>, y la pérdida de un dato es ½(ŷ − y)². Devuelva las derivadas <code>(dW, db, dv, dc)</code>, con la misma forma que los parámetros. La función <code>adelante</code> ya calcula lo que recibe cada neurona, lo que entrega y la salida.",
      ayuda: `def adelante(W, b, v, c, x):
    z = [sum(p * e for p, e in zip(fila, x)) + s for fila, s in zip(W, b)]
    h = [max(k, 0) for k in z]
    return z, h, sum(p * k for p, k in zip(v, h)) + c
`,
      inicial: "def atras(W, b, v, c, x, y):\n    z, h, salida = adelante(W, b, v, c, x)\n    delta = ...\n    dv = ...\n    dc = ...\n    # Error que le corresponde a cada neurona oculta\n    db = ...\n    dW = ...\n    return dW, db, dv, dc\n",
      prueba: `
def _ad(W, b, v, c, x):
    z = [sum(p * e for p, e in zip(f, x)) + s for f, s in zip(W, b)]
    h = [max(k, 0) for k in z]
    return z, h, sum(p * k for p, k in zip(v, h)) + c
def _at(W, b, v, c, x, y, relu=True, signo=1, conv=True, dos=1, ent=True, dvz=False):
    z, h, s = _ad(W, b, v, c, x); d = signo * dos * (s - y)
    dj = [d * (p if conv else 1) * (1 if (k > 0 or not relu) else 0) for p, k in zip(v, z)]
    return [[q * (e if ent else 1) for e in x] for q in dj], dj, [d * k for k in (z if dvz else h)], d
def correcta(*a): return _at(*a)
errores = [
  ("sin_inactivas", lambda *a: _at(*a, relu=False)),
  ("signo", lambda *a: _at(*a, signo=-1)),
  ("sin_v", lambda *a: _at(*a, conv=False)),
  ("con_dos", lambda *a: _at(*a, dos=2)),
  ("sin_x", lambda *a: _at(*a, ent=False)),
  ("dv_con_z", lambda *a: _at(*a, dvz=True)),
  ("orden", lambda *a: tuple(_at(*a)[i] for i in (2, 3, 0, 1))),
]
casos = [([[1, 1], [1, -1]], [-1, 0], [2, 3], 1, [1, 2], 8), ([[2, -1], [0.5, 1]], [1, -1], [1, -2], 0.5, [3, 1], 2), ([[1, 2, 0], [-1, 0, 1]], [0, -1], [0.5, 2], -1, [2, 1, 1], 4)]
def describir(W, b, v, c, x, y): return f"W={W}, b={b}, v={v}, c={c}, x={x} y y={y}"
`,
      errores: [
        { id: "sin_inactivas", mensaje: "Les asigna error a las neuronas inactivas. Si z es menor o igual que cero, la salida de la neurona no cambia con sus pesos y la derivada es cero." },
        { id: "signo", tema: "gradiente", mensaje: "El error es la salida menos la etiqueta. Está calculado al revés." },
        { id: "sin_v", mensaje: "El error de cada neurona oculta se obtiene multiplicando delta por su peso de salida v. Falta ese factor." },
        { id: "con_dos", tema: "perdida", mensaje: "Sobra un 2. Con la pérdida ½(ŷ − y)² la derivada respecto de la salida es ŷ − y." },
        { id: "sin_x", mensaje: "En dW falta multiplicar el error de la neurona por cada entrada." },
        { id: "dv_con_z", mensaje: "En dv usa lo que la neurona recibió. El peso de salida multiplica a lo que entregó, que es h." },
        { id: "orden", tema: "python", mensaje: "Las derivadas están bien calculadas. El orden que se pide es dW, db, dv, dc." } ] },
    { id: "P5", titulo: "Parada temprana", tipo: "codigo", funcion: "entrenar", tema: "validacion",
      enunciado: "Escriba el ciclo de entrenamiento con parada temprana. <code>paso(theta)</code> devuelve los parámetros después de un paso, y <code>error_val(theta)</code> el error de validación. Revise el error después de cada paso. Conserve los parámetros con el menor error, y si pasan <code>paciencia</code> revisiones seguidas sin una mejora estricta, termine. Devuelva <code>(mejor, cual)</code>, donde <code>cual</code> es el número del paso en que se obtuvo el mejor. El paso 0 son los parámetros iniciales.",
      inicial: "def entrenar(theta, paso, error_val, pasos, paciencia):\n    mejor, menor, cual = theta, error_val(theta), 0\n    sin_mejora = 0\n    for k in range(1, pasos + 1):\n        theta = paso(theta)\n        # Compare con el menor error y decida si termina\n\n    return mejor, cual\n",
      prueba: `
def _en(t, paso, err, pasos, pac, igual=False, reinicia=True, ultimo=False, inicial=True, parar=True, maximo=False):
    mejor, menor, cual, sin = t, err(t) if inicial else float("inf"), 0, 0
    for k in range(1, pasos + 1):
        t = paso(t); e = err(t)
        if (e > menor if maximo else (e < menor or (igual and e == menor))): mejor, menor, cual = t, e, k; sin = 0 if reinicia else sin
        else:
            sin += 1
            if parar and sin >= pac: break
    return (t, k) if ultimo else (mejor, cual)
def correcta(*a): return _en(*a)
errores = [
  ("sin_hacer", lambda t, p, e, n, q: (t, 0)),
  ("ultimo", lambda *a: _en(*a, ultimo=True)),
  ("primera_subida", lambda t, p, e, n, q: _en(t, p, e, n, 1)),
  ("sin_parar", lambda *a: _en(*a, parar=False)),
  ("no_reinicia", lambda *a: _en(*a, reinicia=False)),
  ("empates", lambda *a: _en(*a, igual=True)),
  ("espera_otra", lambda t, p, e, n, q: _en(t, p, e, n, q + 1)),
  ("mayor", lambda *a: _en(*a, maximo=True)),
]
class _Tabla:
    def __init__(self, v): self.v = v
    def __call__(self, t): return self.v[min(int(round(t / 0.5)), len(self.v) - 1)]
_avanza = lambda t: t + 0.5
A = [9, 7, 7.5, 6, 6.2, 5, 5.1, 5.3, 5.2, 3, 2, 2.5]
B = [4, 4.5, 4.2, 4.4, 1, 1.2]
C = [8, 6, 6, 6.5, 5, 5, 5.5, 5.8, 1]
D = [9, 8, 8.5, 7, 7.5, 6, 6.5, 4]
E = [5, 6, 6.5, 6.2, 6.4, 1]
casos = [(0.0, _avanza, _Tabla(A), 11, 3), (0.0, _avanza, _Tabla(B), 5, 3), (0.0, _avanza, _Tabla(C), 8, 3), (0.0, _avanza, _Tabla(D), 7, 3), (0.0, _avanza, _Tabla(E), 5, 3), (0.0, _avanza, _Tabla(A), 4, 3)]
def describir(t, p, e, n, q): return f"theta inicial 0, cada paso suma 0,5, errores de validación {e.v}, pasos={n} y paciencia={q}"
`,
      errores: [
        { id: "sin_hacer", mensaje: "Devuelve siempre los parámetros iniciales. Falta comparar el error de cada paso con el menor." },
        { id: "ultimo", mensaje: "Devuelve los parámetros del último paso. Se conservan los que tuvieron el menor error de validación." },
        { id: "primera_subida", mensaje: "Termina la primera vez que el error no mejora. El error de validación oscila, y por eso se esperan varias revisiones." },
        { id: "sin_parar", mensaje: "Entrena todos los pasos y devuelve el mejor. Falta terminar cuando se acaba la paciencia." },
        { id: "no_reinicia", mensaje: "El contador de revisiones sin mejora no vuelve a cero cuando hay una mejora." },
        { id: "empates", mensaje: "Un error igual al menor cuenta como mejora. Se pide una mejora estricta." },
        { id: "espera_otra", mensaje: "Espera una revisión más de las que indica la paciencia. Termina cuando el contador llega a ese número." },
        { id: "mayor", mensaje: "Conserva los parámetros con el mayor error." } ] },
    { id: "P6", titulo: "Selección de la red más pequeña", tipo: "codigo", funcion: "elegir", tema: "seleccion",
      enunciado: "<code>errores</code> tiene una lista por cada red, con su error de validación en cada semilla, y <code>parametros</code> tiene el número de parámetros de cada red. Busque la red con el menor error promedio y calcule su error estándar, que es la desviación estándar muestral dividida por la raíz del número de semillas. Entre las redes cuyo error promedio no supera al menor más ese error estándar, devuelva la posición de la que tiene menos parámetros.",
      inicial: "from statistics import mean, stdev\n\ndef elegir(errores, parametros):\n    promedios = [mean(e) for e in errores]\n    mejor = ...\n    limite = ...\n    return ...\n",
      prueba: `
from statistics import mean as _m, stdev as _s, pstdev as _p
def _el(E, P, dt=None, centro=_m, resta=False, peor=False):
    pr = [centro(e) for e in E]; b = min(range(len(E)), key=lambda i: pr[i]); d = (dt or (lambda e: _s(e) / len(e)**.5))(E[b])
    lim = pr[b] - d if resta else pr[b] + d; c = [i for i in range(len(E)) if pr[i] <= lim + 1e-12] or [b]
    return (max if peor else min)(c, key=lambda i: P[i])
def correcta(E, P): return _el(E, P)
errores = [
  ("menor_error", lambda E, P: min(range(len(E)), key=lambda i: _m(E[i]))),
  ("mas_pequena", lambda E, P: min(range(len(E)), key=lambda i: P[i])),
  ("sin_raiz", lambda E, P: _el(E, P, _s)),
  ("mejor_semilla", lambda E, P: _el(E, P, centro=min)),
  ("mas_grande", lambda E, P: _el(E, P, peor=True)),
  ("propio", lambda E, P: min((i for i in range(len(E)) if _m(E[i]) - _s(E[i]) / len(E[i])**.5 <= min(_m(e) for e in E)), key=lambda i: P[i])),
]
casos = [([[2.9, 3.1, 3.0, 3.2], [2.0, 2.2, 2.4, 2.2], [2.0, 2.3, 2.1, 2.2]], [33, 129, 1185]), ([[2.5, 2.4, 2.6, 2.5], [2.0, 2.6, 2.2, 2.4], [2.9, 2.8, 3.1, 3.0]], [129, 1185, 17025]),
  ([[1.2, 9.0, 8.0, 7.0], [2.0, 2.2, 2.4, 2.2], [2.1, 2.4, 2.2, 2.3]], [33, 1185, 513]), ([[3.1, 1.4, 3.4, 2.1], [2.1, 2.2, 2.0, 2.1], [2.2, 2.1, 2.0, 2.2]], [105, 1185, 2241])]
def describir(E, P): return f"errores={E} y parametros={P}"
`,
      errores: [
        { id: "menor_error", mensaje: "Devuelve la red con el menor error promedio. Falta aceptar las que no se distinguen de ella y escoger la más pequeña." },
        { id: "mas_pequena", mensaje: "Devuelve la red con menos parámetros, sin mirar su error. Primero se descartan las que superan el límite." },
        { id: "sin_raiz", mensaje: "El límite usa la desviación estándar. Falta dividirla por la raíz del número de semillas." },
        { id: "mejor_semilla", tema: "validacion", mensaje: "Compara la mejor semilla de cada red. Una red que acierta en una semilla y falla en las demás parecería buena. Use el promedio." },
        { id: "mas_grande", mensaje: "Acepta las redes correctas y escoge la de más parámetros. Se pide la de menos." },
        { id: "propio", mensaje: "El límite se calcula una sola vez, con el error estándar de la red que tiene el menor promedio. Aquí cada red usa el suyo, y las que varían mucho resultan favorecidas." } ] },
  ];

  const api = { id: "s03", titulo: "Semana 3 · Redes neuronales", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se decide qué recibe la red, se calculan a mano su salida y sus gradientes, y se escogen la activación de salida, la estructura y la función con datos de validación. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las partes de una red se programan con listas de Python, sin bibliotecas, para ver lo que PyTorch hace por dentro. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s03 = api;
})(typeof window !== "undefined" ? window : globalThis);
