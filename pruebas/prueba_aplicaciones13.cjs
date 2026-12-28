// Recolección en fincas del panel de la semana 13, contra las cifras de Python.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/aplicaciones13.js"), { muestra: M, base } = require(path.join(__dirname, "../codigo/cifras_s13.json")), cerca = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, `${a} y ${b}`), T = [0, 1, 2];

test("las rutas de Clarke y Wright y su recorrido coinciden con Python", () => { for (const i of T) { const D = P.distancias(M.xy[i]), R = P.ahorros(D, M.m[i]); cerca(R.reduce((s, r) => s + P.largo(D, r), 0), M.rutas[i].reduce((s, r) => s + P.largo(D, r), 0)); cerca(P.seguir(D, M.m[i], M.q[i], P.fija(M.rutas[i])).km, M.ruta[i]); } });
test("la cuenta en cada parada coincide con Python", () => { for (const i of T) { const D = P.distancias(M.xy[i]); cerca(P.seguir(D, M.m[i], M.q[i], P.cuenta(P.ahorros(D, M.m[i], 1e9)[0])).km, M.cuenta[i]); } });
test("el modelo de atención recorre lo mismo que en Python", () => { for (const i of T) { const D = P.distancias(M.xy[i]); cerca(P.seguir(D, M.m[i], M.q[i], P.red(M.xy[i], M.m[i])).km, M.red[i], .02); } });
test("en regiones nuevas la red recorre menos que la ruta fija", () => { let a = 0, b = 0; for (let s = 1; s <= 40; s++) { const { xy, m, q } = P.region({ semilla: s }), D = P.distancias(xy); a += P.seguir(D, m, q, P.red(xy, m)).km; b += P.seguir(D, m, q, P.fija(P.ahorros(D, m))).km; } assert.ok(a < b); cerca(a / 40, base.elegida.km, 15); });
