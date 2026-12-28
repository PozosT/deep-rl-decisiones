// Gradiente de política con un parámetro, usado en el panel de la semana 7.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/politica.js"), U = require("../interactivos/unidad.js"), d = require(path.join(__dirname, "../codigo/cifras_s06.json"));

test("con meses largos el costo de cada regla es el de cifras_s06.json", () => {
  const g = U.azar(11); for (const r of [2, 3, 4]) { let s = 0; for (let k = 0; k < 60; k++) s += P.mes(r, g, 20000); assert.ok(Math.abs(s / 60 - d.reglas_promedio[r]) < .08, `r = ${r}: ${s / 60}`); }
});
test("la referencia conserva el promedio del gradiente y reduce su variación", () => {
  const con = P.dispersion({ mu: 7, referencia: true, veces: 6000 }), sin = P.dispersion({ mu: 7, referencia: false, veces: 6000 });
  assert.ok(con.sd < .65 * sin.sd && Math.abs(con.media - sin.media) < 4 * sin.sd / Math.sqrt(6000));
});
test("desde siete camas libres el parámetro llega cerca de tres", () => {
  for (const semilla of [1, 2, 3]) { const r = P.entrenar({ semilla, pasos: 60, grupo: 20 }); assert.ok(Math.abs(r.mu.at(-1) - 2.9) < .9); assert.equal(r.meses.length, 1200); }
});
