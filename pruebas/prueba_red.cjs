// La red de los paneles se comprueba con diferencias finitas y con los valores exactos de la unidad.
const test = require("node:test"), assert = require("node:assert");
const U = require("../interactivos/unidad.js"), R = require("../interactivos/red.js");

test("el gradiente coincide con diferencias finitas", () => {
  const red = R.crear([2, 5, 4, 1], 3), x = [.3, -.7], y = 1.4;
  red.capas.forEach(c => c.d.fill(0)); R.atras(red, x, y, 1);
  for (const c of red.capas) for (let i = 0; i < c.p.length; i++) {
    const p = c.p[i], f = q => { c.p[i] = q; return (R.predecir(red, x) - y) ** 2; }, num = (f(p + 1e-6) - f(p - 1e-6)) / 2e-6; c.p[i] = p;
    assert.ok(Math.abs(num - c.d[i]) < 1e-5, `${num} ${c.d[i]}`);
  }
});
test("el ejemplo a mano del capítulo", () => {
  const red = R.crear([2, 2, 1], 1); red.capas[0].p.set([1, 1, -1, 1, -1, 0]); red.capas[1].p.set([2, 3, 1]);
  assert.equal(R.predecir(red, [1, 2]), 5); red.capas.forEach(c => c.d.fill(0)); R.atras(red, [1, 2], 8, .5);
  assert.deepEqual([...red.capas[1].d], [-6, 0, -3]); assert.deepEqual([...red.capas[0].d], [-6, -12, -6, 0, 0, 0]);
});
test("con valores exactos de 40 estados la red predice los demás y da una política casi óptima", () => {
  const p = R.problema({ exactos: true, n: 40, ancho: 32, semilla: 4 }); p.avanzar(1500, .01); const r = p.medir();
  assert.ok(r.ent < 1 && r.val < 3, `${r.ent} ${r.val}`); assert.ok(U.costoDiario(p.m, R.decidir(p.m, r.v)) < 1.88);
});
test("con retornos observados el error real sube si se entrena demasiado", () => {
  const p = R.problema({ exactos: false, anos: 10, ancho: 32, semilla: 2 }); let menor = Infinity, r;
  for (let k = 0; k < 40; k++) { p.avanzar(25, .005); r = p.medir(); menor = Math.min(menor, r.real); }
  assert.ok(menor < 6 && r.real > menor + .5, `${menor} ${r.real}`);
});
test("valorDe reproduce el valor de la regla de una cama", () => {
  const m = U.optimo().m; assert.ok(Math.abs(R.valorDe(m, U.reserva(m, 1))[82] - 59.5558) < 1e-3);
});
