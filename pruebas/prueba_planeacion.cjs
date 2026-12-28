// Simulación de cada decisión, usada en el panel de la semana 8. Los costos exactos salen de codigo/unidad20.py.
const test = require("node:test"), assert = require("node:assert"), P = require("../interactivos/planeacion.js");
const C = P.simular({ o: 12, w: 6, n: 8000 }), m = P.medias(C), EXACTO = [108.01, 104.88, 101.95, 99.44, 97.82, 97.96, 100.95];

test("las diferencias entre decisiones coinciden con las exactas", () => {
  assert.strictEqual(C.length, 7);
  EXACTO.forEach((x, a) => assert.ok(Math.abs((m[a] - m[4]) - (x - EXACTO[4])) < .45, `admitir a ${a}: ${m[a] - m[4]} y ${x - EXACTO[4]}`));
});
test("los escenarios comunes reducen la desviación de la diferencia", () => {
  const con = P.desviacion(C, 5, 4, true), sin = P.desviacion(C, 5, 4, false); assert.ok(con < 9 && sin > 70, `${con} ${sin}`);
});
test("con escenarios comunes la decisión escogida cuesta menos", () => {
  const a = P.escoger(C, 40, true), b = P.escoger(C, 40, false); assert.ok(a.extra < .5 && b.extra > 1.5, `${a.extra} ${b.extra}`);
  assert.ok(Math.abs(a.frec.reduce((s, x) => s + x, 0) - 1) < 1e-9);
});
