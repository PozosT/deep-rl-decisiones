// Ejercicios de la semana 13. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s13/capitulo.html", LEC = "../semanas/s13/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    modelo: ["Formulación", CAP + "#modelo"],
    fijas: ["Rutas calculadas antes de salir", CAP + "#fijas"],
    retorno: ["Decisión de volver a la planta", CAP + "#retorno"],
    atencion: ["Modelo de atención", CAP + "#atencion"],
    reinforce: ["Entrenamiento con REINFORCE", CAP + "#reinforce"],
    resultados: ["Resultados", CAP + "#resultados"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Límite del estudio italiano", tipo: "opcion", tema: "lectura",
      enunciado: "Según la lectura, ¿qué limitación tiene el estudio de la empresa italiana?",
      opciones: [
        { texto: "Las rutas se calcularon con la cantidad promedio de cada proveedor.", ok: true },
        { texto: "Las rutas nuevas eran más largas que las anteriores.", error: "largas", mensaje: "Pasaron de 254 a 235 kilómetros. La limitación está en los datos que se usaron." },
        { texto: "El estudio solo tenía dos proveedores.", error: "dos", mensaje: "Eran 36 proveedores. El ejemplo de dos fincas es de la lectura." } ] },
    { id: "L2", titulo: "Sentido del recorrido", tipo: "opcion", tema: "lectura",
      enunciado: "En el ejemplo, ¿por qué conviene ir primero a la finca B, que es la más lejana?",
      opciones: [
        { texto: "Porque el recorrido planeado es más corto en ese sentido.", error: "plan", mensaje: "El recorrido planeado mide 23 kilómetros en los dos sentidos." },
        { texto: "Porque en ese sentido la leche siempre cabe.", error: "cabe", mensaje: "Si las dos fincas entregan 7.000 litros no cabe en ninguno de los dos sentidos." },
        { texto: "Porque si la leche no cabe, el viaje adicional es a la finca cercana.", ok: true } ] },
    { id: "L3", titulo: "Decisión en el camino", tipo: "opcion", tema: "lectura",
      enunciado: "El camión está en la A, que entregó 7.000 litros. ¿Por qué conviene volver a la planta si todavía tiene espacio?",
      opciones: [
        { texto: "Porque es seguro que la leche de la B no cabe.", error: "seguro", mensaje: "Cabe si la B entrega 3.000 litros, que ocurre con probabilidad 1/2." },
        { texto: "Porque volver agrega pocos kilómetros y evita un viaje de 20 que ocurre la mitad de las veces.", ok: true },
        { texto: "Porque un camión siempre debe volver después de cada finca.", error: "siempre", mensaje: "Si la A hubiera entregado 3.000 litros, convendría seguir." } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d === undefined ? 4 : d)) / 10 ** (d === undefined ? 4 : d), con = x => String(x).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const suma = x => x.reduce((a, b) => a + b, 0);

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

  const exps = z => z.map(Math.exp), reparto = z => { const e = exps(z), t = suma(e); return e.map(x => x / t); };

  const modelamiento = [
    { id: "M1", titulo: "Elementos de la recolección de aceite usado", tipo: "clasificar", tema: "modelo", categorias: partes, pistas: pistasP,
      enunciado: "Una empresa recoge aceite de cocina usado en restaurantes para producir combustible. La cantidad de cada restaurante se conoce cuando el camión llega. El conductor decide a cuál va después o si regresa a la bodega. Clasifique cada elemento.",
      elementos: [
        { texto: "El espacio que le queda al camión", es: "estado" },
        { texto: "Los restaurantes que faltan por visitar y el lugar donde está el camión", es: "estado" },
        { texto: "El siguiente lugar al que va el camión", es: "decision" },
        { texto: "Los litros que tiene el próximo restaurante", es: "azar" },
        { texto: "Los kilómetros de cada tramo", es: "costo" },
        { texto: "La capacidad del camión y las distancias entre los restaurantes", es: "dato" } ] },
    { id: "M2", titulo: "Recorrido esperado de una ruta fija", tipo: "numero", tema: "lectura", tolerancia: 0.011,
      datos: g => { const a = g.entero(3, 8), b = g.entero(9, 15); return { a, b, c: g.entero(b - a + 1, b + a - 1), p: g.uno([.2, .3, .4, .5]) }; },
      enunciado: d => `La finca A está a ${d.a} km de la planta, la B está a ${d.b} y entre las dos hay ${d.c}. Cada una entrega mucha leche con probabilidad ${con(d.p)}, y una no depende de la otra. Si las dos entregan mucha, la leche de la segunda no cabe, y el camión va a la planta, vuelve a esa finca y regresa. En los otros casos todo cabe. Calcule los kilómetros planeados, el promedio si va primero a la A y el promedio si va primero a la B.`,
      casillas: ["Kilómetros planeados", "Promedio, primero la A", "Promedio, primero la B"],
      solucion: d => { const t = d.a + d.b + d.c; return [t, redondo(t + d.p * d.p * 2 * d.b), redondo(t + d.p * d.p * 2 * d.a)]; },
      errores: [
        { id: "cambiadas", valor: d => { const t = d.a + d.b + d.c; return [t, redondo(t + d.p * d.p * 2 * d.a), redondo(t + d.p * d.p * 2 * d.b)]; }, mensaje: "El viaje adicional es a la segunda finca del recorrido, no a la primera." },
        { id: "una", valor: d => { const t = d.a + d.b + d.c; return [t, redondo(t + d.p * 2 * d.b), redondo(t + d.p * 2 * d.a)]; }, mensaje: "El problema ocurre si las dos entregan mucha leche. Se multiplican las dos probabilidades." },
        { id: "ida", valor: d => { const t = d.a + d.b + d.c; return [t, redondo(t + d.p * d.p * d.b), redondo(t + d.p * d.p * d.a)]; }, mensaje: "Contó solo la ida del viaje adicional. El camión va a la finca y regresa." },
        { id: "seguro", valor: d => { const t = d.a + d.b + d.c; return [t, t + 2 * d.b, t + 2 * d.a]; }, mensaje: "El viaje adicional no ocurre siempre. Se multiplica por su probabilidad." } ],
      general: "El recorrido planeado es la suma de los tres tramos. Al promedio se le suma dos veces la distancia de la segunda finca, por la probabilidad de que las dos entreguen mucha leche." },
    { id: "M3", titulo: "Seguir o volver", tipo: "numero", tema: "retorno", tolerancia: 0.006,
      datos: g => { for (;;) { const a = g.entero(3, 12), b = g.entero(8, 18), c = g.entero(4, 14), s = a + b - c; if (s > 0 && s < 1.6 * b && c > Math.abs(a - b)) return { a, b, c, p: g.uno([.1, .2, .3, .4, .5, .6]) }; } },
      enunciado: d => `El camión está en una finca a ${d.a} km de la planta. La única que falta está a ${d.c} km del camión y a ${d.b} km de la planta. Con probabilidad ${con(d.p)} su leche no cabe en el espacio que queda. En ese caso el camión va a la planta, vuelve por el resto y regresa. Calcule los kilómetros esperados si sigue, los kilómetros si vuelve antes a la planta y la probabilidad desde la que conviene volver.`,
      casillas: ["Kilómetros esperados si sigue", "Kilómetros si vuelve antes", "Probabilidad desde la que conviene volver"],
      solucion: d => [redondo(d.c + d.b + d.p * 2 * d.b), d.a + 2 * d.b, redondo((d.a + d.b - d.c) / (2 * d.b))],
      errores: [
        { id: "sin_falla", valor: d => [d.c + d.b, d.a + 2 * d.b, redondo((d.a + d.b - d.c) / (2 * d.b))], mensaje: "A los kilómetros de seguir les falta el viaje adicional por su probabilidad." },
        { id: "sin_regreso", valor: d => [redondo(d.c + d.p * 2 * d.b), d.a + d.b, redondo((d.a + d.b - d.c) / (2 * d.b))], mensaje: "Falta el tramo final. En las dos opciones el camión termina en la planta." },
        { id: "una_vez", valor: d => [redondo(d.c + d.b + d.p * d.b), d.a + 2 * d.b, redondo((d.a + d.b - d.c) / d.b)], mensaje: "El viaje adicional tiene ida y regreso." } ],
      general: "Seguir cuesta el tramo hasta la finca, el regreso y la probabilidad por dos veces la distancia de la finca a la planta. Volver antes cuesta el tramo a la planta y un viaje completo. En el límite, los dos son iguales." },
    { id: "M4", titulo: "Una parada del camión", tipo: "numero", tema: "modelo", tolerancia: 0.011,
      datos: g => { const e = g.entero(2, 9), q = g.entero(1, 9); return { e, q, km: g.entero(3, 15), t: g.entero(20, 60), v: g.entero(4, 16) }; },
      enunciado: d => `El camión lleva ${d.t} km recorridos y le quedan ${d.e} mil litros de espacio. Va a una finca que está a ${d.km} km y encuentra ${d.q} mil litros. Carga lo que cabe. Después va a la planta, que está a ${d.v} km, y descarga. La capacidad del camión es de 10 mil litros. Calcule los miles de litros que quedan en la finca, el espacio que le queda al camión al salir de la finca y los kilómetros recorridos al llegar a la planta.`,
      casillas: ["Miles de litros en la finca", "Espacio al salir de la finca", "Kilómetros al llegar a la planta"],
      solucion: d => [Math.max(d.q - d.e, 0), Math.max(d.e - d.q, 0), d.t + d.km + d.v],
      errores: [
        { id: "no_carga", valor: d => d.q > d.e ? [d.q, d.e, d.t + d.km + d.v] : [d.q - d.e, d.e - d.q, d.t + d.km + d.v], mensaje: "Revise lo que se carga. Es el menor valor entre el espacio y la leche, y ninguna de las dos cantidades puede quedar negativa." },
        { id: "lleno", valor: d => [Math.max(d.q - d.e, 0), 10, d.t + d.km + d.v], mensaje: "El espacio vuelve a 10 cuando el camión descarga en la planta. Se pide el espacio al salir de la finca." },
        { id: "sin_antes", valor: d => [Math.max(d.q - d.e, 0), Math.max(d.e - d.q, 0), d.km + d.v], mensaje: "Faltan los kilómetros que el camión ya llevaba." } ],
      general: "Se carga el menor valor entre el espacio y la leche. Lo que no se carga queda en la finca, y el espacio disminuye en lo cargado." },
    { id: "M5", titulo: "Pesos de atención", tipo: "numero", tema: "atencion", tolerancia: 0.006,
      datos: g => ({ z: [g.entero(-1, 2), g.entero(-1, 2), g.entero(-1, 2)], v: [g.entero(1, 9), g.entero(1, 9), g.entero(1, 9)] }),
      enunciado: d => `El camión compara su situación con tres fincas y obtiene un puntaje para cada una. Cada finca tiene además un número que entrega como mensaje.${tabla(["Finca", "A", "B", "C"], [["Puntaje", ...d.z.map(con)], ["Mensaje", ...d.v]])}Los pesos de atención son proporcionales a e elevado al puntaje y suman 1. Calcule el peso de la A, el de la B y el número que recibe el camión, que es el promedio de los mensajes con esos pesos. Use al menos dos decimales.`,
      casillas: ["Peso de la A", "Peso de la B", "Número que recibe el camión"],
      solucion: d => { const w = reparto(d.z); return [redondo(w[0]), redondo(w[1]), redondo(suma(w.map((x, i) => x * d.v[i])))]; },
      errores: [
        { id: "sin_repartir", valor: d => { const w = exps(d.z); return [redondo(w[0]), redondo(w[1]), redondo(suma(w.map((x, i) => x * d.v[i])))]; }, mensaje: "Falta dividir por la suma de las tres exponenciales. Los pesos deben sumar 1." },
        { id: "promedio", valor: d => { const w = reparto(d.z); return [redondo(w[0]), redondo(w[1]), redondo(suma(d.v) / 3)]; }, mensaje: "Los pesos son correctos. El número que recibe el camión usa esos pesos y no un promedio simple." },
        { id: "maximo", valor: d => { const w = reparto(d.z); return [redondo(w[0]), redondo(w[1]), d.v[d.z.indexOf(Math.max(...d.z))]]; }, mensaje: "Tomó el mensaje de la finca con mayor puntaje. La atención combina los tres según su peso." } ],
      general: "Se calcula e elevado a cada puntaje y se divide por la suma. El número que recibe el camión es la suma de cada peso por su mensaje." },
    { id: "M6", titulo: "Compatibilidad y probabilidad", tipo: "numero", tema: "atencion", tolerancia: 0.006,
      datos: g => { const v = () => Array.from({ length: 4 }, () => g.entero(-1, 2)); return { q: v(), a: v(), b: v(), c: v() }; },
      enunciado: d => `La situación del camión se representa con el vector q = (${d.q.map(con).join("; ")}). Tres fincas tienen los vectores A = (${d.a.map(con).join("; ")}), B = (${d.b.map(con).join("; ")}) y C = (${d.c.map(con).join("; ")}). La compatibilidad es el producto punto con q dividido por la raíz de la dimensión, que es 4. La C ya se visitó, así que no se puede escoger. Calcule la compatibilidad de la A, la de la B y la probabilidad de ir a la A.`,
      casillas: ["Compatibilidad de la A", "Compatibilidad de la B", "Probabilidad de ir a la A"],
      solucion: d => { const f = x => suma(x.map((y, i) => y * d.q[i])) / 2; return [f(d.a), f(d.b), redondo(reparto([f(d.a), f(d.b)])[0])]; },
      errores: [
        { id: "sin_raiz", valor: d => { const f = x => suma(x.map((y, i) => y * d.q[i])); return [f(d.a), f(d.b), redondo(reparto([f(d.a), f(d.b)])[0])]; }, mensaje: "Falta dividir por la raíz de la dimensión, que es 2." },
        { id: "con_c", valor: d => { const f = x => suma(x.map((y, i) => y * d.q[i])) / 2; return [f(d.a), f(d.b), redondo(reparto([f(d.a), f(d.b), f(d.c)])[0])]; }, mensaje: "Incluyó la C en el reparto. Ya se visitó y se descarta antes de calcular las probabilidades." },
        { id: "dimension", valor: d => { const f = x => suma(x.map((y, i) => y * d.q[i])) / 4; return [f(d.a), f(d.b), redondo(reparto([f(d.a), f(d.b)])[0])]; }, mensaje: "Dividió por la dimensión. Se divide por su raíz cuadrada." } ],
      general: "El producto punto multiplica posición por posición y suma. Se divide por 2, y las probabilidades se reparten solo entre la A y la B." },
    { id: "M7", titulo: "Ventaja frente a los otros recorridos", tipo: "numero", tema: "reinforce", tolerancia: 0.011,
      datos: g => ({ k: Array.from({ length: 4 }, () => g.entero(24, 40) * 10) }),
      enunciado: d => `En la misma región y con las mismas cantidades se simularon cuatro recorridos que comienzan en fincas distintas.${tabla(["Recorrido", 1, 2, 3, 4], [["Kilómetros", ...d.k]])}La referencia de cada recorrido es el promedio de los otros tres. La ventaja es sus kilómetros menos la referencia. Calcule la referencia y la ventaja del recorrido 1. Como se minimizan kilómetros, una ventaja negativa aumenta la probabilidad de las decisiones de ese recorrido. ¿En cuántos de los cuatro aumenta?`,
      casillas: ["Referencia del recorrido 1", "Ventaja del recorrido 1", "Recorridos cuya probabilidad aumenta"],
      solucion: d => { const r = d.k.map(x => (suma(d.k) - x) / 3); return [redondo(r[0]), redondo(d.k[0] - r[0]), d.k.filter((x, i) => x < r[i]).length]; },
      errores: [
        { id: "todos", valor: d => { const m = suma(d.k) / 4; return [redondo(m), redondo(d.k[0] - m), d.k.filter(x => x < m).length]; }, mensaje: "Incluyó el propio recorrido en la referencia. Se promedian los otros tres." },
        { id: "signo", valor: d => { const r = d.k.map(x => (suma(d.k) - x) / 3); return [redondo(r[0]), redondo(r[0] - d.k[0]), d.k.filter((x, i) => x < r[i]).length]; }, mensaje: "El signo de la ventaja está invertido. Son los kilómetros del recorrido menos la referencia." } ],
      general: "La referencia es la suma de los otros tres dividida por 3. Se resta de los kilómetros del recorrido, y se cuentan los que quedan con ventaja negativa." },
    { id: "M8", titulo: "Ahorro de unir dos rutas", tipo: "numero", tema: "fijas", tolerancia: 0.011,
      datos: g => { for (;;) { const a = g.entero(6, 18), b = g.entero(6, 18), c = g.entero(3, 16); if (c < a + b - 2 && c > Math.abs(a - b)) return { a, b, c, ma: g.entero(20, 55), mb: g.entero(20, 55), k: g.uno([80, 85, 90]) }; } },
      enunciado: d => `Dos fincas se visitan hoy en viajes separados. La A está a ${d.a} km de la planta y la B a ${d.b}. Entre ellas hay ${d.c} km. Sus cantidades promedio son el ${d.ma} % y el ${d.mb} % de la capacidad del camión. ¿Cuántos kilómetros se ahorran si se visitan en un solo viaje? ¿Qué porcentaje de la capacidad ocupa ese viaje en promedio? El plan deja un margen y solo admite viajes de hasta el ${d.k} %. Escriba 1 si las une y 0 si no.`,
      casillas: ["Kilómetros que se ahorran", "Porcentaje de la capacidad", "¿Las une? (1 o 0)"],
      solucion: d => [d.a + d.b - d.c, d.ma + d.mb, +(d.ma + d.mb <= d.k)],
      errores: [
        { id: "recorrido", valor: d => [d.a + d.b + d.c, d.ma + d.mb, +(d.ma + d.mb <= d.k)], mensaje: "Dio la longitud del viaje conjunto. El ahorro es la diferencia entre los dos viajes separados y el conjunto." },
        { id: "doble", valor: d => [2 * (d.a + d.b) - d.c, d.ma + d.mb, +(d.ma + d.mb <= d.k)], mensaje: "En el viaje conjunto también se recorren el primer tramo y el último. Réstelos." },
        { id: "sin_margen", valor: d => [d.a + d.b - d.c, d.ma + d.mb, d.ma + d.mb <= d.k ? 0 : 1], mensaje: "Revise la comparación con el límite del plan. Las une solo si el porcentaje no lo supera." } ],
      general: "Los viajes separados miden 2(a + b) y el conjunto mide a + c + b. La diferencia es a + b − c. Se unen si el ahorro es positivo y la suma de las cantidades no pasa del límite." },
    { id: "M9", titulo: "Recomendación al jefe de transporte", tipo: "opcion", tema: "resultados",
      enunciado: `Se compararon cuatro maneras de recorrer veinte fincas, con las mismas cantidades simuladas.${tabla(["Manera de decidir", "Kilómetros promedio"], [["Rutas fijas con los promedios", 306], ["Rutas fijas con margen", 301], ["Un orden fijo y una tabla que dice cuándo volver", 277], ["Modelo de atención", 277]])}El jefe de transporte quiere instalar la red. ¿Qué se le responde?`,
      opciones: [
        { texto: "Que la instale, porque es el método más moderno y tiene el menor número de kilómetros.", error: "moderno", mensaje: "La tabla recorre lo mismo. Si dos métodos dan el mismo resultado se prefiere el que el conductor puede entender y revisar." },
        { texto: "Que la mejora viene de decidir en el camino cuándo volver. La tabla obtiene lo mismo, se imprime cada mañana y es más fácil de vigilar.", ok: true },
        { texto: "Que conserve las rutas fijas, porque la red no fue mejor que la tabla.", error: "nada", mensaje: "Las rutas fijas recorren por lo menos 24 kilómetros más que las otras dos. La mejora existe, y no requiere la red." },
        { texto: "Que no se puede decidir hasta entrenar la red durante más tiempo.", error: "esperar", mensaje: "Ya hay una manera de decidir que mejora las rutas de hoy. Se puede comenzar con ella y volver a comparar después." } ] },
  ].map(sinEmpates);

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Kilómetros de una ruta fija", tipo: "codigo", funcion: "kilometros", tema: "fijas",
      enunciado: "<code>D[i][j]</code> es la distancia entre los puntos i y j, y la planta es el 0. El camión sale con espacio <code>cap</code> y visita las fincas de <code>orden</code>. <code>q[j]</code> es la leche de la finca j, que nunca pasa de <code>cap</code>. Si no cabe, carga lo que puede, va a la planta, vuelve a la misma finca y carga el resto. Al final regresa a la planta. Devuelva los kilómetros.",
      inicial: "def kilometros(orden, D, q, cap):\n    km, donde, espacio = 0, 0, cap\n    for j in orden:\n        ...\n    return km\n",
      prueba: `
def _k(o, D, q, cap, extra=lambda D, j: 2 * D[j][0], tras=lambda cap, e, x: cap - (x - e), final=True):
    km, i, e = 0, 0, cap
    for j in o:
        km += D[i][j]; i = j
        if q[j] <= e: e -= q[j]
        else: km += extra(D, j); e = tras(cap, e, q[j])
    return km + (D[i][0] if final else 0)
def correcta(o, D, q, cap): return _k(o, D, q, cap)
errores = [
  ("sin_falla", lambda o, D, q, cap: _k(o, D, q, cap, lambda D, j: 0)),
  ("una_vez", lambda o, D, q, cap: _k(o, D, q, cap, lambda D, j: D[j][0])),
  ("sin_final", lambda o, D, q, cap: _k(o, D, q, cap, final=False)),
  ("resto", lambda o, D, q, cap: _k(o, D, q, cap, tras=lambda c, e, x: c - x)),
  ("lleno", lambda o, D, q, cap: _k(o, D, q, cap, tras=lambda c, e, x: c)),
]
_D = [[0, 4, 10, 7], [4, 0, 9, 5], [10, 9, 0, 6], [7, 5, 6, 0]]
casos = [([1, 2, 3], _D, [0, 6, 7, 6], 10), ([1, 2, 3], _D, [0, 6, 7, 8], 10), ([2, 1], _D, [0, 3, 3, 0], 10), ([3, 2, 1], _D, [0, 5, 5, 6], 10)]
def describir(o, D, q, cap): return f"orden={o}, D={D}, q={q} y cap={cap}"
`,
      errores: [
        { id: "sin_falla", mensaje: "No agrega ningún viaje cuando la leche no cabe." },
        { id: "una_vez", mensaje: "Agrega solo la ida a la planta. El camión también vuelve a la finca." },
        { id: "sin_final", mensaje: "Falta el regreso a la planta al terminar." },
        { id: "resto", mensaje: "Después de volver, descuenta toda la leche de la finca. Una parte ya se había cargado en la primera visita." },
        { id: "lleno", mensaje: "Después de volver, deja el camión vacío. Falta descontar el resto que se cargó en la segunda visita." } ] },
    { id: "P2", titulo: "Decidir si se vuelve a la planta", tipo: "codigo", funcion: "volver", tema: "retorno",
      enunciado: "El camión está en un punto a <code>a</code> km de la planta. La siguiente finca está a <code>c</code> km del camión y a <code>b</code> km de la planta. <code>registro</code> tiene las cantidades que esa finca entregó en días anteriores, y <code>espacio</code> es lo que le queda al camión. La probabilidad de que no quepa es la fracción de los días con más leche que el espacio. Devuelva <code>True</code> si esa probabilidad por 2b es mayor que el desvío, que es a + b − c.",
      inicial: "def volver(a, b, c, espacio, registro):\n    p = ...\n    return ...\n",
      prueba: `
def _p(e, R): return sum(x > e for x in R) / len(R)
def correcta(a, b, c, e, R): return _p(e, R) * 2 * b > a + b - c
errores = [
  ("una_vez", lambda a, b, c, e, R: _p(e, R) * b > a + b - c),
  ("promedio", lambda a, b, c, e, R: sum(R) / len(R) > e),
  ("cabe", lambda a, b, c, e, R: (1 - _p(e, R)) * 2 * b > a + b - c),
  ("desvio", lambda a, b, c, e, R: _p(e, R) * 2 * b > a + b),
  ("al_reves", lambda a, b, c, e, R: _p(e, R) * 2 * b < a + b - c),
]
casos = [(5, 14, 14, 3, [2, 8, 8, 8, 7]), (6, 5, 3, 6, [6, 9, 7, 1, 9]), (5, 12, 9, 3, [8, 9, 7, 5, 4]), (11, 12, 22, 4, [4, 9, 2, 4, 6]), (10, 14, 5, 7, [9, 10, 7, 7, 10]), (5, 13, 9, 4, [4, 9, 9, 4, 7])]
def describir(a, b, c, e, R): return f"a={a}, b={b}, c={c}, espacio={e} y registro={R}"
`,
      errores: [
        { id: "una_vez", mensaje: "El viaje adicional tiene ida y regreso. Se multiplica por 2b." },
        { id: "promedio", mensaje: "Compara la cantidad promedio con el espacio. Aunque el promedio quepa, la probabilidad de que no quepa puede ser alta." },
        { id: "cabe", mensaje: "Usa la probabilidad de que la leche sí quepa." },
        { id: "desvio", mensaje: "Al desvío le falta restar el tramo c, que no se recorre si se vuelve antes a la planta." },
        { id: "al_reves", mensaje: "La comparación está al revés. Se vuelve si el viaje adicional esperado es mayor que el desvío." } ] },
    { id: "P3", titulo: "Atención", tipo: "codigo", funcion: "atender", tema: "atencion",
      enunciado: "<code>q</code> es el vector del camión. <code>K</code> y <code>V</code> tienen un vector por finca. El puntaje de una finca es el producto punto de q con su vector de K, dividido por la raíz de la longitud de q. Los pesos son las exponenciales de los puntajes divididas por su suma. Devuelva la suma de los vectores de V multiplicados por su peso.",
      inicial: "from math import exp, sqrt\n\ndef atender(q, K, V):\n    puntajes = ...\n    pesos = ...\n    return ...\n",
      prueba: `
from math import exp, sqrt
def _a(q, K, V, r=None, reparte=True):
    r = sqrt(len(q)) if r is None else r; w = [exp(sum(x * y for x, y in zip(q, k)) / r) for k in K]; t = sum(w) if reparte else 1
    return [sum(p * v[i] for p, v in zip(w, V)) / t for i in range(len(V[0]))]
def correcta(q, K, V): return _a(q, K, V)
def _max(q, K, V): return list(V[max(range(len(K)), key=lambda j: sum(x * y for x, y in zip(q, K[j])))])
def _prom(q, K, V): return [sum(v[i] for v in V) / len(V) for i in range(len(V[0]))]
errores = [
  ("sin_raiz", lambda q, K, V: _a(q, K, V, 1)),
  ("sin_repartir", lambda q, K, V: _a(q, K, V, reparte=False)),
  ("maximo", _max), ("promedio", _prom),
  ("usa_k", lambda q, K, V: _a(q, K, K)),
]
casos = [([1.0, 0.0, 2.0, 1.0], [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 0, 0]], [[2, 0, 1, 5], [4, 1, 0, 1], [0, 3, 7, 2]]), ([1.0, -1.0], [[2, 1], [0, 1]], [[1, 0], [0, 1]])]
def describir(q, K, V): return f"q={q}, K={K} y V={V}"
`,
      errores: [
        { id: "sin_raiz", mensaje: "Falta dividir los puntajes por la raíz de la longitud de q." },
        { id: "sin_repartir", mensaje: "Los pesos no suman 1. Divida por la suma de las exponenciales." },
        { id: "maximo", mensaje: "Devuelve solo el vector de la finca con mayor puntaje. Se combinan todos." },
        { id: "promedio", mensaje: "Da el mismo peso a todas las fincas. Los pesos dependen de q y de K." },
        { id: "usa_k", mensaje: "Combina los vectores de K. K sirve para calcular los pesos y V es lo que se suma." } ] },
    { id: "P4", titulo: "Lugares a los que puede ir el camión", tipo: "codigo", funcion: "permitidos", tema: "modelo",
      enunciado: "<code>pendiente[j]</code> es la leche que falta por recoger en el punto j, y la planta es el punto 0. <code>donde</code> es la posición del camión y <code>espacio</code>, lo que le cabe. Devuelva la lista de los puntos a los que puede ir, en orden. Puede ir a las fincas con leche pendiente si tiene espacio. Puede ir a la planta si no está en ella.",
      inicial: "def permitidos(pendiente, donde, espacio):\n    return ...\n",
      prueba: `
def _p(P, d, e, planta=lambda P, d, e: d != 0, finca=lambda P, d, e, j: P[j] > 0 and e > 0):
    return [0] * bool(planta(P, d, e)) + [j for j in range(1, len(P)) if finca(P, d, e, j)]
def correcta(P, d, e): return _p(P, d, e)
errores = [
  ("sin_planta", lambda P, d, e: _p(P, d, e, lambda P, d, e: False)),
  ("siempre_planta", lambda P, d, e: _p(P, d, e, lambda P, d, e: True)),
  ("vacias", lambda P, d, e: _p(P, d, e, finca=lambda P, d, e, j: e > 0)),
  ("sin_espacio", lambda P, d, e: _p(P, d, e, finca=lambda P, d, e, j: P[j] > 0)),
  ("completa", lambda P, d, e: _p(P, d, e, finca=lambda P, d, e, j: 0 < P[j] <= e)),
]
casos = [([0, 3, 0, 5], 2, 4), ([0, 3, 0, 5], 0, 10), ([0, 2, 6, 1], 2, 0), ([0, 0, 0, 4], 1, 6), ([0, 0, 0], 2, 3)]
def describir(P, d, e): return f"pendiente={P}, donde={d} y espacio={e}"
`,
      errores: [
        { id: "sin_planta", mensaje: "Nunca permite volver a la planta. Es una de las decisiones." },
        { id: "siempre_planta", mensaje: "Permite ir a la planta cuando el camión ya está en ella. Podría quedarse allí para siempre." },
        { id: "vacias", mensaje: "Permite ir a fincas donde ya no hay leche." },
        { id: "sin_espacio", mensaje: "Permite ir a una finca con el camión lleno." },
        { id: "completa", mensaje: "Exige que quepa toda la leche. El camión puede cargar una parte, y además la cantidad no se conoce antes de llegar." } ] },
    { id: "P5", titulo: "Pérdida de REINFORCE con referencia compartida", tipo: "codigo", funcion: "perdida", tema: "reinforce",
      enunciado: "<code>km[i]</code> son los kilómetros del recorrido i en una región, y <code>logp[i]</code>, la suma de los logaritmos de las probabilidades de sus decisiones. La referencia de cada recorrido es el promedio de los kilómetros de los otros. Devuelva el promedio, sobre los recorridos, de (kilómetros − referencia) por logp.",
      inicial: "def perdida(km, logp):\n    n = len(km)\n    ...\n",
      prueba: `
def _l(km, lp, ref): return sum((k - ref(km, i)) * l for i, (k, l) in enumerate(zip(km, lp))) / len(km)
_otros = lambda km, i: (sum(km) - km[i]) / (len(km) - 1)
def correcta(km, lp): return _l(km, lp, _otros)
errores = [
  ("todos", lambda km, lp: _l(km, lp, lambda km, i: sum(km) / len(km))),
  ("sin_referencia", lambda km, lp: _l(km, lp, lambda km, i: 0)),
  ("signo", lambda km, lp: -correcta(km, lp)),
  ("suma", lambda km, lp: correcta(km, lp) * len(km)),
  ("mejor", lambda km, lp: _l(km, lp, lambda km, i: min(km))),
]
casos = [([300, 280, 320], [-10.0, -12.0, -9.0]), ([250, 250], [-5.0, -7.0]), ([310, 270, 290, 300], [-8.0, -6.5, -7.0, -9.0])]
def describir(km, lp): return f"km={km} y logp={lp}"
`,
      errores: [
        { id: "todos", mensaje: "La referencia incluye el propio recorrido. Se promedian solo los otros." },
        { id: "sin_referencia", mensaje: "No resta la referencia. Con todos los kilómetros positivos, cada recorrido reduciría su propia probabilidad." },
        { id: "signo", mensaje: "El signo está invertido. Al minimizar, esta pérdida aumentaría la probabilidad de los recorridos largos." },
        { id: "suma", mensaje: "Devuelve la suma. Se pide el promedio." },
        { id: "mejor", mensaje: "Usa como referencia el recorrido más corto. Se usa el promedio de los otros." } ] },
    { id: "P6", titulo: "Cuándo volver, desde el final", tipo: "codigo", funcion: "valor", tema: "retorno",
      enunciado: "La capacidad es de <code>C</code> miles de litros y el espacio es un número entero. <code>sigue[e]</code> son los kilómetros esperados después de atender la siguiente finca, si queda espacio e. La finca entrega cada cantidad de <code>cantidades</code> con la misma probabilidad, y ninguna pasa de C. Está a <code>b</code> km de la planta y a <code>c</code> km del camión. Si no cabe, se agregan 2b y el espacio queda en C menos el resto. Devuelva los kilómetros esperados si el camión va directo con espacio <code>espacio</code>.",
      inicial: "def valor(espacio, cantidades, sigue, b, c, C):\n    total = 0\n    for q in cantidades:\n        ...\n    return ...\n",
      prueba: `
def _v(e, Q, S, b, c, C, falla=lambda e, q, S, b, C: 2 * b + S[C - (q - e)], n=None, tramo=True):
    return (c if tramo else 0) + sum(S[e - q] if q <= e else falla(e, q, S, b, C) for q in Q) / (n or len(Q))
def correcta(e, Q, S, b, c, C): return _v(e, Q, S, b, c, C)
errores = [
  ("sin_viaje", lambda *a: _v(*a, falla=lambda e, q, S, b, C: S[C - (q - e)])),
  ("vacio", lambda *a: _v(*a, falla=lambda e, q, S, b, C: 2 * b + S[C])),
  ("toda", lambda *a: _v(*a, falla=lambda e, q, S, b, C: 2 * b + S[C - q])),
  ("sin_tramo", lambda *a: _v(*a, tramo=False)),
  ("suma", lambda *a: _v(*a, n=1)),
]
casos = [(3, [2, 4, 6], [40, 34, 30, 27, 25, 24, 23, 22, 21], 9, 5, 8), (6, [1, 3], [20, 18, 15, 12, 10, 9, 8], 7, 4, 6), (0, [2, 5], [30, 25, 21, 18, 16, 15], 6, 3, 5)]
def describir(e, Q, S, b, c, C): return f"espacio={e}, cantidades={Q}, sigue={S}, b={b}, c={c} y C={C}"
`,
      errores: [
        { id: "sin_viaje", mensaje: "Cuando la leche no cabe faltan los kilómetros de ida y vuelta a la planta." },
        { id: "vacio", mensaje: "Después de volver, el camión carga el resto de la finca. El espacio no es la capacidad completa." },
        { id: "toda", mensaje: "En el segundo viaje descuenta toda la leche de la finca. Solo queda el resto que no cupo." },
        { id: "sin_tramo", mensaje: "Falta el tramo desde el camión hasta la finca." },
        { id: "suma", mensaje: "Suma los casos en lugar de promediarlos. Cada cantidad tiene la misma probabilidad." } ] },
  ];

  const api = { id: "s13", titulo: "Semana 13 · Ruteo de vehículos con demanda incierta", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se calcula el recorrido esperado de una ruta fija, la probabilidad desde la que conviene volver a la planta, los pesos de atención y la referencia de REINFORCE. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "La simulación de una ruta, la decisión de volver, la atención y la pérdida de REINFORCE se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s13 = api;
})(typeof window !== "undefined" ? window : globalThis);
