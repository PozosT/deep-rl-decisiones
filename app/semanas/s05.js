// Ejercicios de la semana 5. Cada error conocido lleva su explicación y el tema por repasar.
(function (raiz) {
  "use strict";
  const CAP = "../semanas/s05/capitulo.html", LEC = "../semanas/s05/lectura.html";

  const temas = {
    lectura: ["Lectura de la semana", LEC],
    fuentes: ["Cuatro fuentes de incertidumbre", CAP + "#fuentes"],
    costo: ["Costo simulado de una política", CAP + "#costo-simulado"],
    comunes: ["Comparación con números comunes", CAP + "#numeros-comunes"],
    sincronizacion: ["Sincronización", CAP + "#sincronizacion"],
    anos: ["Años que hay que simular", CAP + "#anos-necesarios"],
    seleccion: ["Selección y prueba con escenarios distintos", CAP + "#seleccion"],
    semillas: ["Semillas de entrenamiento", CAP + "#semillas"],
    remuestreo: ["Media intercuartílica y remuestreo", CAP + "#remuestreo"],
    riesgo: ["Riesgo de los meses costosos", CAP + "#riesgo"],
    modelo: ["Incertidumbre de las tasas", CAP + "#modelo"],
    ficha: ["Ficha de decisión", CAP + "#ficha"],
    python: ["Listas en Python", "https://docs.python.org/es/3/tutorial/datastructures.html"],
  };

  // ---------- Lectura ----------
  const lectura = [
    { id: "L1", titulo: "Error de la diferencia", tipo: "opcion", tema: "lectura",
      enunciado: "Con las once comparaciones de cebada, el error de la diferencia es 144 libras si las dos filas se tratan como grupos separados y 20 si se restan por parejas. ¿Por qué baja?",
      opciones: [
        { texto: "Porque al restar se usan menos datos.", error: "menos_datos", mensaje: "Quedan once diferencias en lugar de 22 cosechas, y tener menos datos no reduce el error. Lo que se reduce es la variación de cada dato." },
        { texto: "Porque en cada pareja la variedad y el año son los mismos, y su efecto se cancela al restar.", ok: true },
        { texto: "Porque la semilla seca tiene cosechas más parejas.", error: "variacion", mensaje: "Las dos filas varían casi lo mismo. Buena parte de esa variación es común a las dos, y desaparece al restar." } ] },
    { id: "L2", titulo: "Intervalo con cinco años", tipo: "opcion", tema: "lectura",
      enunciado: "Con cinco años simulados, el intervalo de la mejora de la red va de −0,09 a 0,22. ¿Qué se puede afirmar?",
      opciones: [
        { texto: "Que la red y la regla cuestan lo mismo.", error: "iguales", mensaje: "El intervalo contiene el cero y también contiene mejoras de 0,1 y de 0,2. No demuestra que sean iguales. Indica que cinco años no alcanzan para distinguirlas." },
        { texto: "Que todavía no hay datos suficientes para decir cuál cuesta menos.", ok: true },
        { texto: "Que la red es mejor, porque el promedio es positivo y ganó en tres de cinco años.", error: "promedio", mensaje: "Con otros cinco años el promedio podría ser negativo. El intervalo resume esa posibilidad, y contiene valores a los dos lados del cero." } ] },
    { id: "L3", titulo: "Reducción de la incertidumbre", tipo: "opcion", tema: "lectura",
      enunciado: "Al cambiar las tasas de llegada y de alta por otras compatibles con los 90 días de registros, la mejora queda entre −0,09 y 0,16. ¿Cómo se acorta ese intervalo?",
      opciones: [
        { texto: "Con más años simulados.", error: "simular", mensaje: "Los años simulados acortan el intervalo que se obtiene con unas tasas fijas. No dicen cuáles son las tasas de la unidad." },
        { texto: "Con más semillas de entrenamiento.", error: "semillas", mensaje: "Las semillas dicen si el método produce redes parecidas. Las tasas de la unidad siguen siendo igual de inciertas." },
        { texto: "Con más días de registros de la unidad.", ok: true } ] },
  ];

  // ---------- Modelamiento ----------
  const redondo = (x, d) => Math.round(x * 10 ** (d || 4)) / 10 ** (d || 4);
  const con = (x, d) => (d === undefined ? String(x) : x.toFixed(d)).replace("-", "−").replace(".", ",");
  const tabla = (cab, filas) => `<table class="datos"><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const suma = v => v.reduce((a, b) => a + b, 0), media = v => suma(v) / v.length;
  const desv = v => { const m = media(v); return Math.sqrt(suma(v.map(x => (x - m) ** 2)) / (v.length - 1)); };

  const categorias = { evaluacion: "Evaluación", entrenamiento: "Entrenamiento", sistema: "Sistema", modelo: "Modelo" };
  const pistas = {
    evaluacion: "piense si el resultado cambiaría al simular otros días con la misma política y las mismas tasas.",
    entrenamiento: "piense si lo que cambia es la política que resulta de entrenar otra vez.",
    sistema: "piense si es una variación que la unidad vive todos los días y que seguiría ahí aunque se conociera todo lo demás.",
    modelo: "piense si lo que no se conoce es una tasa o un supuesto del simulador.",
  };

  const parejas = g => { for (;;) { const n = 5, A = Array.from({ length: n }, () => g.entero(180, 320) / 100), D = Array.from({ length: n }, () => g.entero(-10, 35) / 100), B = A.map((a, i) => redondo(a - D[i], 2)); if (desv(D) > .08 && desv(D) < .2 && Math.abs(media(D)) > .03 && desv(A) > .3) return { A, B, D }; } };

  const modelamiento = [
    { id: "M1", titulo: "Fuentes de incertidumbre", tipo: "clasificar", tema: "fuentes", categorias, pistas,
      enunciado: "Un puerto usa un simulador y una red para asignar grúas a los barcos. Diga a qué fuente de incertidumbre corresponde cada hecho.",
      elementos: [
        { texto: "Con otras 50 semanas simuladas, el costo medio de la misma red cambia de 81 a 84", es: "evaluacion" },
        { texto: "Se entrenó dos veces con los mismos ajustes, y una red atiende primero los barcos grandes y la otra los pequeños", es: "entrenamiento" },
        { texto: "Una de cada veinte semanas coincide la llegada de seis barcos", es: "sistema" },
        { texto: "El tiempo de descargue se estimó con 40 barcos", es: "modelo" },
        { texto: "De ocho semillas, una no aprendió", es: "entrenamiento" },
        { texto: "El simulador supone que los barcos llegan sin relación con el clima", es: "modelo" },
        { texto: "El intervalo de la diferencia mide ±3 con 20 semanas y ±1 con 180", es: "evaluacion" },
        { texto: "Aun con la mejor política posible, hay semanas en que el costo se duplica", es: "sistema" } ] },
    { id: "M2", titulo: "Réplica de un experimento", tipo: "opcion", tema: "semillas",
      enunciado: "Una empresa entrena una red con cinco semillas y evalúa cada una en 2.000 días simulados. Quiere saber si el método de entrenamiento mejora su regla actual, porque va a entrenar una red nueva cada mes. ¿Cuántos datos independientes tiene para calcular el intervalo?",
      opciones: [
        { texto: "10.000, uno por cada día simulado.", error: "dias", mensaje: "Los 2.000 días de una semilla describen la misma red. Además los días seguidos se parecen. Con 10.000 el intervalo quedaría demasiado corto." },
        { texto: "2.000, uno por cada día, con el promedio de las cinco redes.", error: "promedio", mensaje: "Ese cálculo mide la variación de los días. La pregunta es cuánto cambia el resultado al entrenar otra vez, y eso lo muestran las semillas." },
        { texto: "5, uno por cada semilla.", ok: true },
        { texto: "1, porque el método es uno solo.", error: "uno", mensaje: "El método se probó cinco veces, y cada entrenamiento es una observación de lo que produce." } ] },
    { id: "M3", titulo: "Intervalo con diferencias pareadas", tipo: "numero", tema: "comunes", tolerancia: 0.0061,
      datos: parejas,
      enunciado: d => `Se simulan cinco años con la regla actual y con una política nueva, con las mismas llegadas. Estos son los costos por día.${tabla(["Año", "1", "2", "3", "4", "5"], [["Regla actual", ...d.A.map(x => con(x, 2))], ["Política nueva", ...d.B.map(x => con(x, 2))]])}Calcule la mejora media (regla menos nueva) y lo que mide el intervalo del 95 % a cada lado. El percentil de la t con 4 grados de libertad es 2,776. Redondee a dos decimales.`,
      casillas: ["Mejora media", "A cada lado"],
      solucion: d => [redondo(media(d.D)), redondo(2.776 * desv(d.D) / Math.sqrt(5))],
      errores: [
        { id: "separados", valor: d => [redondo(media(d.D)), redondo(2.776 * Math.sqrt((desv(d.A) ** 2 + desv(d.B) ** 2) / 5))], mensaje: "La media es correcta. El error lo calculó como si los años de una fila no tuvieran relación con los de la otra. Calcule primero las cinco diferencias y use su desviación." },
        { id: "sin_raiz", valor: d => [redondo(media(d.D)), redondo(2.776 * desv(d.D))], mensaje: "La media es correcta. Falta dividir la desviación entre la raíz de cinco. Sin esa división se describe un año, y se pide el promedio de cinco." },
        { id: "entre_n", valor: d => [redondo(media(d.D)), redondo(2.776 * desv(d.D) / 5)], mensaje: "La media es correcta. Dividió entre 5. El error de un promedio se divide entre la raíz del número de réplicas." },
        { id: "sin_t", tema: "costo", valor: d => [redondo(media(d.D)), redondo(desv(d.D) / Math.sqrt(5))], mensaje: "La media es correcta. Escribió el error del promedio. Para el intervalo del 95 % falta multiplicarlo por 2,776." },
        { id: "signo", valor: d => [redondo(-media(d.D)), redondo(2.776 * desv(d.D) / Math.sqrt(5))], mensaje: "Lo que mide a cada lado es correcto. Restó en el orden contrario. La mejora es el costo de la regla menos el de la política nueva." } ],
      general: "Calcule las cinco diferencias, su promedio y su desviación con n − 1. A cada lado son 2,776 desviaciones entre la raíz de cinco." },
    { id: "M4", titulo: "Varianza de la diferencia", tipo: "numero", tema: "comunes", tolerancia: 0.011,
      datos: g => { for (;;) { const x = { a: g.entero(4, 9), b: g.entero(4, 9), r: g.uno([.6, .7, .8, .9]) }; x.v = redondo(x.a ** 2 + x.b ** 2 - 2 * x.r * x.a * x.b); if (x.v > 1 && x.a !== x.b) return x; } },
      enunciado: d => `La desviación estándar del costo semanal es ${d.a} con la política A y ${d.b} con la B. Con números comunes, la correlación entre los dos costos es ${con(d.r)}. Calcule la varianza de la diferencia con números comunes y con llegadas distintas.`,
      casillas: ["Varianza, comunes", "Varianza, distintas"],
      solucion: d => [d.v, d.a ** 2 + d.b ** 2],
      errores: [
        { id: "resta", valor: d => [d.v, Math.abs(d.a ** 2 - d.b ** 2)], mensaje: "La primera es correcta. Cuando las políticas no comparten llegadas las varianzas se suman, aunque se resten los costos." },
        { id: "sin_dos", valor: d => [redondo(d.a ** 2 + d.b ** 2 - d.r * d.a * d.b), d.a ** 2 + d.b ** 2], mensaje: "La segunda es correcta. En la primera la covarianza se resta dos veces." },
        { id: "correlacion", valor: d => [redondo(d.a ** 2 + d.b ** 2 - 2 * d.r), d.a ** 2 + d.b ** 2], mensaje: "La segunda es correcta. Restó dos veces la correlación. La covarianza es la correlación por las dos desviaciones." },
        { id: "suma_cov", valor: d => [redondo(d.a ** 2 + d.b ** 2 + 2 * d.r * d.a * d.b), d.a ** 2 + d.b ** 2], mensaje: "La segunda es correcta. Sumó la covarianza. En una diferencia se resta, y por eso conviene que las políticas compartan las llegadas." },
        { id: "desviaciones", tema: "costo", valor: d => [redondo(Math.sqrt(d.v)), redondo(Math.sqrt(d.a ** 2 + d.b ** 2))], mensaje: "Escribió las desviaciones estándar. Se piden las varianzas." } ],
      general: "La varianza de A − B es la suma de las dos varianzas menos dos veces la covarianza, que es la correlación por las dos desviaciones. Con llegadas distintas la covarianza es cero." },
    { id: "M5", titulo: "Réplicas necesarias", tipo: "numero", tema: "anos", tolerancia: 1.01,
      datos: g => ({ s: g.entero(20, 60) / 100, h: g.uno([.02, .03, .04, .05]) }),
      enunciado: d => `En una prueba de diez años con llegadas comunes, la desviación de la mejora anual es ${con(d.s, 2)}. Se quiere un intervalo del 95 % que mida ±${con(d.h)}. ¿Cuántos años se deben simular? Use 1,96 y redondee hacia arriba. ¿Cuántos serían si el intervalo debiera medir la mitad?`,
      casillas: ["Años", "Años con la mitad"],
      solucion: d => [Math.ceil((1.96 * d.s / d.h) ** 2 - 1e-9), Math.ceil((1.96 * d.s / d.h * 2) ** 2 - 1e-9)],
      errores: [
        { id: "doble", valor: d => { const n = Math.ceil((1.96 * d.s / d.h) ** 2 - 1e-9); return [n, 2 * n]; }, mensaje: "La primera es correcta. Para reducir el intervalo a la mitad se necesitan cuatro veces más años, porque el error se divide entre la raíz de n." },
        { id: "sin_cuadrado", valor: d => [Math.ceil(1.96 * d.s / d.h), Math.ceil(2 * 1.96 * d.s / d.h)], mensaje: "Falta elevar al cuadrado. De ±h = 1,96·s/√n se despeja n = (1,96·s/h)²." },
        { id: "sin_196", valor: d => [Math.ceil((d.s / d.h) ** 2 - 1e-9), Math.ceil((2 * d.s / d.h) ** 2 - 1e-9)], mensaje: "Falta el factor 1,96. Sin él, el intervalo tiene una confianza cercana al 68 %." } ],
      general: "Despeje n de h = 1,96·s/√n. Al dividir h entre dos, n se multiplica por cuatro." },
    { id: "M6", titulo: "CVaR de un costo", tipo: "numero", tema: "riesgo", tolerancia: 0.051,
      datos: g => { for (;;) { const v = Array.from({ length: 5 }, () => g.entero(60, 240)).sort((a, b) => b - a); if (new Set(v).size === 5 && v[0] - v[4] > 60 && v[0] - v[1] > 8) return { v, k: g.uno([1, 2]) }; } },
      enunciado: d => `Se simulan ${20 * d.k} meses. Los cinco más costosos, de mayor a menor, cuestan ${d.v.slice(0, 4).join(", ")} y ${d.v[4]}. Calcule el CVaR al 90 % y al 95 %.`,
      casillas: ["CVaR al 90 %", "CVaR al 95 %"],
      solucion: d => [redondo(media(d.v.slice(0, 2 * d.k))), redondo(media(d.v.slice(0, d.k)))],
      errores: [
        { id: "cuantil", valor: d => [d.v[2 * d.k], d.v[d.k]], mensaje: "Escribió el costo que deja por encima ese porcentaje de los meses, que es el VaR. El CVaR es el promedio de los meses que están por encima." },
        { id: "maximo", valor: d => [d.v[0], d.v[0]], mensaje: "Usó el mes más costoso en los dos casos. Calcule primero cuántos meses corresponden al 10 % y al 5 %." },
        { id: "todos", valor: d => [redondo(media(d.v)), redondo(media(d.v))], mensaje: "Promedió los cinco meses de la lista. El número de meses depende del nivel y del total de meses simulados." },
        { id: "invertidos", valor: d => [redondo(media(d.v.slice(0, d.k))), redondo(media(d.v.slice(0, 2 * d.k)))], mensaje: "Las casillas están intercambiadas. Con un nivel más alto se promedian menos meses, y el CVaR es mayor." } ],
      general: "Multiplique el porcentaje por el número de meses para saber cuántos entran, y promedie esos." },
    { id: "M7", titulo: "Desviación de una tasa", tipo: "numero", tema: "modelo", tolerancia: 0.0061,
      datos: g => ({ n: g.uno([36, 49, 64, 100, 144]), t: g.uno([1, 4]), f: g.uno([4, 9]) }),
      enunciado: d => `En ${d.n} días de registros llegaron ${d.n * d.t} pacientes. La desviación de la tasa estimada es la raíz del número de llegadas entre el número de días. Calcule esa desviación, y la que tendría con ${d.f} veces más días si la tasa no cambia. Redondee a tres decimales.`,
      casillas: ["Desviación", "Con más días"],
      solucion: d => [redondo(Math.sqrt(d.n * d.t) / d.n), redondo(Math.sqrt(d.n * d.t * d.f) / (d.n * d.f))],
      errores: [
        { id: "proporcional", valor: d => [redondo(Math.sqrt(d.n * d.t) / d.n), redondo(Math.sqrt(d.n * d.t) / d.n / d.f)], mensaje: "La primera es correcta. Con más días también hay más llegadas. La desviación se divide entre la raíz del número de veces." },
        { id: "mismas_llegadas", valor: d => [redondo(Math.sqrt(d.n * d.t) / d.n), redondo(Math.sqrt(d.n * d.t * d.f) / d.n)], mensaje: "La primera es correcta. En la segunda aumentó las llegadas y dejó los mismos días." },
        { id: "sin_raiz", valor: d => [d.t, d.t], mensaje: "Dividió las llegadas entre los días, que es la tasa. Se pide su desviación, con la raíz del número de llegadas." } ],
      general: "La desviación es √llegadas/días. Con más días aumentan el numerador y el denominador." },
    { id: "M8", titulo: "Presupuesto de análisis", tipo: "opcion", tema: "modelo",
      enunciado: `Una bodega compara su regla con una red. La desviación de la mejora se descompone así.${tabla(["Origen", "Desviación"], [["200 años simulados, con tasas fijas", "0,01"], ["Tasas de demanda estimadas con 60 días", "0,09"]])}La mejora media es 0,10 por día y la mínima que justifica el cambio es 0,06. ¿Qué conviene hacer?`,
      opciones: [
        { texto: "Simular 2.000 años para que el intervalo sea más corto.", error: "simular", mensaje: "La parte que viene de la simulación ya es 0,01. Aunque se redujera a cero, la desviación total seguiría cerca de 0,09." },
        { texto: "Adoptar la red, porque con 200 años simulados el intervalo está por encima de 0,06.", error: "adoptar", tema: "ficha", mensaje: "Ese intervalo supone que las tasas se conocen. Con las tasas que también son compatibles con los registros, la mejora puede ser menor que 0,06 y hasta negativa." },
        { texto: "Reunir más días de demanda antes de cambiar, y anotar en ese tiempo qué habría pedido la red.", ok: true },
        { texto: "Conservar la regla y descartar la red.", error: "descartar", tema: "ficha", mensaje: "La mejora es probable. Descartarla por falta de registros, cuando registrar es barato, renuncia a una mejora que se puede comprobar." } ] },
    { id: "M9", titulo: "Recomendación para una central de despacho", tipo: "opcion", tema: "ficha",
      enunciado: `Una central de despacho de camiones fijó una mejora mínima de 5 por día y aceptó que el CVaR semanal subiera hasta 20. El resultado del análisis es el siguiente.${tabla(["Medida", "Resultado"], [["Mejora, intervalo del 95 %", "8 a 11"], ["Mejora con otras tasas compatibles", "6 a 14"], ["Cambio en el CVaR semanal", "+45"]])}¿Qué se recomienda?`,
      opciones: [
        { texto: "Adoptar, porque la mejora supera el mínimo en todos los casos.", error: "sin_riesgo", mensaje: "La mejora supera el mínimo, y el riesgo pasa de la tolerancia que se fijó antes de simular. Las dos condiciones se deben cumplir." },
        { texto: "Conservar la regla actual y buscar una política que limite el costo de las peores semanas.", ok: true },
        { texto: "Subir la tolerancia a 50, porque la mejora media lo compensa.", error: "tolerancia", mensaje: "La tolerancia se fija antes para que el resultado no la cambie. Quien decide puede revisarla, y tiene que justificarlo con el efecto de las semanas malas en la operación. No la cambia quien hizo el análisis." },
        { texto: "Hacer un piloto para medir mejor el CVaR.", error: "piloto", tema: "riesgo", mensaje: "En un piloto de pocos meses hay muy pocas semanas malas, y no se puede medir el CVaR. Se mide mejor con la simulación, que ya lo hizo." } ] },
  ];

  // ---------- Implementación ----------
  const implementacion = [
    { id: "P1", titulo: "Intervalo de la mejora", tipo: "codigo", funcion: "intervalo_mejora", tema: "comunes",
      enunciado: "Escriba la función que recibe los costos anuales de la regla y de la política nueva, simulados con las mismas llegadas, y el percentil <code>t</code>. Devuelva la tupla <code>(media, bajo, alto)</code> de la mejora, que es el costo de la regla menos el de la nueva. Use la desviación con n − 1.",
      inicial: "from math import sqrt\n\ndef intervalo_mejora(regla, nueva, t):\n    d = ...\n    return ...\n",
      prueba: `
from math import sqrt
def _m(x): return sum(x) / len(x)
def _v(x, k=1): return sum((a - _m(x))**2 for a in x) / (len(x) - k)
def _i(m, h): return (m, m - h, m + h)
def _d(r, n): return [a - b for a, b in zip(r, n)]
def correcta(r, n, t): d = _d(r, n); return _i(_m(d), t * sqrt(_v(d) / len(d)))
errores = [
  ("signo", lambda r, n, t: correcta(n, r, t)),
  ("separados", lambda r, n, t: _i(_m(_d(r, n)), t * sqrt((_v(r) + _v(n)) / len(r)))),
  ("sin_raiz", lambda r, n, t: _i(_m(_d(r, n)), t * sqrt(_v(_d(r, n))))),
  ("divide_n", lambda r, n, t: _i(_m(_d(r, n)), t * sqrt(_v(_d(r, n))) / len(r))),
  ("con_n", lambda r, n, t: _i(_m(_d(r, n)), t * sqrt(_v(_d(r, n), 0) / len(r)))),
  ("sin_t", lambda r, n, t: _i(_m(_d(r, n)), sqrt(_v(_d(r, n)) / len(r)))),
  ("varianza", lambda r, n, t: _i(_m(_d(r, n)), t * _v(_d(r, n)) / sqrt(len(r)))),
  ("orden", lambda r, n, t: tuple(correcta(r, n, t)[i] for i in (0, 2, 1))),
]
casos = [([1.86, 1.78, 1.86, 1.22, 2.38], [1.76, 1.61, 1.67, 1.30, 2.43], 2.776), ([30.0, 41.0, 28.0, 35.0], [27.0, 39.0, 29.0, 30.0], 3.182), ([5.0, 9.0, 7.5], [6.0, 7.0, 7.0], 4.303)]
def describir(r, n, t): return f"regla={r}, nueva={n} y t={t}"
`,
      errores: [
        { id: "signo", mensaje: "La mejora sale con el signo contrario. Es el costo de la regla menos el de la nueva." },
        { id: "separados", mensaje: "Suma las varianzas de las dos listas. Los años son los mismos, así que se usa la desviación de las diferencias." },
        { id: "sin_raiz", tema: "costo", mensaje: "Falta dividir la desviación entre la raíz del número de años." },
        { id: "divide_n", tema: "costo", mensaje: "Divide entre n. Se divide entre la raíz de n." },
        { id: "con_n", tema: "costo", mensaje: "La varianza se calculó dividiendo entre n. Se pide con n − 1." },
        { id: "sin_t", tema: "costo", mensaje: "Falta multiplicar por el percentil t." },
        { id: "varianza", tema: "costo", mensaje: "Usa la varianza donde va la desviación. Falta la raíz." },
        { id: "orden", tema: "python", mensaje: "Los valores son correctos y el orden no. Se pide (media, bajo, alto)." } ] },
    { id: "P2", titulo: "Altas con números sincronizados", tipo: "codigo", funcion: "altas", tema: "sincronizacion",
      enunciado: "En la unidad hay <code>camas</code> camas y <code>ocupadas</code> están en uso, que son las primeras. <code>numeros</code> es una lista con números entre 0 y 1 que alcanza para muchos días. El día <code>dia</code>, contado desde 0, usa siempre los <code>camas</code> números que le corresponden, haya o no pacientes. Un paciente recibe el alta si el número de su cama es menor que <code>p</code>. Devuelva cuántos pacientes salen ese día.",
      inicial: "def altas(numeros, dia, camas, ocupadas, p):\n    del_dia = ...\n    return ...\n",
      prueba: `
def _a(x, p): return sum(1 for u in x if u < p)
def correcta(N, d, c, o, p): return _a(N[d * c:d * c + o], p)
errores = [
  ("por_paciente", lambda N, d, c, o, p: _a(N[d * o:d * o + o], p)),
  ("mismos", lambda N, d, c, o, p: _a(N[:o], p)),
  ("vacias", lambda N, d, c, o, p: _a(N[d * c:d * c + c], p)),
  ("corrido", lambda N, d, c, o, p: _a(N[d:d + o], p)),
  ("quedan", lambda N, d, c, o, p: o - correcta(N, d, c, o, p)),
  ("desde_uno", lambda N, d, c, o, p: _a(N[(d + 1) * c:(d + 1) * c + o], p)),
  ("esperado", lambda N, d, c, o, p: o * p),
]
_N = [.12, .85, .33, .91, .05, .47, .62, .38, .29, .77, .41, .08, .95, .22, .58, .36, .71, .14, .66, .03, .52, .19, .88, .31, .44, .27, .07, .99, .35, .60, .11, .74, .24, .57, .81, .02]
casos = [(_N, 0, 4, 3, 0.4), (_N, 2, 4, 3, 0.4), (_N, 1, 6, 4, 0.5), (_N, 3, 5, 5, 0.3), (_N, 4, 6, 2, 0.4), (_N, 1, 8, 5, 0.6)]
def describir(N, d, c, o, p): return f"numeros={N[:8]}…, dia={d}, camas={c}, ocupadas={o} y p={p}"
`,
      errores: [
        { id: "por_paciente", mensaje: "Avanza en la lista según los pacientes que hay. Dos políticas con distinta ocupación usarían números distintos el mismo día. Se avanza de a tantos números como camas." },
        { id: "mismos", mensaje: "Usa todos los días los primeros números de la lista. Cada día tiene su propio grupo." },
        { id: "vacias", mensaje: "Cuenta altas en camas vacías. Se sacan números para todas las camas y se usan solo los de las ocupadas." },
        { id: "corrido", mensaje: "Cada día se corre un solo número, y casi todos se repiten del día anterior. El día empieza en la posición dia · camas." },
        { id: "quedan", mensaje: "Devuelve los pacientes que se quedan. Se piden los que salen." },
        { id: "desde_uno", tema: "python", mensaje: "Usa los números del día siguiente. Los días se cuentan desde 0." },
        { id: "esperado", mensaje: "Devuelve el número esperado de altas. Se pide el que resulta con los números de ese día." } ] },
    { id: "P3", titulo: "Número de réplicas", tipo: "codigo", funcion: "replicas", tema: "anos",
      enunciado: "Escriba la función que recibe la desviación de la mejora anual, <code>s</code>, y lo que debe medir el intervalo a cada lado, <code>h</code>, y devuelve el número entero de años que se deben simular. Use 1,96, redondee hacia arriba y devuelva al menos 2.",
      inicial: "from math import ceil\n\ndef replicas(s, h):\n    return ...\n",
      prueba: `
from math import ceil, floor
def correcta(s, h): return max(2, ceil((1.96 * s / h)**2))
errores = [
  ("sin_cuadrado", lambda s, h: max(2, ceil(1.96 * s / h))),
  ("sin_196", lambda s, h: max(2, ceil((s / h)**2))),
  ("abajo", lambda s, h: max(2, floor((1.96 * s / h)**2))),
  ("sin_minimo", lambda s, h: ceil((1.96 * s / h)**2)),
  ("sin_redondear", lambda s, h: max(2, (1.96 * s / h)**2)),
  ("invertido", lambda s, h: max(2, ceil((1.96 * h / s)**2))),
  ("ancho_total", lambda s, h: max(2, ceil((2 * 1.96 * s / h)**2))),
]
casos = [(0.12, 0.02), (0.70, 0.02), (3.0, 1.25), (0.1, 0.4), (12.0, 5.0)]
def describir(s, h): return f"s={s} y h={h}"
`,
      errores: [
        { id: "sin_cuadrado", mensaje: "Falta elevar al cuadrado. El error disminuye con la raíz del número de años." },
        { id: "sin_196", mensaje: "Falta el factor 1,96 del intervalo del 95 %." },
        { id: "abajo", tema: "python", mensaje: "Redondea hacia abajo, y el intervalo queda un poco más ancho de lo pedido." },
        { id: "sin_minimo", mensaje: "Con una desviación pequeña devuelve 1, y con un solo año no se puede calcular una desviación. El mínimo es 2." },
        { id: "sin_redondear", tema: "python", mensaje: "Devuelve un número con decimales. Se pide un entero." },
        { id: "invertido", mensaje: "Dividió al revés. Un intervalo más corto exige más años." },
        { id: "ancho_total", mensaje: "Usa h como el ancho completo del intervalo. h es lo que mide a cada lado." } ] },
    { id: "P4", titulo: "CVaR de una lista de costos", tipo: "codigo", funcion: "cvar", tema: "riesgo",
      enunciado: "Escriba la función que calcula el CVaR de una lista de costos, donde mayor es peor. <code>nivel</code> es, por ejemplo, 0,95. En todos los casos (1 − nivel) por el número de costos es un entero. No modifique la lista. Para evitar errores de redondeo, calcule cuántos costos entran con <code>round</code>.",
      inicial: "def cvar(costos, nivel):\n    k = round(...)\n    return ...\n",
      prueba: `
def _k(c, n): return round((1 - n) * len(c))
def correcta(c, n): x = sorted(c, reverse=True)[:_k(c, n)]; return sum(x) / len(x)
def _ordena(c, n): c.sort(reverse=True); return correcta(c, n)
errores = [
  ("bajos", lambda c, n: sum(sorted(c)[:_k(c, n)]) / _k(c, n)),
  ("var", lambda c, n: sorted(c, reverse=True)[min(_k(c, n), len(c) - 1)]),
  ("maximo", lambda c, n: max(c)),
  ("sin_ordenar", lambda c, n: sum(c[-_k(c, n):]) / _k(c, n)),
  ("divide_todos", lambda c, n: sum(sorted(c, reverse=True)[:_k(c, n)]) / len(c)),
  ("nivel_al_reves", lambda c, n: sum(sorted(c, reverse=True)[:round(n * len(c))]) / round(n * len(c))),
  ("suma", lambda c, n: sum(sorted(c, reverse=True)[:_k(c, n)])),
]
_C = [40, 120, 15, 210, 60, 33, 140, 52, 160, 20, 71, 18, 95, 25, 44, 80, 12, 66, 30, 58]
casos = [(_C, 0.9), (_C, 0.8), ([5.0, 1.0, 9.0, 3.0], 0.5), (list(range(40)), 0.95)]
def describir(c, n): return f"costos={c} y nivel={n}"
`,
      errores: [
        { id: "bajos", mensaje: "Promedia los costos más bajos. El riesgo está en los más altos." },
        { id: "var", mensaje: "Devuelve un solo costo de la lista ordenada, que es el VaR. Falta promediar los que están por encima." },
        { id: "maximo", mensaje: "Devuelve el mayor costo. Se promedian todos los del porcentaje que indica el nivel." },
        { id: "sin_ordenar", tema: "python", mensaje: "Toma los últimos de la lista sin ordenarla." },
        { id: "divide_todos", mensaje: "Divide entre todos los costos. Se divide entre los que se sumaron." },
        { id: "nivel_al_reves", mensaje: "Con nivel 0,95 promedia el 95 % de los costos. Se promedia el 5 % restante." },
        { id: "suma", mensaje: "Devuelve la suma. Falta dividir entre el número de costos que entraron." } ] },
    { id: "P5", titulo: "Media intercuartílica", tipo: "codigo", funcion: "media_central", tema: "remuestreo",
      enunciado: "Escriba la función que recibe el costo de varias semillas y devuelve el promedio de la mitad central. El número de semillas es múltiplo de cuatro. No modifique la lista.",
      inicial: "def media_central(costos):\n    x = sorted(costos)\n    c = len(x) // 4\n    return ...\n",
      prueba: `
def _p(x): return sum(x) / len(x)
def correcta(v): x = sorted(v); c = len(x) // 4; return _p(x[c:len(x) - c])
errores = [
  ("media", lambda v: _p(v)),
  ("mediana", lambda v: _p(sorted(v)[len(v) // 2 - 1:len(v) // 2 + 1])),
  ("sin_ordenar", lambda v: _p(v[len(v) // 4:len(v) - len(v) // 4])),
  ("solo_altos", lambda v: _p(sorted(v)[:len(v) - len(v) // 4])),
  ("solo_bajos", lambda v: _p(sorted(v)[len(v) // 4:])),
  ("uno_por_lado", lambda v: _p(sorted(v)[1:-1])),
  ("divide_todos", lambda v: sum(sorted(v)[len(v) // 4:len(v) - len(v) // 4]) / len(v)),
]
casos = [([2.0, 1.8, 6.0, 1.9, 2.1, 1.9, 2.3, 2.0],), ([14.0, 3.0, 9.0, 11.5, 2.0, 30.0, 8.0, 7.0, 10.0, 12.0, 5.0, 6.0],), ([1.95, 1.80, 1.99, 1.83, 2.60, 1.87, 1.91, 1.90, 1.85, 4.1, 1.88, 1.93, 1.89, 1.94, 1.5, 1.92],)]
def describir(v): return f"costos={v}"
`,
      errores: [
        { id: "media", mensaje: "Es el promedio de todas las semillas. Una corrida que falla lo cambia mucho. Se quita el 25 % de cada extremo." },
        { id: "mediana", mensaje: "Es la mediana. Se promedia la mitad central, que tiene más datos." },
        { id: "sin_ordenar", tema: "python", mensaje: "Toma la mitad central de la lista sin ordenarla." },
        { id: "solo_altos", mensaje: "Solo quita los costos altos, y el resultado parece mejor de lo que es. Se quita la misma cantidad en los dos extremos." },
        { id: "solo_bajos", mensaje: "Solo quita los costos bajos. Se quita la misma cantidad en los dos extremos." },
        { id: "uno_por_lado", mensaje: "Quita una semilla por lado. Se quita el 25 % de cada extremo." },
        { id: "divide_todos", mensaje: "Divide entre todas las semillas. Se divide entre las que quedaron." } ] },
    { id: "P6", titulo: "Recomendación de la ficha", tipo: "codigo", funcion: "recomendar", tema: "ficha",
      enunciado: "Escriba la función que devuelve <code>\"adoptar\"</code>, <code>\"piloto\"</code> o <code>\"conservar\"</code>. <code>bajo</code> y <code>alto</code> son los límites del intervalo de la mejora, que ya incluye la incertidumbre de las tasas. <code>minimo</code> es la mejora que justifica el cambio, <code>riesgo</code> es lo que aumenta el CVaR y <code>tolerancia</code> lo que se acepta. Se conserva la regla si el riesgo pasa de la tolerancia o si ningún valor del intervalo llega al mínimo. Se adopta si todo el intervalo supera el mínimo. En los demás casos se hace un piloto.",
      inicial: "def recomendar(bajo, alto, minimo, riesgo, tolerancia):\n    if ...:\n        return \"conservar\"\n    ...\n",
      prueba: `
def correcta(b, a, m, r, t):
    if r > t or a < m: return "conservar"
    return "adoptar" if b > m else "piloto"
def _sin_riesgo(b, a, m, r, t): return correcta(b, a, m, 0, 1)
errores = [
  ("sin_riesgo", _sin_riesgo),
  ("contra_cero", lambda b, a, m, r, t: correcta(b, a, 0, r, t)),
  ("con_el_alto", lambda b, a, m, r, t: "conservar" if r > t or a < m else "adoptar"),
  ("con_el_centro", lambda b, a, m, r, t: "conservar" if r > t or a < m else ("adoptar" if (a + b) / 2 > m else "piloto")),
  ("sin_piloto", lambda b, a, m, r, t: "adoptar" if r <= t and b > m else "conservar"),
  ("riesgo_piloto", lambda b, a, m, r, t: "piloto" if r > t and a >= m else correcta(b, a, m, r, t)),
  ("conserva_nunca", lambda b, a, m, r, t: "adoptar" if b > m and r <= t else "piloto"),
]
casos = [(0.08, 0.13, 0.05, 2.3, 5), (-0.09, 0.16, 0.05, 2.3, 5), (8, 11, 5, 45, 20), (0.4, 0.6, 2, -1, 10), (3, 6, 2, 4, 10), (1, 9, 2, -3, 10), (1, 4, 3, 0, 10)]
def describir(b, a, m, r, t): return f"bajo={b}, alto={a}, minimo={m}, riesgo={r} y tolerancia={t}"
`,
      errores: [
        { id: "sin_riesgo", tema: "riesgo", mensaje: "No tiene en cuenta el riesgo. Si el CVaR aumenta más de lo tolerado se conserva la regla, aunque la mejora sea segura." },
        { id: "contra_cero", mensaje: "Compara el intervalo con cero. Una mejora segura y muy pequeña no justifica el cambio. Se compara con el mínimo." },
        { id: "con_el_alto", mensaje: "Adopta con que un valor del intervalo llegue al mínimo. Se adopta cuando todo el intervalo lo supera." },
        { id: "con_el_centro", mensaje: "Decide con el centro del intervalo. Si el límite inferior está por debajo del mínimo, corresponde un piloto." },
        { id: "sin_piloto", mensaje: "Nunca recomienda un piloto. Corresponde cuando el intervalo tiene valores a los dos lados del mínimo." },
        { id: "riesgo_piloto", tema: "riesgo", mensaje: "Recomienda un piloto cuando el riesgo pasa de la tolerancia. En ese caso se conserva la regla." },
        { id: "conserva_nunca", mensaje: "Nunca recomienda conservar. Corresponde cuando el riesgo pasa de la tolerancia o cuando ningún valor del intervalo llega al mínimo." } ] },
  ];

  const api = { id: "s05", titulo: "Semana 5 · Evaluación de políticas e incertidumbre", temas,
    secciones: [
      { id: "lectura", titulo: "Lectura", intro: "Tres preguntas para comprobar la lectura. Se responden después de leer, sin IA.", ejercicios: lectura },
      { id: "modelamiento", titulo: "Modelamiento", intro: "Se identifica de dónde viene la incertidumbre de una comparación, se calculan a mano intervalos, réplicas y CVaR, y se escoge una recomendación. En los ejercicios numéricos los datos son distintos para cada estudiante.", ejercicios: modelamiento },
      { id: "implementacion", titulo: "Implementación", intro: "Las partes de una comparación por simulación se programan con listas de Python, sin bibliotecas. Python se ejecuta en su navegador.", ejercicios: implementacion },
    ] };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else (raiz.Semanas = raiz.Semanas || {}).s05 = api;
})(typeof window !== "undefined" ? window : globalThis);
