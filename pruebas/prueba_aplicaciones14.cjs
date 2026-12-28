// Distribución de ayuda del panel de la semana 14, contra las cifras de Python.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/aplicaciones14.js"), D = require(path.join(__dirname, "../codigo/cifras_s14.json")), M = D.muestra, cerca = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} y ${b}`), costo = p => P.simular(M, p).total;

test("las cuatro reglas cuestan lo mismo que en Python con la misma emergencia", () => { cerca(costo(P.reglas.proporcional), M.costo.proporcional, .01); cerca(costo(P.reglas.peor), M.costo.peor, .01); cerca(costo(P.reglas.reserva(...D.ajustada)), M.costo.reserva, .01); cerca(costo(P.reglas.fondo(...D.ajustado_fondo)), M.costo.fondo, .01); });
test("las dos redes reparten como en Python", () => { cerca(costo(P.valor), M.costo.valor, .02 * M.costo.valor); cerca(costo(P.ppo), M.costo.ppo, .02 * M.costo.ppo); });
test("no se entrega más de lo que hay ni por vías cerradas", () => { for (let s = 1; s < 20; s++) for (const p of [P.ppo, P.valor, P.reglas.peor]) P.simular(P.emergencia(s), p).dias.forEach(d => { const t = d.x.reduce((a, b) => a + b, 0); assert.ok(t <= 8 && t <= d.bodega); d.x.forEach((x, i) => assert.ok(!x || d.via[i])); }); });
test("las emergencias del panel se parecen a las de Python", () => { let a = 0; const N = 1500; for (let s = 1; s <= N; s++) a += P.simular(P.emergencia(s), P.reglas.peor).total; cerca(a / N, D.peor.base.costo, .1 * D.peor.base.costo); });
