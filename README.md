# Deep RL para la toma de decisiones

Material del curso de aprendizaje por refuerzo profundo aplicado. Departamento de Ingeniería
Industrial, Universidad de los Andes.

Las semanas 1 a 14 están completas, y las semanas 15 y 16 tienen las guías del proyecto. La semana 1 sirve de modelo para las demás.

| Pieza | Dónde está |
|---|---|
| Lectura de dos páginas, sin IA, para el comienzo de la semana | `semanas/s01/lectura.qmd` |
| Capítulo del libro interactivo | `semanas/s01/capitulo.qmd` |
| Diapositivas de clase en HTML | `semanas/s01/diapositivas.qmd` |
| Ejercicios a mano para el bono | `semanas/s01/bono.qmd` |
| App de ejercicios | `app/`, con los ejercicios de cada semana en `app/semanas/` |
| Tablero para leer los registros de los estudiantes | `app/tablero.html` |

## Ver el curso en su computador

Necesita [Quarto](https://quarto.org), Python 3.11 o posterior y Node.

```bash
pip install -r requirements.txt
bash app/instalar_pyodide.sh   # una sola vez
quarto preview
```

La app necesita un servidor web, así que `quarto preview` funciona y abrir el archivo con doble clic no.
En las diapositivas, la tecla `F` pasa a pantalla completa, `E` prepara la versión para PDF y `M` abre el menú.

## Publicar

El flujo `.github/workflows/publicar.yml` prueba la app, construye el sitio y lo publica con cada cambio en
`main`. Antes hay que escoger **GitHub Actions** en Settings → Pages. Con una cuenta gratuita de GitHub,
Pages exige que el repositorio sea público.

## Imprimir la lectura

La versión de dos páginas se compila con LaTeX y se guarda junto a la lectura.

```bash
quarto render semanas/s01/lectura.qmd --profile impreso --to pdf
cp _impreso/semanas/s01/lectura.pdf semanas/s01/lectura.pdf
```

## Agregar una semana

1. Copie la carpeta de la última semana con el número nuevo, por ejemplo `semanas/s10/`, y reemplace el contenido.
2. Agregue las páginas al menú en `_quarto.yml` y en `semanas/index.qmd`.
3. Escriba los ejercicios en `app/semanas/s10.js` con el formato de `s01.js` y cárguelo en `app/index.html` y
   `app/tablero.html`. La app abre la semana que indica la dirección, por ejemplo `app/index.html?semana=s10`.
   Cada ejercicio declara la solución y los errores que se esperan, cada uno con la explicación y el tema
   que se debe repasar.
4. Ejecute las pruebas y `quarto render`, y guarde también los cambios de `_freeze/`.

```bash
node --test pruebas/*.cjs
python pruebas/prueba_codigo.py
```

## Cifras que tardan en calcularse

Las páginas de la semana 2 leen los resultados de los entrenamientos en `codigo/cifras_s02.json`. Si cambia el modelo o el
algoritmo, vuelva a generarlos con `python codigo/cifras_s02.py`, que tarda unos tres minutos.

Las de la semana 3 leen `codigo/cifras_s03.json`, que se genera con `python codigo/cifras_s03.py` en menos de un minuto. Ese programa y las
páginas de la semana 3 necesitan PyTorch (`pip install torch`). No está en `requirements.txt` porque el sitio se publica con las salidas guardadas en
`_freeze/`. Instálelo solo si va a recalcular las cifras o a cambiar el código de esas páginas.

Las de la semana 4 leen `codigo/cifras_s04.json`. Se genera con `python codigo/cifras_s04.py`, que tarda entre cinco y diez minutos con cuatro
procesadores y también necesita PyTorch.
Las de la semana 5 leen `codigo/cifras_s05.json`, que se genera con `python codigo/cifras_s05.py` a partir de las redes de la semana 4 en menos de un minuto.

Las de la semana 6 leen `codigo/cifras_s06.json`, que se genera con `python codigo/cifras_s06.py`. Entrena catorce variantes de DQN con doce
semillas y tarda cerca de una hora. Si el archivo ya existe, solo entrena las variantes que faltan. Para repetir todo, bórrelo antes.

Las de la semana 7 leen `codigo/cifras_s07.json`, que se genera con `python codigo/cifras_s07.py`. Entrena once variantes de PPO y cinco de SAC,
necesita PyTorch y las cifras de la semana 6, y tarda cerca de una hora con cuatro procesadores.
Las de la semana 8 leen `codigo/cifras_s08.json`, que se genera con `python codigo/cifras_s08.py` en unos quince minutos y también necesita PyTorch.
Las de la semana 9 leen `codigo/cifras_s09.json`, que se genera con `python codigo/cifras_s09.py` en menos de un minuto a partir de las redes de la semana 6.
Las de la semana 10 leen `codigo/cifras_s10.json`, que se genera con `python codigo/cifras_s10.py` en unos siete minutos con cuatro procesadores. `codigo/problema.py` tiene la iteración de valor, la simulación, DQN y DCL para cualquier problema pequeño, y `codigo/reposicion.py` y `codigo/mantenimiento.py` definen los dos de la semana.

Las de la semana 11 leen `codigo/cifras_s11.json`, que se genera con `python codigo/cifras_s11.py` en unos veinte minutos con cuatro procesadores. `codigo/ambulancias.py` y `codigo/cartera.py` definen los dos problemas, `codigo/distribucion.py` tiene DQN distribucional y `codigo/problema.py`, PPO.

Las de la semana 12 leen `codigo/cifras_s12.json`, que se genera con `python codigo/cifras_s12.py`. Entrenar las dieciséis redes toma cerca de una hora con cuatro procesadores, y evaluarlas unos veinte minutos. `codigo/planta.py` simula la planta y tiene las reglas, `codigo/reprogramar.py` el programa que calcula un plan en cada llegada, `codigo/grafo.py` la red de grafos con PPO y `codigo/fisher_thompson.py` el problema de la lectura.

Las de la semana 13 leen `codigo/cifras_s13.json`, que se genera con `python codigo/cifras_s13.py`. Entrenar las doce redes toma una media hora con cuatro procesadores. `codigo/rutas.py` tiene el recorrido, las rutas fijas, la tabla que dice cuándo volver y el óptimo con ocho fincas, y `codigo/atencion.py` el modelo de atención con REINFORCE.

Las de la semana 14 leen `codigo/cifras_s14.json`, que se genera con `python codigo/cifras_s14.py`. Entrenar las dieciséis redes toma unos veinte minutos con cuatro procesadores. `codigo/ayuda.py` simula la emergencia y tiene las reglas, `codigo/planear.py` el plan que se calcula cada mañana y `codigo/valor.py` la aproximación del valor y PPO.

`codigo/proyecto.py` revisa el simulador de un proyecto y compara dos políticas con las mismas semillas. Lo usan los estudiantes en la semana 15.

## Registros de los estudiantes

La app no tiene servidor. Los intentos quedan en el navegador de cada estudiante, que los descarga y los
entrega. El tablero lee esos archivos en el computador de la profesora y no los envía a ningún lugar.

Las respuestas de la app se pueden encontrar en el código fuente. Por eso la app sirve para practicar y no
para calificar.

## Soluciones

Las soluciones del bono y las guías del monitor no se guardan en este repositorio.
