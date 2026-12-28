// Opciones de hoy con otros supuestos, usadas en el panel de la semana 9.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/uso.js"), d = require(path.join(__dirname, "../codigo/cifras_s09.json"));

test("el costo óptimo coincide con cifras_s09.json al cambiar las camas y el costo de remitir", () => {
  for (const [b, , , , g] of d.camas.filter(x => x[0] >= 19)) assert.ok(Math.abs(P.resolver({ camas: b }).costo - g) < .004, `camas ${b}`);
  for (const f of d.remitir.filter(x => [10, 15, 25].includes(x[0]))) { const s = P.resolver({ cRemision: f[0] }); assert.ok(Math.abs(s.costo - f[9]) < .004, `remitir ${f[0]}`); assert.strictEqual(s.pi[13][14], f[10]); }
});
test("la mejor opción es la de la política y las probabilidades crecen", () => {
  const s = P.resolver({}), r = P.opciones(s, 13, 14); assert.strictEqual(r.length, 8); assert.strictEqual(r.findIndex(x => x.extra === 0), s.pi[13][14]);
  r.forEach((x, i) => { assert.ok(Math.abs(x.remitir - d.hoy.remitir[i]) < .001); if (i) assert.ok(x.remitir > r[i - 1].remitir); });
});
